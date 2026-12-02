// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * nucleo-fronteras.test.ts — las FRONTERAS del núcleo (protocolo 17, sección 2: preparar el reparto en plugins).
 *
 *   (a) el núcleo NO importa los dominios que se van a un plugin (`charts`, `data-viz`, `data`, `files` y `media`
 *       menos `icon`): el que los necesita los pide por tag (`static deps`) y los trae el loader;
 *   (b) el núcleo solo importa el núcleo: ninguna referencia a otro repo (`@jeff-aporta/<otro>/`);
 *   (c) los tres cruces de la sección 2 declaran su tag: `iswc-md-docs-vault` → `iswc-meta-list`,
 *       `iswc-catalogo-gen` → `iswc-ag-grid` e `iswc-spreadsheet` → `iswc-chart`.
 *
 * Excepciones (decididas en el protocolo): `media/icon` se queda en el núcleo (el ícono no se va) y
 * `overlays/pdf-viewer.*` se va ENTERO a `iswc-medios` (con `files/`, que usa): sus imports no son del núcleo.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..');
const COMPONENTES = join(RAIZ, 'src', 'components');

/** Dominios que se van a un plugin (protocolo 17, sección 1). */
const DOMINIOS_MOVIDOS = ['charts', 'data-viz', 'data', 'files', 'media'];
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

test('gobernanza/nucleo-fronteras: los cruces de la seccion 2 declaran su tag en static deps', () => {
  // El tercer cruce (data/spreadsheet.ts → iswc-chart) se fue con el dominio data a la LIB iswc-datos:
  // ahora lo pide el plugin, no el nucleo.
  const cruces: [string, string][] = [
    ['layout/md-docs-vault.ts', 'iswc-meta-list'],
    ['isp/catalogo-gen.ts', 'iswc-ag-grid'],
  ];
  const fallos: string[] = [];
  for (const [rel, tag] of cruces) {
    const txt = readFileSync(join(COMPONENTES, rel), 'utf8');
    if (!depsDe(txt).includes(tag)) fallos.push(`${rel} no declara «${tag}» en static deps`);
  }
  assert.deepEqual(fallos, [], fallos.join('; '));
});

export default lista();
