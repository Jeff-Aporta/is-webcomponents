// @contexto INDICE.md · agents/tests/README.md
/**
 * coherencia-paleta.test.ts — guardián de la herramienta de coherencia de paleta y modo
 * (`agents/scripts/coherencia-paleta.mjs`).
 *
 *   (a) la herramienta existe y el uso inválido responde con código 2 (caja negra sobre la CLI: en este
 *       guardián NO se lanza Edge, que es lo lento y lo que depende de la máquina);
 *   (b) la lógica pura se prueba SIN navegador: contraste 21:1 (negro sobre blanco) y 1:1 (blanco sobre blanco),
 *       una superficie con el MISMO color en dark y light (fallo de a), una superficie con fondo fijo oscuro en
 *       modo claro (fallo de b), una marca que no cambia de paleta (fallo de d) y un caso que NO debe fallar
 *       (superficie que sí cambia con el modo y con buen contraste);
 *   (c) este guardián no depende de la red: la lógica se prueba con datos y la CLI se invoca sin navegador
 *       (ninguna petición HTTP, ningún puerto, ningún downloadable).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { contraste, evaluar, luminancia, parseColor } from '../../scripts/coherencia-paleta.mjs';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const SCRIPT = join(RAIZ, 'agents', 'scripts', 'coherencia-paleta.mjs');

/** Una superficie medida, como la devuelve la página: su fondo, su texto y si tiene texto legible. */
const superficie = (selector: string, fondo: string, texto: string | null) => ({
  selector,
  fondo,
  cadena: [fondo],
  borde: null,
  texto,
  tieneTexto: texto !== null,
});

/** Una combinación medida: paleta, modo, la marca que se ve y sus superficies. */
const combinacion = (
  paleta: string,
  modo: string,
  marca: string,
  superficies: ReturnType<typeof superficie>[],
  semanticos: string[] = [],
) => ({
  paleta,
  modo,
  marca,
  semanticos,
  dataPalette: paleta,
  dataTheme: modo,
  superficies,
});

/** Ejecuta la herramienta como lo haría una persona (código de salida y salida por consola). */
function ejecutar(args: string[]): { codigo: number; salida: string } {
  const esDeno = typeof Deno !== 'undefined';
  const comando = esDeno
    ? [Deno.execPath(), 'run', '-A', '--no-check', '--no-lock', SCRIPT, ...args]
    : [process.execPath, SCRIPT, ...args];
  const r = spawnSync(comando[0], comando.slice(1), { cwd: RAIZ, encoding: 'utf8', windowsHide: true });
  return { codigo: r.status ?? -1, salida: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/**
 * Las dos páginas de prueba de la herramienta, para que la comprobación manual sea reproducible:
 * una app coherente (todo con tokens `--iswc-*`: verde) y la misma app con un panel de color fijo (rojo).
 * Usan el CSS real del kit (`dist/cdn/core/palettes.min.css` y `is-base.min.css`), que va junto a la página.
 *
 * El guardián NO las abre (una prueba unitaria no lanza Edge): las páginas se montan a mano, se sirven en un
 * puerto libre y se pasan a la herramienta. Ver `agents/runbooks/coherencia-paleta-y-modo.md`.
 */
export const PAGINAS = {
  coherente: `<!doctype html>
<html lang="es" data-theme="dark" data-palette="delfin">
<head>
<meta charset="utf-8">
<title>App coherente</title>
<link rel="stylesheet" href="./palettes.min.css">
<link rel="stylesheet" href="./is-base.min.css">
<style>
  body { background: var(--iswc-bg); color: var(--iswc-text); font-family: system-ui, sans-serif; margin: 0; padding: 1.5em; }
  .panel { background: var(--iswc-bg-elev); border: 1px solid var(--iswc-border); border-radius: var(--iswc-radius); padding: 1em; margin-bottom: 1em; }
  .panel h2 { color: var(--iswc-text); margin: 0 0 .5em; }
  .nota { color: var(--iswc-text-soft); }
</style>
</head>
<body>
<h1>Panel de ejemplo</h1>
<section class="panel">
  <h2>Tarjeta</h2>
  <p class="nota">Texto secundario de la tarjeta.</p>
</section>
</body>
</html>
`,
  rota: `<!doctype html>
<html lang="es" data-theme="dark" data-palette="delfin">
<head>
<meta charset="utf-8">
<title>App con color fijo</title>
<link rel="stylesheet" href="./palettes.min.css">
<link rel="stylesheet" href="./is-base.min.css">
<style>
  body { background: var(--iswc-bg); color: var(--iswc-text); font-family: system-ui, sans-serif; margin: 0; padding: 1.5em; }
  .panel { background: var(--iswc-bg-elev); border: 1px solid var(--iswc-border); border-radius: var(--iswc-radius); padding: 1em; margin-bottom: 1em; }
  .panel h2 { color: var(--iswc-text); margin: 0 0 .5em; }
  .nota { color: var(--iswc-text-soft); }
  .fijo { background: rgb(43, 43, 43); color: rgb(240, 240, 240); padding: 1em; border-radius: var(--iswc-radius); }
</style>
</head>
<body>
<h1>Panel de ejemplo</h1>
<section class="panel">
  <h2>Tarjeta</h2>
  <p class="nota">Texto secundario de la tarjeta.</p>
</section>
<section class="fijo">
  <h2>Panel con color fijo</h2>
  <p>Este panel no cambia con el tema: la herramienta tiene que marcarlo.</p>
</section>
</body>
</html>
`,
};

test('gobernanza/coherencia-paleta: la herramienta existe y el uso inválido responde con código 2', () => {
  assert.ok(existsSync(SCRIPT), `falta la herramienta: ${SCRIPT}`);
  const invalido = ejecutar(['--url=']);
  assert.equal(invalido.codigo, 2, `el uso inválido debe salir con 2 (salida: ${invalido.salida.slice(0, 200)})`);
  assert.match(invalido.salida, /--url/, 'el error dice qué falta');
  assert.doesNotMatch(invalido.salida, /VEREDICTO/, 'sin URL no se emite veredicto');
});

test('gobernanza/coherencia-paleta: la ayuda lista las opciones y sale con código 0', () => {
  const ayuda = ejecutar(['--ayuda']);
  assert.equal(ayuda.codigo, 0, `la ayuda sale con 0 (salida: ${ayuda.salida.slice(0, 200)})`);
  assert.match(ayuda.salida, /--url=/, 'la ayuda dice cómo se pasa la URL');
  assert.match(ayuda.salida, /--paletas=/, 'la ayuda dice cómo se eligen las paletas');
});

test('gobernanza/coherencia-paleta: el contraste WCAG da 21:1 (negro sobre blanco) y 1:1 (blanco sobre blanco)', () => {
  const dos = (n: number) => Math.round(n * 100) / 100;
  assert.equal(dos(contraste([0, 0, 0], [255, 255, 255])), 21, 'negro sobre blanco');
  assert.equal(dos(contraste([255, 255, 255], [255, 255, 255])), 1, 'blanco sobre blanco');
  assert.equal(dos(contraste([255, 255, 255], [0, 0, 0])), 21, 'el ratio no depende del orden');
  assert.equal(Math.round(luminancia([255, 255, 255]) * 1000) / 1000, 1, 'la luminancia del blanco es 1');
  assert.equal(Math.round(luminancia([0, 0, 0]) * 1000) / 1000, 0, 'la luminancia del negro es 0');
});

test('gobernanza/coherencia-paleta: se entiende el color que devuelve el navegador (color(srgb ...))', () => {
  // El navegador devuelve `color(srgb r g b)` para lo que viene de un `color-mix()`
  // (los tokens del kit son color-mix/oklch): si no se entiende, la superficie no se mide.
  const srgb = parseColor('color(srgb 0.952 0.976 1)');
  assert.ok(srgb, 'el color del navegador tiene que entenderse');
  assert.equal(Math.round(srgb.r), 243, 'el canal rojo');
  assert.equal(Math.round(srgb.g), 249, 'el canal verde');
  assert.equal(Math.round(srgb.b), 255, 'el canal azul');
  assert.equal(srgb.a, 1, 'la opacidad');
  const conAlfa = parseColor('color(srgb 0.5 0.5 0.5 / 0.4)');
  assert.equal(conAlfa?.a, 0.4, 'la opacidad con barra');
  const porcentual = parseColor('color(srgb 100% 0% 0%)');
  assert.equal(Math.round(porcentual?.r ?? 0), 255, 'los porcentajes valen');
  assert.equal(parseColor('color(srgb 0 0)'), null, 'un color incompleto no se inventa');
});

test('gobernanza/coherencia-paleta: una superficie con el mismo fondo en dark y light es un fallo de (a)', () => {
  const informe = {
    paletas: ['delfin'],
    modos: ['dark', 'light'],
    combinaciones: [
      combinacion('delfin', 'dark', 'rgb(0, 128, 255)', [
        superficie('.panel', 'rgb(150, 150, 150)', 'rgb(20, 20, 20)'),
        superficie('.fondo', 'rgb(10, 10, 10)', 'rgb(250, 250, 250)'),
      ]),
      combinacion('delfin', 'light', 'rgb(0, 128, 255)', [
        superficie('.panel', 'rgb(150, 150, 150)', 'rgb(20, 20, 20)'),
        superficie('.fondo', 'rgb(250, 250, 250)', 'rgb(20, 20, 20)'),
      ]),
    ],
  };
  const r = evaluar(informe);
  const a = r.fallos.find((f) => f.regla === 'a' && f.selector === '.panel');
  assert.ok(a, `la superficie fija entre modos tiene que fallar en (a): ${JSON.stringify(r.fallos)}`);
  assert.equal(a.paleta, 'delfin', 'el fallo dice la paleta');
  assert.match(a.modo, /dark/, 'el fallo dice los modos comparados');
  assert.match(a.motivo, /no cambia/i, 'el fallo explica el motivo');
});

test('gobernancia/coherencia-paleta: una superficie con fondo fijo oscuro en modo claro es un fallo de (b)', () => {
  const informe = {
    paletas: ['delfin'],
    modos: ['dark', 'light'],
    combinaciones: [
      combinacion('delfin', 'dark', 'rgb(0, 128, 255)', [
        superficie('.fija', 'rgb(20, 20, 20)', 'rgb(240, 240, 240)'),
        superficie('.fondo', 'rgb(10, 10, 10)', 'rgb(250, 250, 250)'),
      ]),
      combinacion('delfin', 'light', 'rgb(0, 128, 255)', [
        superficie('.fija', 'rgb(20, 20, 20)', 'rgb(240, 240, 240)'),
        superficie('.fondo', 'rgb(250, 250, 250)', 'rgb(20, 20, 20)'),
      ]),
    ],
  };
  const r = evaluar(informe);
  const b = r.fallos.find((f) => f.regla === 'b' && f.selector === '.fija');
  assert.ok(b, `el fondo fijo oscuro en claro tiene que fallar en (b): ${JSON.stringify(r.fallos)}`);
  assert.equal(b.modo, 'light', 'el fallo dice el modo');
  assert.match(b.motivo, /oscuro/, 'el fallo explica el motivo');
});

test('gobernanza/coherencia-paleta: un color SEMANTICO del kit (exito, aviso) no es un color fijo ajeno', () => {
  // El verde de «terminado» es verde en oscuro y en claro: es del tema, no un color fijo.
  const informe = {
    paletas: ['delfin'],
    modos: ['dark', 'light'],
    combinaciones: [
      combinacion('delfin', 'dark', 'rgb(0, 128, 255)', [
        superficie('.estado', 'rgb(64, 192, 87)', 'rgb(255, 255, 255)'),
        superficie('.fondo', 'rgb(10, 10, 10)', 'rgb(250, 250, 250)'),
      ], ['rgb(64, 192, 87)']),
      combinacion('delfin', 'light', 'rgb(0, 128, 255)', [
        superficie('.estado', 'rgb(64, 192, 87)', 'rgb(255, 255, 255)'),
        superficie('.fondo', 'rgb(250, 250, 250)', 'rgb(20, 20, 20)'),
      ], ['rgb(64, 192, 87)']),
    ],
  };
  const r = evaluar(informe);
  const a = r.fallos.find((f) => f.regla === 'a' && f.selector === '.estado');
  assert.equal(a, undefined, 'el color semantico no falla en (a)');
  const b = r.fallos.find((f) => f.regla === 'b' && f.selector === '.estado');
  assert.equal(b, undefined, 'el color semantico no falla en (b)');
});

test('gobernanza/coherencia-paleta: una marca que no cambia de paleta es un fallo de (d)', () => {
  const combinaciones = ['delfin', 'cardenal'].flatMap((paleta) => ['dark', 'light'].map((modo) =>
    combinacion(paleta, modo, 'rgb(0, 128, 255)', [
      superficie('.fondo', modo === 'dark' ? 'rgb(10, 10, 10)' : 'rgb(250, 250, 250)', modo === 'dark' ? 'rgb(250, 250, 250)' : 'rgb(20, 20, 20)'),
    ])));
  const r = evaluar({ paletas: ['delfin', 'cardenal'], modos: ['dark', 'light'], combinaciones });
  const d = r.fallos.find((f) => f.regla === 'd');
  assert.ok(d, `dos paletas con la misma marca tienen que fallar en (d): ${JSON.stringify(r.fallos)}`);
  assert.match(d.motivo, /misma marca/i, 'el fallo explica el motivo');
});

test('gobernanza/coherencia-paleta: una superficie que cambia con el modo y con buen contraste NO falla', () => {
  const combinaciones = ['delfin', 'cardenal'].flatMap((paleta, i) => ['dark', 'light'].map((modo) =>
    combinacion(paleta, modo, i === 0 ? 'rgb(0, 128, 255)' : 'rgb(224, 49, 49)', [
      superficie('.panel', modo === 'dark' ? 'rgb(20, 20, 20)' : 'rgb(250, 250, 250)', modo === 'dark' ? 'rgb(240, 240, 240)' : 'rgb(20, 20, 20)'),
    ])));
  const r = evaluar({ paletas: ['delfin', 'cardenal'], modos: ['dark', 'light'], combinaciones });
  assert.deepEqual(r.fallos, [], `una app coherente no da fallos: ${JSON.stringify(r.fallos)}`);
  assert.equal(r.resumen.veredicto, 'verde', 'el veredicto de una app coherente es verde');
  assert.equal(r.resumen.combinaciones, 4, 'se evaluaron las 4 combinaciones del informe');
});

export default lista();
