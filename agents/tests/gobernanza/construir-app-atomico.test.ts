// @contexto INDICE.md · agents/tests/README.md
/**
 * construir-app-atomico.test.ts — la publicación ATÓMICA del conversor (`src/cdn/build/construir-app.ts`).
 *
 * Qué vigila (el QUÉ, no el CÓMO):
 *   B1 Una página abierta durante la compilación no recibe ningún 404: se pide en bucle el HTML y todos sus ficheros
 *      mientras el conversor compila dos veces (cero 404) y los chunks de la generación anterior siguen ahí.
 *   B2 Los chunks de hace dos generaciones se van; los del build anterior, no.
 *   B3 Una compilación con error deja `dist/` IDÉNTICO (ni un fichero cambiado, ni el HTML reescrito).
 *
 * Todo es local: un servidor estático en un puerto libre sirve la app de fixture y se pide por HTTP.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { construirApp } from '../../../src/cdn/build/construir-app.ts';
import type { ConstruirAppOpts } from '../../../src/cdn/build/construir-app.schemas.ts';
import { servirEstatico } from '../../scripts/medir-carga.mjs';

const { test, lista, after } = coleccionPruebas({ categoria: 'how', timeoutMs: 240000 });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
// Temporal PROPIO de esta corrida: una ruta fija la pisan dos gates a la vez.
mkdirSync(join(RAIZ, '.tmp'), { recursive: true });
const BASE = mkdtempSync(join(RAIZ, '.tmp', 'construir-app-atomico-'));
const APP = join(BASE, 'app');
const DIST = join(APP, 'dist', 'cdn');
const VISTA = 'view/hola/index.html';
/** Ruta de la app dentro del repo, con `/` (la sirve el servidor estático de la raíz). */
const APP_REL = relative(RAIZ, APP).replaceAll('\\', '/');
/** El bucle de peticiones se para al terminar la corrida (aunque la prueba falle antes). */
let parar = false;

const FUENTES: Record<string, string> = {
  'src/js/boot.ts': `document.documentElement.dataset.boot = '1';\n`,
  'src/js/base/comun.ts': `export const saludo = (x: string): string => \`hola \${x}\`;\n`,
  'src/js/components/xx/xx-a.ts': [
    `import { saludo } from '../../base/comun.js';`,
    `export const saludaA = (x: string): string => saludo(\`a\${x}\`);`,
  ].join('\n'),
  'src/js/components/xx/xx-b.ts': [
    `import { saludo } from '../../base/comun.js';`,
    `export const saludaB = (x: string): string => saludo(\`b\${x}\`);`,
  ].join('\n'),
  [VISTA]: `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>fixture atomico</title>
<link rel="icon" href="data:,">
<script src="../../dist/cdn/boot.js"></script>
<template data-iswc="precarga:inicio"></template>
<template data-iswc="precarga:fin"></template>
</head>
<body><p>atomico</p></body>
</html>
`,
};

async function fixture(): Promise<void> {
  rmSync(BASE, { recursive: true, force: true });
  mkdirSync(BASE, { recursive: true });
  for (const [rel, texto] of Object.entries(FUENTES)) {
    mkdirSync(dirname(join(APP, rel)), { recursive: true });
    writeFileSync(join(APP, rel), texto);
  }
}

const opciones = (cdn: string): ConstruirAppOpts => ({
  raiz: APP,
  prefijo: 'xx',
  pin: 'a'.repeat(40),
  cdn,
  planos: ['src/js/boot.ts'],
  origenMutable: false,
  tags: { 'xx-a': 'src/js/components/xx/xx-a.ts', 'xx-b': 'src/js/components/xx/xx-b.ts' },
  html: [{ archivo: VISTA, app: ['xx-a', 'xx-b'] }],
});

/** Los ficheros que pide la página: sus entradas y los chunks de su cierre (`deps.json`). */
function ficherosDeLaPagina(): string[] {
  const deps = JSON.parse(readFileSync(join(DIST, 'deps.json'), 'utf8')) as { tags: Record<string, string[]> };
  const rels = new Set<string>(['boot.js']);
  for (const cierre of Object.values(deps.tags)) for (const r of cierre) rels.add(r);
  return [...rels].sort();
}

/** Los chunks que hay ahora en `<salida>/_chunks/`. */
function chunksActuales(): string[] {
  const carpeta = join(DIST, '_chunks');
  if (!existsSync(carpeta)) return [];
  return readdirSync(carpeta).sort();
}

/** Contenido de `<salida>`: cada fichero, con su texto. */
function arbol(dir: string, out: Record<string, string> = {}): Record<string, string> {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) arbol(p, out);
    else out[relative(DIST, p).replaceAll('\\', '/')] = readFileSync(p, 'utf8');
  }
  return out;
}

test('gobernanza/construir-app-atomico: B1 una página abierta no recibe ningún 404', async (t) => {
  await fixture();
  const srv = await servirEstatico(RAIZ);
  t.after(() => srv.cerrar());
  const opts = opciones(`${srv.origen}/dist/cdn/`);

  // Generación 1: la página que queda abierta.
  await construirApp(opts);
  const chunks1 = chunksActuales();
  assert.ok(chunks1.length > 0, 'B1 la app de fixture no produjo chunks (no hay nada que guardar)');

  // Lo que la página pide: el HTML y sus ficheros (entradas + chunks), por HTTP.
  const htmlUrl = `${srv.origen}/${APP_REL}/${VISTA}`;
  const paginas = (): string[] => [htmlUrl, ...ficherosDeLaPagina().map((r) => `${srv.origen}/${APP_REL}/dist/cdn/${r}`)];
  let actuales = paginas();
  let generacion = 0;
  generacion = 1;

  const errores: string[] = [];
  const bucle = (async (): Promise<number> => {
    let vueltas = 0;
    while (!parar && vueltas < 500) {
      const g = generacion;
      for (const u of actuales) {
        if (generacion !== g) break;
        try {
          const r = await fetch(u);
          if (!r.ok) errores.push(`${r.status} ${u}`);
          await r.arrayBuffer();
        } catch (e) {
          errores.push(`fallo al pedir ${u}: ${String(e)}`);
        }
      }
      vueltas++;
      await new Promise((ok) => setTimeout(ok, 2));
    }
    return vueltas;
  })();

  // Compilación 2: el contenido cambia, el chunk cambia de nombre. La página abierta sigue pidiendo el suyo.
  writeFileSync(join(APP, 'src/js/base/comun.ts'), `export const saludo = (x: string): string => \`hola \${x} dos\`;\n`);
  await construirApp(opts);
  const chunks2 = chunksActuales();
  const nuevo2 = chunks2.filter((c) => !chunks1.includes(c));
  assert.equal(nuevo2.length, 1, 'B1 la segunda compilación no cambió el chunk');
  assert.ok(existsSync(join(DIST, '_chunks', chunks1[0]!)), 'B1 se fue el chunk de la generación anterior');
  actuales = paginas();
  generacion = 2;

  // Compilación 3: ahora sí se va el chunk de hace dos generaciones, pero el de la anterior se queda.
  writeFileSync(join(APP, 'src/js/base/comun.ts'), `export const saludo = (x: string): string => \`hola \${x} tres\`;\n`);
  await construirApp(opts);
  const chunks3 = chunksActuales();
  assert.ok(!chunks3.includes(chunks1[0]!), 'B1 el chunk de hace dos generaciones sigue ahí');
  assert.ok(chunks3.includes(nuevo2[0]!), 'B1 se fue el chunk del build anterior');
  actuales = paginas();
  generacion = 3;

  parar = true;
  const vueltas = await bucle;
  assert.ok(vueltas >= 1, 'B1 el bucle de peticiones no llegó a correr');
  assert.deepEqual(errores, [], 'B1 la página abierta recibió un 404');
});

test('gobernanza/construir-app-atomico: B2 una compilación con error deja dist/ idéntico', async (t) => {
  await fixture();
  const srv = await servirEstatico(RAIZ);
  t.after(() => srv.cerrar());
  const opts = opciones(`${srv.origen}/dist/cdn/`);

  await construirApp(opts);
  const antes = arbol(DIST);
  const htmlAntes = readFileSync(join(APP, VISTA), 'utf8');
  assert.ok(Object.keys(antes).length > 0, 'B2 la app de fixture no publicó nada');

  // La compilación falla: `dist/` no se toca.
  writeFileSync(join(APP, 'src/js/base/comun.ts'), `export const roto = (=> {\n`);
  await assert.rejects(() => construirApp(opts), 'B2 la compilación con error no falló');
  const despues = arbol(DIST);
  assert.deepEqual(Object.keys(despues).sort(), Object.keys(antes).sort(), 'B2 la compilación con error cambió la lista de ficheros');
  for (const f of Object.keys(antes)) assert.equal(despues[f], antes[f], `B2 la compilación con error cambió dist/cdn/${f}`);
  assert.equal(readFileSync(join(APP, VISTA), 'utf8'), htmlAntes, 'B2 la compilación con error reescribió el HTML');
  assert.ok(!existsSync(join(APP, 'dist', '.tmp-construir-app')), 'B2 quedó la carpeta de trabajo del build');
});

// El temporal es de esta corrida: se borra al terminar (si no, `.tmp/` acumula fixtures).
after(() => {
  parar = true;
  rmSync(BASE, { recursive: true, force: true });
});

export default lista();
