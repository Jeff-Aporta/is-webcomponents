// @contexto INDICE.md · agents/tests/README.md
/**
 * construir-app.test.ts — el conversor TS → `.mjs` de las apps (`src/cdn/build/construir-app.ts`, F10).
 *
 * Construye en `.tmp/construir-app/` una app mínima de fixture (dos componentes `xx-a`/`xx-b` con `.scss`, un módulo
 * común, un `boot.ts` plano y una vista) contra el `dist` LOCAL del kit servido estático en un puerto libre como «pin»
 * (`cdn`), y comprueba:
 *   A1 `.min.mjs` por entrada, `_chunks/` propios, `boot.js` IIFE, registrador `xxLoader.min.mjs` y `deps.json` con
 *      cierres válidos (cada ruta existe; el de `xx-a` incluye su entrada y el chunk común).
 *   A2 `boot.js` precarga lo de cada página (módulos del kit y de la app, y hojas base); HTML corto: import map → loader →
 *      registrador, en ese orden y dentro de las marcas.
 *   A3 `?v=` ausente sobre pin (`origenMutable: false`) y presente en origen mutable (registrador y entradas en el HTML;
 *      nunca dentro de un `.mjs` ni en un chunk).
 *   A4 idempotencia: una segunda corrida sin cambios no reescribe HTML y deja `dist` byte a byte igual (salvo el sello).
 *   A6 `plugin.json` (`iswc-plugin/v1`): tags con prefijo, rutas relativas existentes, cierres de chunks y la comprobación
 *      de `loadPlugin` (`comprobarManifiesto`/`entradasDe`) sobre el manifiesto real.
 *   A5 Edge headless: la vista define `xx-a` y `xx-b` con su estilo (`iswc:css`) sin pedir ningún `.css` de la app, y
 *      los cierres del registrador (`xxLoader.deps.json`) se piden una vez con la primera interacción, no al cargar.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { construirApp } from '../../../src/cdn/build/construir-app.ts';
import { guionPrecarga, leerPrecarga } from '../../../src/cdn/build/precarga-boot.ts';
import type { ConstruirAppOpts } from '../../../src/cdn/build/construir-app.schemas.ts';
import { type PluginInfo, type PluginLoaderApi } from '../../../src/cdn/schemas.ts';
import { cerrarChromium, lanzarChromium } from '../_shared/navegador.ts';
import { servirEstatico } from '../../scripts/medir-carga.mjs';

const { test, lista, after } = coleccionPruebas({ categoria: 'how', timeoutMs: 240000 });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
// Temporal PROPIO de esta corrida: una ruta fija se la pisan dos gates a la vez (una app que se borra
// mientras la otra la construye → «ENOENT» / «ENOTEMPTY»).
mkdirSync(join(RAIZ, '.tmp'), { recursive: true });
const BASE = mkdtempSync(join(RAIZ, '.tmp', 'construir-app-'));
const APP = join(BASE, 'app');
const DIST = join(APP, 'dist', 'cdn');
const VISTA = 'view/hola/index.html';
/** Ruta de la app dentro del repo, con `/` (la sirve el servidor estático de la raíz). */
const APP_REL = relative(RAIZ, APP).replaceAll('\\', '/');

/** De `view/hola/components/` a la raíz de la app de fixture (armado: el guardián de hermeticidad lee este archivo). */
const DESDE_VISTA = '../'.repeat(3);

const FUENTES: Record<string, string> = {
  'src/js/base/comun.ts': `export const saludo = (x: string): string => \`hola \${x}\`;\n`,
  'src/js/boot.ts': `document.documentElement.dataset.boot = '1';\n`,
  'src/js/components/xx/xx-a.ts': [
    `import { IswcElement, define } from '@jeff-aporta/iswc-base/core/iswc-element.min.mjs';`,
    `import css from 'iswc:css';`,
    `import { saludo } from '../../base/comun.js';`,
    `class XxA extends IswcElement { static override tag = 'xx-a'; static override css = css; onConnected() { this.shadowRoot!.textContent = saludo('a'); } }`,
    `define(XxA);`,
  ].join('\n'),
  'src/js/components/xx/xx-a.scss': `$c: rgb(1, 2, 3);\n:host { display: block; color: $c; }\n`,
  'view/hola/components/xx-b.ts': [
    `import { IswcElement, define } from '@jeff-aporta/iswc-base/core/iswc-element.min.mjs';`,
    `import css from 'iswc:css';`,
    `import { saludo } from '${DESDE_VISTA}src/js/base/comun.js';`,
    `class XxB extends IswcElement { static override tag = 'xx-b'; static override css = css; onConnected() { this.shadowRoot!.textContent = saludo('b'); } }`,
    `define(XxB);`,
  ].join('\n'),
  'view/hola/components/xx-b.scss': `:host { display: block; color: rgb(4, 5, 6); }\n`,
  // Componente de un tag del ECOSISTEMA (`iswc-*`): el kit no renombra tags, así que un plugin puede publicarlo.
  'src/js/components/xx/xx-c.ts': [
    `import { IswcElement, define } from '@jeff-aporta/iswc-base/core/iswc-element.min.mjs';`,
    `class XxC extends IswcElement { static override tag = 'iswc-grafico'; onConnected() { this.shadowRoot!.textContent = 'c'; } }`,
    `define(XxC);`,
  ].join('\n'),
  'src/palettes.json': JSON.stringify([
    { value: 'xx-peligro', label: 'Peligro 1', family: 'Estados', mood: 'Naranja de aviso.', h: 35, s: '95%', b: '52%', tint: 0.6 },
    { value: 'xx-suspendida', label: 'Suspendida', family: 'Estados', mood: 'Gris neutro para estado suspendido.', h: 0, s: '0%', b: '50%', tint: 0 },
  ], null, 2) + '\n',
  [VISTA]: `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>fixture construirApp</title>
<link rel="icon" href="data:,">
<script src="../../dist/cdn/boot.js"></script>
<template data-iswc="precarga:inicio"></template>
<template data-iswc="precarga:fin"></template>
<script type="module">
  await globalThis.iswcLoader.load('xx-a', 'xx-b');
  document.documentElement.setAttribute('data-app-ready', '');
</script>
</head>
<body><xx-a></xx-a><xx-b></xx-b></body>
</html>
`,
};

/** `sass` se importa al correr (no al cargar): el runner importa todos los archivos en un proceso para leer sus listas. */
async function fixture(): Promise<void> {
  const sass = await import('sass');
  rmSync(join(APP, '..'), { recursive: true, force: true });
  for (const [rel, texto] of Object.entries(FUENTES)) {
    mkdirSync(dirname(join(APP, rel)), { recursive: true });
    writeFileSync(join(APP, rel), texto);
    if (!rel.endsWith('.scss')) continue;
    const css = join(APP, '.tmp-scss', rel.replace(/\.scss$/, '.css'));
    mkdirSync(dirname(css), { recursive: true });
    writeFileSync(css, sass.compile(join(APP, rel), { style: 'expanded' }).css);
  }
}

function arbol(dir: string, out: Record<string, string> = {}): Record<string, string> {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) arbol(p, out);
    else out[relative(DIST, p).replaceAll('\\', '/')] = readFileSync(p, 'utf8');
  }
  return out;
}

const opciones = (cdn: string, origenMutable: boolean): ConstruirAppOpts => ({
  raiz: APP,
  prefijo: 'xx',
  pin: 'local',
  cdn,
  planos: ['src/js/boot.ts'],
  origenMutable,
  tags: { 'xx-a': 'src/js/components/xx/xx-a.ts', 'xx-b': 'view/hola/components/xx-b.ts' },
  html: [{ archivo: VISTA, kit: ['iswc-icon'], app: ['xx-a', 'xx-b'] }],
  plugin: { app: 'xx', repo: 'Jeff-Aporta/fixture-xx', titulo: 'Fixture' },
});

test('gobernanza/construir-app: A1–A5 conversor sobre una app de fixture', async (t) => {
  if (!existsSync(join(RAIZ, 'dist', 'cdn', 'core', 'loader.min.mjs'))) return t.skip('sin dist/cdn (corre deno task build)');
  await fixture();
  const srv = await servirEstatico(RAIZ);
  t.after(() => srv.cerrar());
  const cdn = `${srv.origen}/dist/cdn/`;

  // A1 + A3 (pin): salidas, deps.json y ningún ?v=
  const inf = await construirApp(opciones(cdn, false));
  for (const f of ['js/components/xx/xx-a.min.mjs', 'view/hola/components/xx-b.min.mjs', 'js/base/comun.min.mjs', 'boot.js', 'xxLoader.min.mjs', 'deps.json']) {
    assert.ok(existsSync(join(DIST, f)), `A1 falta dist/cdn/${f}`);
  }
  assert.ok(inf.chunks > 0 && readdirSync(join(DIST, '_chunks')).length === inf.chunks, 'A1 sin _chunks/ propios');
  assert.doesNotMatch(readFileSync(join(DIST, 'boot.js'), 'utf8'), /(?:import|export)/, 'A1 boot.js no es IIFE');
  const deps = JSON.parse(readFileSync(join(DIST, 'deps.json'), 'utf8'));
  for (const [tag, cierre] of Object.entries(deps.tags as Record<string, string[]>)) {
    for (const r of cierre) assert.ok(existsSync(join(DIST, r)), `A1 ${tag}: ${r} no existe`);
  }
  assert.ok(deps.tags['xx-a'].includes('js/components/xx/xx-a.min.mjs') && deps.tags['xx-a'].some((r: string) => r.startsWith('_chunks/')), 'A1 cierre de xx-a sin su entrada o sin chunk');
  assert.deepEqual(inf.tags, ['xx-a', 'xx-b']);
  const htmlPin = readFileSync(join(APP, VISTA), 'utf8');
  assert.ok(!/\?v=/.test(htmlPin) && !readFileSync(join(DIST, 'xxLoader.min.mjs'), 'utf8').includes('?v='), 'A3 ?v= sobre pin');

  // A6 plugin.json: el contrato que lee `iswcLoader.loadPlugin` de otra app
  const man = JSON.parse(readFileSync(join(DIST, 'plugin.json'), 'utf8'));
  assert.equal(man.schema, 'iswc-plugin/v1');
  assert.deepEqual([man.app, man.repo, man.prefijo, man.loader], ['xx', 'Jeff-Aporta/fixture-xx', 'xx-', 'xxLoader.min.mjs'], 'A6 cabecera del manifiesto');
  assert.deepEqual(Object.keys(man.tags), ['xx-a', 'xx-b'], 'A6 tags');
  assert.ok(!JSON.stringify(man).includes('?v='), 'A6 ?v= sobre pin');
  for (const href of [...Object.values(man.tags as Record<string, string>), ...Object.values(man.deps as Record<string, string[]>).flat()]) {
    assert.ok(existsSync(join(DIST, href)), `A6 plugin.json apunta a ${href}, que no existe`);
  }
  // A6b paletas: UN archivo de ruta fija (`palettes.json` junto a plugin.json), con hash y sin declararlo en el manifiesto.
  assert.ok(!man.paletas, 'A6b plugin.json ya no lista las paletas: la ruta es fija');
  const archivoPaletas = JSON.parse(readFileSync(join(DIST, 'palettes.json'), 'utf8')) as { value: string }[];
  assert.deepEqual(archivoPaletas.map((p) => p.value), ['xx-peligro', 'xx-suspendida'], 'A6b palettes.json con todas las paletas');
  assert.ok(man.hashes['palettes.json'], 'A6b palettes.json lleva hash de contenido');
  assert.ok(!man.herramientas || Array.isArray(man.herramientas), 'A6b herramientas opcional');
  const plug = await import('../../../src/cdn/loader-plugin.ts');
  const peticion = { app: 'xx', repo: 'Jeff-Aporta/fixture-xx', sha: 'a'.repeat(40), prefijo: 'xx-' };
  const raizPlugin = 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/fixture-xx@' + 'a'.repeat(40) + '/dist/cdn/';
  // El enrutador ya no lee el manifiesto: importa el loader PROPIO de la app (`xxLoader.min.mjs`), que se registra solo.
  assert.equal(plug.loaderDe(man.prefijo), man.loader, 'A6 el manifiesto declara el loader que importa el enrutador');
  assert.ok(existsSync(join(DIST, man.loader as string)), 'A6 el loader de la app no existe');
  const registrados: Record<string, { href: string }> = {};
  const cargados: string[] = [];
  const api: PluginLoaderApi = {
    registerApp(map) { Object.assign(registrados, map); return api; },
    getAppComponents: () => registrados,
    load(...ids: string[]) { cargados.push(...ids); return Promise.resolve({}); },
  };
  const plugins: PluginInfo[] = [];
  const importados: string[] = [];
  const info = await plug.cargarPlugin(api, { routeHref: (h: string) => h }, plugins, peticion, (url: string) => {
    importados.push(url);
    // El loader de la app registra SUS rutas (esto es lo que hace `xxLoader.min.mjs` al importarse).
    for (const [tag, href] of Object.entries(man.tags as Record<string, string>)) registrados[tag] = { href: new URL(href, raizPlugin).href };
    return Promise.resolve({});
  });
  assert.deepEqual(importados, [`${raizPlugin}xxLoader.min.mjs`], 'A6 el enrutador importa el loader de la app');
  assert.deepEqual(info.tags, ['xx-a', 'xx-b'], 'A6 tags que registró el loader de la app');
  assert.equal(registrados['xx-a']!.href, `${raizPlugin}js/components/xx/xx-a.min.mjs`, 'A6 href absoluto de xx-a');
  assert.deepEqual(cargados, [], 'A6 sin tags pedidos: no los carga de inmediato');
  plug.reiniciarPlugins(plugins);

  // A2 orden del bloque
  const bloque = htmlPin.slice(htmlPin.indexOf('<template data-iswc="precarga:inicio"></template>'), htmlPin.indexOf('<template data-iswc="precarga:fin"></template>'));
  const pos = (s: string) => {
    const i = bloque.indexOf(s);
    assert.ok(i >= 0, `A2 falta en el bloque: ${s}`);
    return i;
  };
  const orden = [
    pos('<script type="importmap">'),
    pos(`<script type="module" src="${cdn}core/loader.min.mjs"></script>`),
    pos('<script type="module" src="../../dist/cdn/xxLoader.min.mjs"></script>'),
  ];
  assert.deepEqual(orden, [...orden].sort((a, b) => a - b), 'A2 orden del bloque');
  const mapa = JSON.parse(bloque.match(/<script type="importmap">(.*?)<\/script>/)![1]!);
  assert.equal(mapa.imports['@jeff-aporta/iswc-base/'], cdn);
  assert.equal(mapa.imports.zod, `${cdn}lib/zod.min.mjs`);
  assert.ok(!/modulepreload|rel="preload"/.test(htmlPin), 'A2 la precarga sigue escrita en el HTML');
  assert.ok(htmlPin.trimEnd().split('\n').length <= 40, 'A2 la página pasa de 40 líneas');
  const precarga = leerPrecarga(readFileSync(join(DIST, 'boot.js'), 'utf8'))[VISTA]!;
  assert.ok(precarga.modulos.includes(`${cdn}core/loader.min.mjs`), 'A2 sin el loader');
  assert.ok(precarga.modulos.includes('~js/components/xx/xx-a.min.mjs'), 'A2 sin la entrada de la app');
  assert.ok(precarga.modulos.includes(`${cdn}media/icon.min.mjs`), 'A2 sin el cierre de iswc-icon');
  assert.ok(precarga.modulos.includes(`${cdn}core/iswc-element.min.mjs`), 'A2 sin lo que la app importa del kit por alias');
  assert.deepEqual(precarga.hojas, [`${cdn}is-base.min.css`, `${cdn}palettes.min.css`], 'A2 hojas base');
  assert.deepEqual(precarga.datos, [], 'A2 precarga .css de un componente con iswc:css');
  // Cada dirección va una sola vez en `boot.js`, aunque la pidan muchas páginas.
  const comun = { modulos: ['~js/comun.min.mjs'], datos: [], hojas: [`${cdn}is-base.min.css`] };
  const varias = guionPrecarga({ 'a.html': comun, 'b.html': comun }, '../../');
  assert.equal(varias.split('comun.min.mjs').length - 1, 1, 'A2 la dirección se repite por página');
  assert.deepEqual(leerPrecarga(varias), { 'a.html': comun, 'b.html': comun }, 'A2 la tabla no devuelve la precarga de cada página');

  // A2 `boot.js` en el navegador: pone los `<link>` de SU página, y en otra no pone nada.
  const enlaces = (ruta: string): { rel: string; href: string }[] => {
    const puestos: Record<string, string>[] = [];
    const documento = {
      currentScript: { src: 'https://app.test/sub/dist/cdn/boot.js?v=1' },
      documentElement: { dataset: {} },
      querySelector: () => ({ nextSibling: {} }),
      createElement: () => ({ setAttribute(k: string, v: string) { (this as unknown as Record<string, string>)[k] = v; } }),
      createDocumentFragment: () => ({ appendChild: (l: Record<string, string>) => puestos.push(l) }),
      head: { appendChild: () => {} },
    };
    new Function('document', 'location', readFileSync(join(DIST, 'boot.js'), 'utf8'))(documento, { pathname: ruta });
    return puestos as unknown as { rel: string; href: string }[];
  };
  const carpeta = VISTA.replace(/index\.html$/, '');
  assert.equal(enlaces(`/sub/${VISTA}`).length, precarga.modulos.length + 2, 'A2 boot.js no pone la precarga de la página');
  assert.deepEqual(enlaces(`/sub/${carpeta}`).map((l) => l.href), enlaces(`/sub/${VISTA}`).map((l) => l.href), 'A2 la carpeta no equivale a su index.html');
  assert.ok(enlaces(`/sub/${VISTA}`).some((l) => l.rel === 'modulepreload' && l.href === 'https://app.test/sub/dist/cdn/js/components/xx/xx-a.min.mjs'), 'A2 la ruta de la app no sale de la carpeta de boot.js');
  assert.equal(enlaces('/sub/otra/').length, 0, 'A2 una página sin precarga recibe la de otra');

  // A3 (origen mutable): ?v= en el registrador y en el HTML; nunca dentro de un .mjs ni en un chunk
  await construirApp(opciones(cdn, true));
  const htmlMut = readFileSync(join(APP, VISTA), 'utf8');
  assert.match(htmlMut, /src="\.\.\/\.\.\/dist\/cdn\/xxLoader\.min\.mjs\?v=[0-9a-z]+"/, 'A3 registrador sin ?v=');
  const modulosMut = leerPrecarga(readFileSync(join(DIST, 'boot.js'), 'utf8'))[VISTA]!.modulos;
  assert.ok(modulosMut.some((m) => /^~js\/components\/xx\/xx-a\.min\.mjs\?v=[0-9a-z]+$/.test(m)), 'A3 entrada sin ?v=');
  assert.ok(!modulosMut.some((m) => /_chunks\/.*\?v=/.test(m)), 'A3 chunk con ?v= en la precarga');
  assert.match(htmlMut, /src="\.\.\/\.\.\/dist\/cdn\/boot\.js\?v=[0-9a-z]+"/, 'A3 boot.js fuera del bloque sin ?v=');
  assert.ok(!/_chunks\/[^"]+\?v=/.test(htmlMut), 'A3 chunk con ?v=');
  assert.match(readFileSync(join(DIST, 'xxLoader.min.mjs'), 'utf8'), /xx-a\.min\.mjs\?v=/, 'A3 el registrador no sella');
  const conV = Object.entries(arbol(DIST)).filter(([f, txt]) => f.endsWith('.mjs') && f !== 'xxLoader.min.mjs' && /\?v=/.test(txt)).map(([f]) => f);
  assert.deepEqual(conV, [], 'A3 .mjs con ?v= dentro');

  // A3b un guion propio de la página lleva los mismos sellos que su HTML, y el suyo cambia con su texto.
  const guionPropio = join(APP, dirname(VISTA), 'propio.js');
  writeFileSync(guionPropio, "await import('../../dist/cdn/xxLoader.min.mjs?v=viejo');\n");
  writeFileSync(join(APP, VISTA), htmlMut.replace('</head>', '<script type="module" src="./propio.js"></script>\n</head>'));
  await construirApp(opciones(cdn, true));
  const conGuion = readFileSync(join(APP, VISTA), 'utf8');
  const selloHtml = conGuion.match(/xxLoader\.min\.mjs\?v=([0-9a-z]+)/)?.[1];
  assert.ok(selloHtml, 'A3b el HTML no sella el registrador');
  assert.equal(readFileSync(guionPropio, 'utf8'), `await import('../../dist/cdn/xxLoader.min.mjs?v=${selloHtml}');\n`, 'A3b el guion pide otro sello que el HTML');
  assert.match(conGuion, /src="\.\/propio\.js\?v=[0-9a-z]+"/, 'A3b el guion de la página va sin sello');
  assert.deepEqual((await construirApp(opciones(cdn, true))).html, [], 'A3b no es idempotente');
  rmSync(guionPropio);
  writeFileSync(join(APP, VISTA), htmlMut);

  // A4 idempotencia
  const antes = arbol(DIST);
  const inf2 = await construirApp(opciones(cdn, true));
  assert.deepEqual(inf2.html, [], 'A4 la segunda corrida reescribió HTML');
  assert.equal(readFileSync(join(APP, VISTA), 'utf8'), htmlMut);
  const despues = arbol(DIST);
  delete antes['build-stamp.json'];
  delete despues['build-stamp.json'];
  assert.deepEqual(Object.keys(despues).sort(), Object.keys(antes).sort(), 'A4 cambió la lista de archivos');
  for (const f of Object.keys(antes)) assert.equal(despues[f], antes[f], `A4 cambió dist/cdn/${f}`);

  // A5 Edge headless
  const nav = await lanzarChromium();
  t.after(() => cerrarChromium(nav));
  const pagina = await nav.newPage();
  const css: string[] = [];
  const errores: string[] = [];
  const pedidosDeps: string[] = [];
  pagina.on('request', (r) => {
    if (r.url().startsWith(`${srv.origen}/.tmp/`) && /\.css(?:[?#]|$)/.test(r.url())) css.push(r.url());
    if (r.url().includes('xxLoader.deps.json')) pedidosDeps.push(r.url());
  });
  pagina.on('pageerror', (e) => errores.push(String(e)));
  await pagina.goto(`${srv.origen}/${APP_REL}/${VISTA}`);
  await pagina.waitForSelector('html[data-app-ready]', { timeout: 30000 });
  // Texto (no función): se evalúa en la página y el test no necesita los tipos del DOM.
  const estado = await pagina.evaluate(`['xx-a', 'xx-b'].map((tag) => ({
    tag,
    definido: !!customElements.get(tag),
    color: getComputedStyle(document.querySelector(tag)).color,
    texto: document.querySelector(tag).shadowRoot?.textContent ?? '',
  }))`);
  assert.deepEqual(errores, [], 'A5 errores en la página');
  assert.deepEqual(estado, [
    { tag: 'xx-a', definido: true, color: 'rgb(1, 2, 3)', texto: 'hola a' },
    { tag: 'xx-b', definido: true, color: 'rgb(4, 5, 6)', texto: 'hola b' },
  ], 'A5 tags sin definir o sin estilo');
  assert.deepEqual(css, [], 'A5 la vista pidió .css de la app por red');
  // Los cierres para el loader (`xxLoader.deps.json`) no se piden al cargar, sino con la primera interacción.
  assert.ok(existsSync(join(DIST, 'xxLoader.deps.json')), 'A5 falta xxLoader.deps.json');
  await pagina.waitForTimeout(300);
  assert.deepEqual(pedidosDeps, [], 'A5 los deps se pidieron sin interacción');
  await pagina.mouse.move(20, 20);
  await pagina.waitForResponse((r) => r.url().includes('xxLoader.deps.json'), { timeout: 10000 });
  assert.equal(pedidosDeps.length, 1, 'A5 los deps no se pidieron una vez al interactuar');
});

test('gobernanza/construir-app: A7 un plugin publica tags que NO empiezan por su prefijo', async (t) => {
  if (!existsSync(join(RAIZ, 'dist', 'cdn', 'core', 'loader.min.mjs'))) return t.skip('sin dist/cdn (corre deno task build)');
  await fixture();
  const srv = await servirEstatico(RAIZ);
  t.after(() => srv.cerrar());
  const cdn = `${srv.origen}/dist/cdn/`;
  // Un plugin del ecosistema publica tags `iswc-*` (el kit no renombra tags): los declara en `registra`.
  const opts = opciones(cdn, false);
  await construirApp({
    ...opts,
    tags: { ...opts.tags, 'iswc-grafico': 'src/js/components/xx/xx-c.ts' },
    plugin: { ...opts.plugin!, registra: ['iswc-grafico'] },
  });
  const man = JSON.parse(readFileSync(join(DIST, 'plugin.json'), 'utf8'));
  assert.ok('iswc-grafico' in (man.tags as Record<string, string>), 'A7 el manifiesto no declara el tag ajeno al prefijo');
  assert.deepEqual(man.registra, ['iswc-grafico'], 'A7 el manifiesto no declara «registra»');
  // Sin declararlo, el build falla: un tag ajeno al prefijo es un error (no se publica a escondidas).
  await assert.rejects(
    () => construirApp({ ...opts, tags: { ...opts.tags, 'iswc-grafico': 'src/js/components/xx/xx-c.ts' } }),
    /no empieza por xx-|ni está en «registra»/,
    'A7 el build aceptó un tag ajeno al prefijo sin declararlo',
  );
});

// El temporal es de esta corrida: se borra al terminar (si no, `.tmp/` acumula fixtures).
after(() => {
  rmSync(BASE, { recursive: true, force: true });
});

export default lista();
