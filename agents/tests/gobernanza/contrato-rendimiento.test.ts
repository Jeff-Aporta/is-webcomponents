// @contexto INDICE.md · agents/tests/README.md
/**
 * contrato-rendimiento.test.ts — el GUARDIÁN del CONTRATO de rendimiento (src/cdn/loader.md §CONTRATO de rendimiento).
 *
 *   (a) el conversor del kit publica un app que CUMPLE el contrato: manifiesto con `deps`, `chunks` y `hashes`, HTML con
 *       la precarga del cierre y sin cascadas, y `?v=` en origen mutable;
 *   (b) el guardián (`src/cdn/build/contrato-rendimiento.ts`) FALLA cuando falta algo: sin hash, sin precarga, con cascada,
 *       con rutas que no existen, sin `?v=`;
 *   (c) la capa de plugins externos (`cargarPlugin`) precarga el cierre del plugin, pide manifiesto y paletas EN PARALELO
 *       (sin cascada) y usa caché inmutable (cache-first) sobre un SHA de 40 hex.
 *
 * Sin red: el manifiesto, las paletas y el `fetch` son dobles inyectados.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { resumenContrato, verificarContratoRendimiento } from '../../../src/cdn/build/contrato-rendimiento.ts';
import { guionPrecarga } from '../../../src/cdn/build/precarga-boot.ts';
import type { Incumplimiento } from '../../../src/cdn/build/contrato-rendimiento.schemas.ts';
import { type PluginExternoDeps } from '../../../src/cdn/schemas.ts';

const { test, lista, after } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
// Temporal PROPIO de esta corrida: una ruta fija se la pisan dos gates a la vez (una app que se borra
// mientras la otra la lee → «Unexpected end of JSON input» / «ENOTEMPTY: directory not empty»).
mkdirSync(join(RAIZ, '.tmp'), { recursive: true });
const BASE = mkdtempSync(join(RAIZ, '.tmp', 'contrato-rendimiento-'));
const APP = join(BASE, 'app');
const SALIDA = join(APP, 'dist', 'cdn');

const PREFIJO = 'xx';
const REGISTRADOR = `${PREFIJO}Loader.min.mjs`;
const ENTRADA = 'js/components/xx/xx-a.min.mjs';
const CHUNK = '_chunks/chunk-ABCDEF12.mjs';
const PALETA = 'palettes.json';

/** Escribe un app publicada de ejemplo (lo que deja `construirApp`), para poder romperlo a propósito. */
function appDeEjemplo(mutable = true): void {
  rmSync(join(APP, '..'), { recursive: true, force: true });
  const escribir = (rel: string, texto: string) => {
    const p = join(SALIDA, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, texto);
  };
  escribir(REGISTRADOR, '// registrador\n');
  escribir(`${PREFIJO}Loader.deps.json`, '{"c":[],"t":{}}\n');
  escribir(ENTRADA, '// entrada\n');
  escribir(CHUNK, '// chunk\n');
  escribir('deps.json', '{"sha":"x","tags":{},"core":{}}\n');
  escribir(PALETA, '[{"value":"xx-peligro","h":35,"s":"95%","b":"52%"}]\n');
  escribir('styles/app.css', 'body{color:#000}\n');
  const hashes: Record<string, string> = { [REGISTRADOR]: 'aaaaaa', [ENTRADA]: 'bbbbbb' };
  if (mutable) hashes['styles/app.css'] = 'cccccc';
  escribir('asset-hashes.json', `${JSON.stringify({ v: 1, files: hashes })}\n`);
  escribir(
    'plugin.json',
    `${JSON.stringify({
      schema: 'iswc-plugin/v1',
      app: PREFIJO,
      repo: 'Jeff-Aporta/fixture-xx',
      prefijo: `${PREFIJO}-`,
      titulo: 'Fixture',
      loader: REGISTRADOR,
      kit: { repo: 'Jeff-Aporta/is-webcomponents', sha: 'b'.repeat(40) },
      tags: { [`${PREFIJO}-a`]: ENTRADA },
      deps: { [`${PREFIJO}-a`]: [CHUNK] },
      chunks: [CHUNK],
      hashes: { [REGISTRADOR]: 'aaaaaa', [ENTRADA]: 'bbbbbb', [PALETA]: 'dddddd' },
    })}\n`,
  );
  // El HTML que escribe `construirApp`: bloque de precarga, cierre del kit y de la app, loader y registrador.
  const v = mutable ? '?v=bbbbbb' : '';
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>fixture contrato</title>
<link rel="stylesheet" href="./dist/cdn/styles/app.css${mutable ? '?v=cccccc' : ''}">
<template data-iswc="precarga:inicio"></template>
<script type="importmap">{"imports":{}}</script>
<link rel="modulepreload" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@${'b'.repeat(40)}/dist/cdn/core/loader.min.mjs">
<link rel="modulepreload" href="./dist/cdn/${ENTRADA}${v}">
<link rel="modulepreload" href="./dist/cdn/${CHUNK}">
<script type="module" src="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@${'b'.repeat(40)}/dist/cdn/core/loader.min.mjs"></script>
<script type="module" src="./dist/cdn/${REGISTRADOR}${mutable ? '?v=aaaaaa' : ''}"></script>
<template data-iswc="precarga:fin"></template>
</head>
<body><xx-a></xx-a></body>
</html>
`;
  mkdirSync(APP, { recursive: true });
  writeFileSync(join(APP, 'index.html'), html);
}

const opciones = (mutable = true) => ({
  raiz: APP,
  salida: join('dist', 'cdn'),
  prefijo: PREFIJO,
  plugin: true,
  mutable,
  html: ['index.html'],
});

const reglas = (fallos: Incumplimiento[]): string[] => fallos.map((f) => f.regla);

test('gobernanza/contrato-rendimiento: un app publicado con el conversor del kit cumple el contrato', async () => {
  appDeEjemplo(true);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.deepEqual(fallos, [], `el app de ejemplo incumple:\n${resumenContrato(fallos)}`);
});

test('gobernanza/contrato-rendimiento: sin hash el guardián falla (no hay caché invalidable)', async () => {
  appDeEjemplo(true);
  const manifiesto = JSON.parse(readFileSync(join(SALIDA, 'plugin.json'), 'utf8'));
  delete manifiesto.hashes;
  writeFileSync(join(SALIDA, 'plugin.json'), `${JSON.stringify(manifiesto)}\n`);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.ok(reglas(fallos).includes('manifiesto-hashes'), `no se vio el hash que falta:\n${resumenContrato(fallos)}`);
});

test('gobernanza/contrato-rendimiento: sin precarga (ni deps ni chunks) el guardián falla', async () => {
  appDeEjemplo(true);
  const manifiesto = JSON.parse(readFileSync(join(SALIDA, 'plugin.json'), 'utf8'));
  delete manifiesto.deps;
  delete manifiesto.chunks;
  writeFileSync(join(SALIDA, 'plugin.json'), `${JSON.stringify(manifiesto)}\n`);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.ok(reglas(fallos).includes('manifiesto-precarga'), `no se vio la precarga que falta:\n${resumenContrato(fallos)}`);
});

test('gobernanza/contrato-rendimiento: una ruta que no está publicada el guardián la ve', async () => {
  appDeEjemplo(true);
  const manifiesto = JSON.parse(readFileSync(join(SALIDA, 'plugin.json'), 'utf8'));
  manifiesto.tags['xx-b'] = 'js/components/xx/xx-b.min.mjs';
  manifiesto.deps['xx-b'] = [];
  manifiesto.hashes['js/components/xx/xx-b.min.mjs'] = 'eeeeee';
  writeFileSync(join(SALIDA, 'plugin.json'), `${JSON.stringify(manifiesto)}\n`);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.ok(reglas(fallos).includes('manifiesto-rutas'), `no se vio la ruta rota:\n${resumenContrato(fallos)}`);
});

test('gobernanza/contrato-rendimiento: sin bloque de precarga el guardián falla', async () => {
  appDeEjemplo(true);
  const html = readFileSync(join(APP, 'index.html'), 'utf8')
    .replace('<template data-iswc="precarga:inicio"></template>', '')
    .replace('<template data-iswc="precarga:fin"></template>', '');
  writeFileSync(join(APP, 'index.html'), html);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.ok(reglas(fallos).includes('html-marcas'), `no se vio el bloque que falta:\n${resumenContrato(fallos)}`);
});

/** La misma app con la precarga en `boot.js` (lo que escribe `construirApp`) y no en el HTML. */
function precargaEnBoot(conGuion = true): void {
  const pagina = join(APP, 'index.html');
  const html = readFileSync(pagina, 'utf8');
  const modulos = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">\n/g)].map((m) => m[1]!.replace('./dist/cdn/', '~'));
  writeFileSync(join(APP, 'dist', 'cdn', 'boot.js'), guionPrecarga({ 'index.html': { modulos, datos: [], hojas: [] } }, '../../'));
  writeFileSync(pagina, html.replace(/<link rel="modulepreload"[^\n]*\n/g, '').replace('<template data-iswc="precarga:inicio">', `${conGuion ? '<script src="./dist/cdn/boot.js"></script>\n' : ''}<template data-iswc="precarga:inicio">`));
}

test('gobernanza/contrato-rendimiento: la precarga en boot.js cuenta, y sin cargar boot.js no', async () => {
  appDeEjemplo(true);
  precargaEnBoot();
  assert.deepEqual(await verificarContratoRendimiento(opciones(true)), []);
  appDeEjemplo(true);
  precargaEnBoot(false);
  assert.ok(reglas(await verificarContratoRendimiento(opciones(true))).includes('html-precarga'), 'nadie carga la precarga y pasa');
});

test('gobernanza/contrato-rendimiento: una cascada (script sin modulepreload) el guardián la ve', async () => {
  appDeEjemplo(true);
  const html = readFileSync(join(APP, 'index.html'), 'utf8')
    .replace('<link rel="modulepreload" href="./dist/cdn/js/components/xx/xx-a.min.mjs?v=bbbbbb">\n', '')
    .replace('</head>', '<script type="module" src="./dist/cdn/js/components/xx/xx-a.min.mjs?v=bbbbbb"></script>\n</head>');
  writeFileSync(join(APP, 'index.html'), html);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.ok(reglas(fallos).includes('html-cascada'), `no se vio la cascada:\n${resumenContrato(fallos)}`);
});

test('gobernanza/contrato-rendimiento: en origen mutable, una referencia sin ?v= el guardián la ve', async () => {
  appDeEjemplo(true);
  const html = readFileSync(join(APP, 'index.html'), 'utf8').replace('?v=bbbbbb', '');
  writeFileSync(join(APP, 'index.html'), html);
  const fallos = await verificarContratoRendimiento(opciones(true));
  assert.ok(reglas(fallos).includes('html-sello'), `no se vio el sello que falta:\n${resumenContrato(fallos)}`);
});

test('gobernanza/contrato-rendimiento: sobre un pin inmutable no se exige ?v=', async () => {
  appDeEjemplo(false);
  const fallos = await verificarContratoRendimiento(opciones(false));
  assert.deepEqual(fallos, [], `el app de ejemplo (pin) incumple:\n${resumenContrato(fallos)}`);
});

/* ── La capa de plugins externos: precarga, paralelismo y caché inmutable ──────────────────────────────────────── */

const SHA = 'abcdef0123456789abcdef0123456789abcdef01';
const raizPlugin = `https://cdn.jsdelivr.net/gh/Jeff-Aporta/crm@${SHA}/dist/cdn/`;
const PETICION = { usuario: 'Jeff-Aporta', repo: 'crm', sha: SHA };

const MANIFIESTO = {
  schema: 'iswc-plugin/v1',
  app: 'crm',
  repo: 'Jeff-Aporta/crm',
  prefijo: 'crm-',
  titulo: 'CRM',
  loader: 'crmLoader.min.mjs',
  kit: { repo: 'Jeff-Aporta/is-webcomponents', sha: 'b'.repeat(40) },
  tags: { 'crm-chat': 'js/components/crm/crm-chat.min.mjs' },
  deps: { 'crm-chat': ['_chunks/chunk-ABCDEF12.mjs'] },
  chunks: ['_chunks/chunk-ABCDEF12.mjs'],
  hashes: { 'crmLoader.min.mjs': 'aaaaaa', 'js/components/crm/crm-chat.min.mjs': 'bbbbbb' },
};
const PELIGRO = { value: 'crm-peligro', label: 'Peligro 1', family: 'Estados', mood: 'Naranja de aviso.', h: 35, s: '95%', b: '52%', tint: 0.6 };

/** Fetch, import y loadPlugin simulados; cuentan pedidos, precargas y configuraciones. */
function mundo() {
  const pedidos: string[] = [];
  const precargas: string[] = [];
  const configuraciones: { deps?: Record<string, string[]> }[] = [];
  const respuestas: Record<string, unknown> = {
    [`${raizPlugin}plugin.json`]: MANIFIESTO,
    [`${raizPlugin}palettes.json`]: [PELIGRO],
  };
  const deps: PluginExternoDeps = {
    routeHref: (h) => h,
    fetchJson(url) {
      pedidos.push(url);
      return url in respuestas ? Promise.resolve(respuestas[url]) : Promise.reject(new Error('HTTP 404'));
    },
    importar: (url) => Promise.resolve({ ruta: url }),
    loadPlugin: () => Promise.resolve({ app: 'crm', repo: 'Jeff-Aporta/crm', sha: SHA, prefijo: 'crm-', raiz: raizPlugin, tags: ['crm-chat'], alias: {} }),
    precargar(href) {
      precargas.push(href);
    },
    configure(opts) {
      configuraciones.push(opts);
    },
  };
  return { pedidos, precargas, configuraciones, deps };
}

/** La capa de plugins y el registro de paletas, limpios (el registro es global: `Symbol.for`). */
async function modulos() {
  const ext = await import('../../../src/cdn/loader-plugin-externo.ts');
  const reg = await import('../../../src/styles/palette-registry.ts');
  ext.reiniciarExternos();
  reg.reiniciarPaletas();
  return { ...ext, ...reg };
}

test('gobernanza/contrato-rendimiento: cargarPlugin precarga el cierre del plugin (sin cascada)', async () => {
  const ext = await modulos();
  const w = mundo();
  await ext.cargarPluginExterno({ ...PETICION, tags: ['crm-chat'] }, w.deps);
  assert.ok(
    w.precargas.includes(`${raizPlugin}_chunks/chunk-ABCDEF12.mjs`),
    `el chunk del plugin no se precargó: ${JSON.stringify(w.precargas)}`,
  );
  assert.ok(
    w.precargas.includes(`${raizPlugin}js/components/crm/crm-chat.min.mjs`),
    `la entrada del tag no se precargó: ${JSON.stringify(w.precargas)}`,
  );
  assert.equal(w.configuraciones.length, 1, 'el cierre del plugin no se pasó al loader');
  assert.deepEqual(w.configuraciones[0]!.deps, { 'crm-chat': [`${raizPlugin}_chunks/chunk-ABCDEF12.mjs`] });
});

test('gobernanza/contrato-rendimiento: manifiesto y paletas se piden en paralelo (sin cascada)', async () => {
  const ext = await modulos();
  const pedidos: string[] = [];
  let abrir!: () => void;
  const compuerta = new Promise<void>((r) => { abrir = r; });
  const respuestas: Record<string, unknown> = {
    [`${raizPlugin}plugin.json`]: MANIFIESTO,
    [`${raizPlugin}palettes.json`]: [PELIGRO],
  };
  const deps: PluginExternoDeps = {
    routeHref: (h) => h,
    fetchJson(url) {
      pedidos.push(url);
      return compuerta.then(() => (url in respuestas ? respuestas[url] : Promise.reject(new Error('HTTP 404'))));
    },
    importar: (url) => Promise.resolve({}),
    loadPlugin: () => Promise.resolve({ app: 'crm', repo: 'Jeff-Aporta/crm', sha: SHA, prefijo: 'crm-', raiz: raizPlugin, tags: ['crm-chat'], alias: {} }),
  };
  const carga = ext.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, deps);
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(pedidos, [`${raizPlugin}plugin.json`], 'mientras el manifiesto no llega no se pide nada más');
  abrir();
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(
    pedidos.sort(),
    [`${raizPlugin}palettes.json`, `${raizPlugin}plugin.json`].sort(),
    'las paletas no se piden en paralelo: una cascada',
  );
  await carga;
});

test('gobernanza/contrato-rendimiento: un SHA de 40 hex se pide con cache-first (nunca se revalida)', async () => {
  const ext = await modulos();
  const g = globalThis as Record<string, unknown>;
  const original = g.fetch;
  const vistas: { url: string; cache?: string }[] = [];
  g.fetch = (url: string, init?: RequestInit) => {
    vistas.push({ url, cache: init?.cache });
    return Promise.resolve({ ok: true, json: () => Promise.resolve(MANIFIESTO) });
  };
  try {
    const deps: PluginExternoDeps = {
      routeHref: (h) => h,
      loadPlugin: () => Promise.resolve({ app: 'crm', repo: 'Jeff-Aporta/crm', sha: SHA, prefijo: 'crm-', raiz: raizPlugin, tags: ['crm-chat'], alias: {} }),
    };
    await ext.cargarPluginExterno({ ...PETICION, tipo: 'componentes' }, deps);
    assert.ok(vistas.length > 0, 'no se pidió el manifiesto');
    for (const v of vistas) {
      assert.equal(v.cache, 'force-cache', `la URL ${v.url} (SHA) no se pide con cache-first`);
    }
  } finally {
    if (original === undefined) delete g.fetch;
    else g.fetch = original;
  }
});

// El temporal es de esta corrida: se borra al terminar (si no, `.tmp/` acumula fixtures).
after(() => {
  rmSync(BASE, { recursive: true, force: true });
});

export default lista();
