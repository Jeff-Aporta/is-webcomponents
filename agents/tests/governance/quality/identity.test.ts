// @contexto INDICE.md · agents/tests/README.md
// identity.test.ts — guardián de la identidad del kit (FASE B.2, decisión del dueño del 7-nov).
//
// El kit ya no tiene la marca anterior: la suya es `iswc` (ISWC en prosa). Este guardián lo hace cumplir:
//
//   I1  Ningún archivo versionado del kit menciona la marca que el kit ya no tiene.
//   I2  Ningún archivo versionado del kit se LLAMA con esa marca.
//   I3  Los cinco estilos de diagrama son `paradigm*` (el estilo de Visual Paradigm) y su
//       `id` coincide con el archivo.
//   I4  El paquete se sigue llamando `@jeff-aporta/iswc-base` y el alias del import.
//   I5  La marca, en prosa, va en MAYÚSCULAS (`ISWC`); en los identificadores, en minúsculas.
//   I6  Los datos de muestra usan el dominio ficticio (Acme/Beta), no nombres de marca viejos.
//
// Excepciones (las únicas): las rutas que APUNTAN a datos de ejemplo de nombre histórico, los
// ficheros que
// documentan el alias deprecado del estilo de diagrama (`EXCEPTO_MARCA_VIEJA`) y `dist/`
// (el build generado: el guardián mira el código fuente, no su copia).
//
// Los patrones viven en `_identity.mjs` porque están armados con trozos: si aquí se
// escribiera la marca vieja completa, este archivo se marcaría a sí mismo.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXCEPTO_BRAND_OLD, BRAND_OLD, routesVersionadas, sinFoldersLabs, traeBrandOld } from '../repo/_identity.mjs';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const Themes = join(RAIZ, 'src', 'components', 'diagrams', 'utils', 'themes');

/** Lo que no se barre: nada (los datos de ejemplo se enmascaran con `sinCarpetasLabs`). */
const FUERA: RegExp[] = [];

/** Los parches (`.patch`, `.diff`) no son contenido del repo: no se escanean. */
const NO_REPO = /\.(patch|diff)$/;

/** `dist/` es el build generado: el guardián mira el código fuente (no su copia). */
const GENERADO = /^dist\//;

/** Extensiones que no son texto: no se escanean. */
const BINARIOS = /\.(?:pdf|png|jpe?g|gif|webp|ico|woff2?|ttf|otf|eot|mp4|webm|zip|gz|mp3|wav)$/i;

/** Rutas versionadas que este guardián lee (texto UTF-8). Los binarios se saltan. */
function leer(route: string) {
  if (BINARIOS.test(route)) return null;
  try {
    const buf = readFileSync(join(RAIZ, route));
    if (buf.subarray(0, 8000).includes(0)) return null; // binario sin extensión
    return buf.toString('utf8');
  } catch {
    return null;
  }
}

test('identidad: I1 ninguna marca vieja en el kit', () => {
  const ofensores = [];
  for (const route of routesVersionadas(RAIZ)) {
    if (FUERA.some((r) => r.test(route))) continue;
    if (NO_REPO.test(route)) continue;
    if (GENERADO.test(route)) continue;
    // Excepción: los ficheros que documentan el alias deprecado del estilo de diagrama.
    if (EXCEPTO_BRAND_OLD.has(route)) continue;
    const text = leer(route);
    if (text === null || !traeBrandOld(text)) continue;
    const linea = text.split('\n').findIndex((l) => BRAND_OLD.test(sinFoldersLabs(l))) + 1;
    ofensores.push(`${route}:${linea}`);
  }
  assert.equal(
    ofensores.length,
    0,
    'la marca del kit es «iswc»: quedan usos de la marca vieja en:\n  ' +
      ofensores.slice(0, 25).join('\n  ') +
      (ofensores.length > 25 ? `\n  ...y ${ofensores.length - 25} más` : ''),
  );
});

test('identidad: I2 ningún archivo se llama con la marca vieja', () => {
  const ofensores = routesVersionadas(RAIZ).filter(
    (r) => !FUERA.some((x) => x.test(r)) && BRAND_OLD.test(r),
  );
  assert.deepEqual(ofensores, [], 'archivos con la marca vieja en el nombre');
});

test('identidad: I3 el estilo de diagrama se llama paradigm y su id coincide con el archivo', () => {
  // Los estilos (los cinco temas JSON) viven en el plugin de diagramas (repo iswc-diagrams);
  // en el kit queda el nombre. Si el kit los recupera, tienen que ser los cinco canónicos.
  const esperados = ['paradigm', 'paradigm-cd', 'paradigm-class', 'paradigm-flow', 'paradigm-seq'];
  if (!existsSync(Themes)) {
    const skill = readFileSync(join(RAIZ, 'agents', 'skills', 'iswc-diagramas-enriquecidos', 'SKILL.md'), 'utf8');
    assert.ok(skill.includes('`paradigm`'), 'la skill nombra el estilo paradigm');
    return;
  }
  const nombres = readdirSync(Themes).filter((n) => n.endsWith('.json')).map((n) => n.replace(/\.json$/, ''));
  assert.deepEqual(nombres.sort(), esperados.sort(), 'los estilos de diagrama son los cinco del kit');
  for (const nombre of esperados) {
    const tema = JSON.parse(readFileSync(join(Themes, `${nombre}.json`), 'utf8'));
    assert.equal(tema.id, nombre, `${nombre}.json declara su propio id`);
    assert.equal(tema.$schema, 'iswc-diagram-theme/v1', `${nombre}.json conserva su $schema`);
  }
});

test('identidad: I4 el paquete y el alias son los del kit', () => {
  const pkg = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
  assert.equal(pkg.name, '@jeff-aporta/iswc-base');
  const deno = leer('deno.json') ?? '';
  assert.ok(deno.includes('"@jeff-aporta/iswc-base/"'), 'deno.json mantiene el alias del kit');
});

test('identidad: I5 la marca en prosa se escribe ISWC (mayúsculas)', () => {
  // En prosa la marca va en mayúsculas, como ya hacían README.md, index.html, agents/specs/constitution.md
  // y package.json. En los identificadores va en minúscula (iswc-button, --iswc-*, iswc-base).
  const ofensores = [];
  for (const route of routesVersionadas(RAIZ)) {
    if (FUERA.some((r) => r.test(route))) continue;
    if (!/\.(md|html|json|scss|css|svg)$/.test(route)) continue; // en .ts puede ser una constante
    const text = leer(route);
    if (text === null) continue;
    // «Iswc» (grafía mixta) y la marca suelta en minúscula. Se exceptúan los identificadores
    // con sufijo o prefijo propio: iswc-button, --iswc-*, iswc:css (alias del import map),
    // iswc:app-cfg (prefijo de localStorage), @jeff-aporta/iswc-base.
    for (const m of text.matchAll(/\bIswc\b|(?<![\w\-_./@#"'])iswc(?![\w\-_./@\-:])/g)) {
      const linea = text.slice(0, m.index).split('\n').length;
      ofensores.push(`${route}:${linea}`);
    }
  }
  assert.deepEqual(ofensores, [], 'en prosa la marca se escribe «ISWC» (en identificadores, «iswc»)');
});

test('identidad: I6 el fixture de ejemplo ya no se llama con la marca vieja', () => {
  const fixtures = readdirSync(join(RAIZ, 'agents', 'tests', 'fixtures'));
  assert.ok(fixtures.includes('ayudas-ejemplo'), 'el fixture de ejemplo tiene nombre neutro');
  assert.ok(!fixtures.some((f) => BRAND_OLD.test(f)), 'ningún fixture con la marca vieja');
});

export default list();
