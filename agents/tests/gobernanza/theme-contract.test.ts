// @contexto INDICE.md · agents/tests/README.md
// tests/theme-contract.test.ts
//
// Reemplazo del antiguo scripts/verify-theme-contract.cjs.
//
// Verifica que el contrato de tema/paleta se mantiene:
//   1. <html> tiene data-theme y data-palette por defecto.
//   2. is-base.scss + palettes.scss reaccionan a [data-theme=light|dark].
//   3. palettes.scss declara TODAS las paletas de palettes.json (delfin default) + data-panda.
//   4. No hay tokens con prefijo --pg- legacy.
//   5. Componentes no usan <svg>/<use>/<symbol> inline.
//   6. Componentes no usan size= hardcodeado (usar tokens em).
//   7. Ningun preview menciona Web Awesome (wa-*, WebAwesome, Web Awesome).
//
// Uso:  node tests/theme-contract.test.ts

import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(dirname(dirname(here)));

const html = await readFile(join(root, 'index.html'), 'utf8');
const isBase = await readFile(join(root, 'src', 'styles', 'is-base.scss'), 'utf8');
const palettes = await readFile(join(root, 'src', 'styles', 'palettes.scss'), 'utf8');
const styles = `${isBase}\n${palettes}`;
// Los dominios de interfaz (actions, code, feedback, forms, layout, navigation, overlays)
// se fueron a la LIB `iswc-ui`: en el núcleo quedan helpers/, media/ y preview/. El contrato de
// tema se comprueba sobre lo que QUEDA: todas las fuentes de componente del núcleo.
const categorias = await readdir(join(root, 'src', 'components'), { withFileTypes: true });
const fuentesNucleo: string[] = [];
for (const d of categorias) {
  if (!d.isDirectory()) continue;
  for (const f of await readdir(join(root, 'src', 'components', d.name))) {
    if (f.endsWith('.ts')) fuentesNucleo.push(join('src', 'components', d.name, f));
  }
}
const component = (await Promise.all(
  fuentesNucleo.map((f) => readFile(join(root, f), 'utf8')),
)).join('\n');
/** El código sin comentarios: un `<svg>` que se MENCIONA en un comentario no es un svg inline. */
const sinComentarios = (texto: string): string => texto
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, (_m, previo: string) => previo);
// El chrome de la galería (iframe del preview, #themeToggle, #fullscreenBtn) lo pinta
// <iswc-doc-demo>, que ya no vive en el núcleo (se fue a la LIB iswc-ui). En el núcleo queda
// la galería (src/app/app.ts), que es la que cablea ese chrome. El shell = ambos.
const appTs = await readFile(join(root, 'src', 'app', 'app.ts'), 'utf8');
const shell = `${html}\n${appTs}`;

const failures = [];
const check = (cond, msg) => { if (!cond) failures.push(msg); };

check(
  /\[data-theme=["']dark["']\]/.test(isBase) && /\[data-theme=["']dark["']\]/.test(palettes),
  'is-base.scss y palettes.scss deben reaccionar a [data-theme=dark]',
);
check(
  /\[data-theme=["']light["']\]/.test(isBase) && /\[data-theme=["']light["']\]/.test(palettes),
  'is-base.scss y palettes.scss deben reaccionar a [data-theme=light]',
);
check(
  !/:is\(\s*:not\(\[data-theme\]\)/.test(palettes),
  'palettes.scss: no usar :not([data-theme]) suelto (pisa dark en descendientes)',
);
const catalog = JSON.parse(await readFile(join(root, 'src', 'styles', 'palettes.json'), 'utf8'));
check(catalog.length > 0, 'palettes.json vacio');
for (const p of catalog) {
  check(styles.includes(`[data-palette="${p.value}"]`), `missing ${p.value} palette`);
}
check(html.includes('data-palette="delfin"'), 'missing root palette delfin on <html>');
check(/\[data-theme="light"\]\[data-panda\]/.test(palettes) && /\[data-theme="dark"\]\[data-panda\]/.test(palettes), 'palettes.scss: data-panda invierte el fondo de página');
check(/\[data-theme="light"\]\[data-panda\]/.test(isBase), 'is-base.scss: data-panda invierte el fondo de página neutro');
// Panda invierte SOLO la página (fondo + textos): papeles, controles, brand-text y color-scheme siguen el tema.
// Antes `[data-theme=dark][data-panda]` iba en el bloque de `[data-theme=light]` y volteaba el tema entero.
for (const [nombre, css] of [['is-base.scss', isBase], ['palettes.scss', palettes]] as const) {
  const bloques = [...css.matchAll(/([^{}]*\[data-panda\][^{}]*)\{([^{}]*)\}/g)];
  check(bloques.length > 0, `${nombre}: sin bloques de data-panda`);
  for (const [, sel, cuerpo] of bloques) {
    const props = [...cuerpo.matchAll(/(--[\w-]+|color-scheme)\s*:/g)].map((m) => m[1]);
    const ajenas = props.filter((x) => !/^--iswc-(bg-page|text-page(-soft|-dim)?|paper-fill)$/.test(x));
    check(ajenas.length === 0, `${nombre}: ${sel.trim()} solo puede tocar --iswc-bg-page y --iswc-text-page*; toca ${ajenas.join(', ')}`);
  }
}

// Una etiqueta inline es `<svg …>`, `<use …>` o `<symbol …>`: el cierre de etiqueta distingue
// el markup de un tipo (`Record<symbol, unknown>`) o de una cadena que lo mentions.
const SVG_INLINE = /<(?:svg|symbol|use)(?=[\s/>])/i;
const codigoNucleo = sinComentarios(component);
check(!SVG_INLINE.test(html), 'index.html contiene <svg>/<use>/<symbol> inline');
check(!SVG_INLINE.test(codigoNucleo), 'los componentes del núcleo contienen <svg>/<use>/<symbol> inline');

check(!/--pg-/.test(styles), 'tokens legacy --pg- encontrados');
check(styles.includes('--iswc-bg:'), 'missing --iswc-bg: token');

// 8. Los tokens legacy de estado de campo (--iswc-b-required, --iswc-b-optional,
//    --iswc-b-readonly, --iswc-bg-readonly) fueron eliminados en W48 —
//    los consumidores en components/ usan sus fallbacks literales.
//    Verificamos que NO esten en is-base.scss ni palettes.scss.
const REMOVED_FIELD_TOKENS = ['--iswc-b-required', '--iswc-b-optional', '--iswc-b-readonly', '--iswc-bg-readonly'];
for (const t of REMOVED_FIELD_TOKENS) {
  check(!isBase.includes(`${t}:`), `is-base.scss ya no debe declarar ${t}`);
  check(!palettes.includes(`${t}:`), `palettes.scss ya no debe declarar ${t}`);
}

// 9. Delfín = hsl(210 42% 56%), un azul sobrio (R5: las semillas van desaturadas). El brand no se escribe a mano.
const cp = palettes.slice(palettes.indexOf('[data-palette="delfin"]'), palettes.indexOf('[data-palette="cardenal"]'));
check(/--iswc-brand-h:\s*210/.test(cp), 'delfin --iswc-brand-h debe ser 210');
check(/--iswc-brand-s:\s*42%/.test(cp), 'delfin --iswc-brand-s debe ser 42%');
check(/--iswc-brand-b:\s*56%/.test(cp), 'delfin --iswc-brand-b debe ser 56%');
check(!/--iswc-color-brand:\s*(?:dodgerblue|#[0-9a-f]{3,8})/i.test(cp), 'delfin no debe fijar --iswc-color-brand a mano');
check(/--iswc-color-seed:\s*hsl\(calc\(var\(--iswc-brand-h\)/.test(palettes), 'la semilla se deriva de h, s y b');
check(/--iswc-color-brand:\s*light-dark\(oklch\(from var\(--iswc-color-seed\)/.test(palettes), 'el brand sale de la semilla, con la luminosidad de cada tema');
check(/--iswc-color-contrast:\s*hsl\(calc\(var\(--iswc-contrast-h\)/.test(palettes), 'el contraste se deriva de su semilla');
check(/rgb\(from var\(--iswc-accent\) r g b \/ 12%\)/.test(palettes), 'el alpha del acento sale de rgb(from var(--iswc-accent))');
check(/--iswc-hue-rotate:\s*calc\(\(var\(--iswc-brand-h\) - var\(--iswc-logo-h\)\) \* 1deg\)/.test(palettes), 'falta --iswc-hue-rotate');
check(/:root,\s*\[data-palette="delfin"\]/.test(palettes), 'delfin debe aplicarse en :root como default');
for (const p of catalog) {
  check(palettes.includes(`--iswc-brand-h: ${p.h};`), `palettes.scss no tiene el h de ${p.value}`);
  check(palettes.includes(`--iswc-brand-s: ${p.s};`), `palettes.scss no tiene la s de ${p.value}`);
  check(palettes.includes(`--iswc-brand-b: ${p.b};`), `palettes.scss no tiene la b de ${p.value}`);
}

check(!/\bsize\s*=|["']size["']|pgSize|small\s*\|\s*medium\s*\|\s*large/.test(`${html}\n${component}`), 'size API legacy encontrada');

check(!/\b(?:height|padding(?:-inline)?|gap):\s*\d+(?:\.\d+)?px/.test(component), 'componente usa px en geometry (deberia ser em)');

check(/<iswc-doc-demo[\s>]/.test(html), 'index.html debe montar <iswc-doc-demo> (el chrome de la galería)');
// El markup del chrome (#previewFrame, #themeToggle, #fullscreenBtn) lo pinta el
// <iswc-doc-demo> de la LIB iswc-ui: en el núcleo solo queda la galería que lo cablea.
for (const id of ['previewFrame', 'themeToggle', 'fullscreenBtn']) {
  check(appTs.includes(`'${id}'`), `la galería no cablea #${id} (el chrome lo pinta el doc-demo de la LIB)`);
}

const WA_RE = /webawesome|Web Awesome|\bwa-[a-z]/i;
check(!WA_RE.test(shell), 'el shell (index.html + app.ts) contiene Web Awesome');

// Verifica todos los previews contra Web Awesome.
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('gobernanza/theme-contract', async () => {
  async function walk(dir) {
    const out = [];
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) out.push(...await walk(p));
      else if (e.isFile() && (e.name.endsWith('.html') || e.name.endsWith('.json'))) out.push(p);
    }
    return out;
  }
  // Los previews JSON (iswc-preview/v1) viven junto a su componente en
  // src/components/<cat>/<tag>.json; en src/previews/ solo queda el shell.
  const previews = [
    ...await walk(join(root, 'src', 'previews')),
    ...await walk(join(root, 'src', 'components')),
  ];
  let previewCount = 0;
  for (const f of previews) {
    previewCount++;
    const body = await readFile(f, 'utf8');
    if (WA_RE.test(body)) failures.push(`Web Awesome en preview: ${f.replace(root + '\\', '')}`);
  }
  
  console.log(`previews escaneados: ${previewCount}`);
  
  if (failures.length) {
    console.log('\nFAIL:');
    for (const f of failures.slice(0, 20)) console.log(`  - ${f}`);
    if (failures.length > 20) console.log(`  ... y ${failures.length - 20} mas`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  
  console.log(`theme-contract.test.ts: PASS — 2 temas, ${catalog.length} paletas + panda, tokens --iswc-*, sin Web Awesome`);
});

export default lista();
