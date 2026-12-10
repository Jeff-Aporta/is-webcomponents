// @contexto INDICE.md · agents/tests/README.md
/**
 * nucleo-fronteras.test.ts — las FRONTERAS del núcleo (protocolo 17, sección 2: preparar el reparto en plugins).
 *
 *   (a) el núcleo NO importa los dominios que se van a un plugin (`charts`, `data-viz`, `data`, `files`, `media`
 *       menos `icon`, y ahora `actions`, `code`, `feedback`, `forms`, `isp`, `layout`, `navigation` y `overlays`):
 *       el que los necesita los pide por tag (`static deps`) y los trae el loader;
 *   (b) el núcleo solo importa el núcleo: ninguna referencia a otro repo (`@jeff-aporta/<otro>/`);
 *   (c) los cruces de la sección 2 declaran su tag: `iswc-md-docs-vault` → `iswc-meta-list` e
 *       `iswc-catalogo-gen` → `iswc-ag-grid`.
 *
 * Excepciones (decididas en el protocolo): `media/icon` se queda en el núcleo (el ícono no se va) y
 * `overlays/pdf-viewer.*` se va ENTERO a `iswc-medios` (con `files/`, que usa): sus imports no son del núcleo.
 * El util que usaban los dos (`layout/utils/doc-demo-estado.ts`) se movió a `src/core/`: el núcleo ya no
 * tiene ninguna carpeta de los dominios que se van.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const COMPONENTES = join(RAIZ, 'src', 'components');

/** Dominios que se van a un plugin (protocolo 17, sección 1). */
const DOMINIOS_MOVIDOS = [
  'charts', 'data-viz', 'data', 'files', 'media',
  // La LIB `iswc-ui` (prefijo `iswu-`): los dominios de interfaz salen del núcleo.
  'actions', 'code', 'feedback', 'forms', 'isp', 'layout', 'navigation', 'overlays',
];
/** Lo que se queda en el núcleo de `media`: el ícono. */
const SE_QUEDAN = ['media/icon'];
/** Archivos que se van ENTEROS a un plugin (con lo que usan): no son frontera del núcleo. */
const SE_VAN_ENTEROS = ['overlays/pdf-viewer'];

/** Todos los `.ts` de `src/components`, con su ruta relativa (`dominio/archivo.ts`). */
function componentes(): { rel: string; txt: string }[] {
  const out: { rel: string; txt: string }[] = [];
  const visitar = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, e.name);
      if (e.isDirectory()) visitar(p);
      else if (p.endsWith('.ts')) out.push({ rel: relative(COMPONENTES, p).split('\\').join('/'), txt: readFileSync(p, 'utf8') });
    }
  };
  visitar(COMPONENTES);
  return out;
}

/** ¿Este archivo es del núcleo (o se va con su dominio)? */
function esDelNucleo(rel: string): boolean {
  const dominio = rel.split('/')[0]!;
  if (DOMINIOS_MOVIDOS.includes(dominio)) return false;
  return !SE_VAN_ENTEROS.some((s) => rel.startsWith(s));
}

/** Los tags que el archivo declara en `static deps`. */
function depsDe(txt: string): string[] {
  const m = txt.match(/static\s+(?:override\s+)?deps\s*=\s*\[([^\]]*)\]/);
  return m ? [...m[1]!.matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]!) : [];
}

test('gobernanza/nucleo-fronteras: el nucleo no importa los dominios que se van a un plugin', () => {
  const malos: string[] = [];
  for (const { rel, txt } of componentes()) {
    if (!esDelNucleo(rel)) continue;
    for (const m of txt.matchAll(/@jeff-aporta\/iswc-base\/components\/([^'"\s]+)/g)) {
      const destino = m[1]!.replace(/\.js$/, '');
      const dominio = destino.split('/')[0]!;
      if (!DOMINIOS_MOVIDOS.includes(dominio)) continue;
      if (SE_QUEDAN.some((s) => destino === s || destino.startsWith(`${s}/`))) continue;
      malos.push(`${rel} → ${destino}`);
    }
  }
  assert.deepEqual(malos, [], `el nucleo todavia importa dominios que se van: ${malos.join('; ')}`);
});

test('gobernanza/nucleo-fronteras: el nucleo solo importa el nucleo (nunca un plugin)', () => {
  const malos: string[] = [];
  for (const { rel, txt } of componentes()) {
    if (!esDelNucleo(rel)) continue;
    for (const m of txt.matchAll(/(?:from|import)\s*\(?\s*['"](@jeff-aporta\/[^'"]+)['"]/g)) {
      const spec = m[1]!;
      if (spec.startsWith('@jeff-aporta/iswc-base/')) continue;
      malos.push(`${rel} → ${spec}`);
    }
  }
  assert.deepEqual(malos, [], `el nucleo importa otro repo: ${malos.join('; ')}`);
});

test('gobernanza/nucleo-fronteras: los cruces de la seccion 2 se fueron con su dominio', () => {
  // El tercer cruce (data/spreadsheet.ts → iswc-chart) se fue con el dominio data a la LIB iswc-datos;
  // los dos que quedaban se fueron con `layout/` e `isp/` a la LIB `iswc-ui`: ahora los pide el plugin,
  // no el nucleo. Si alguno volviera al nucleo, tiene que declarar su tag en `static deps`.
  const cruces: [string, string][] = [
    ['layout/md-docs-vault.ts', 'iswc-meta-list'],
    ['isp/catalogo-gen.ts', 'iswc-ag-grid'],
  ];
  const fallos: string[] = [];
  for (const [rel, tag] of cruces) {
    const ruta = join(COMPONENTES, rel);
    if (!existsSync(ruta)) continue;
    const txt = readFileSync(ruta, 'utf8');
    if (!depsDe(txt).includes(tag)) fallos.push(`${rel} no declara «${tag}» en static deps`);
  }
  assert.deepEqual(fallos, [], fallos.join('; '));
});

export default lista();
