// @contexto INDICE.md · agents/tests/README.md
// fx-shadow.test.ts — los efectos iswc-fx-* se ven DENTRO de un shadow (con useFx) en claro, oscuro y panda.
//   - cada efecto anima, la hoja se comparte y los tonos salen de la paleta;
//   - el esqueleto da el MISMO gris medio en los cuatro modos (píxeles reales, no el estilo calculado);
//   - con «menos movimiento» el esqueleto queda quieto a opacidad .6.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as esbuild from 'esbuild';
import { aliasKit } from '../../../src/cdn/build/alias.ts';
import { cssVirtual } from '../../../src/cdn/build/css-virtual.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { TIMEOUT_RENDER_NAVEGADOR, cerrarChromium, lanzarChromium } from '../_shared/navegador.ts';
import { correrCasos } from '../_shared/pagina.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const raiz = join(import.meta.dirname ?? '.', '..', '..', '..');
const ENTRADA = 'agents/tests/_shared/paginas/fx-shadow.ts';
const hojas = ['is-base.css', 'palettes.css'].map((n) => readFileSync(join(raiz, '.tmp-scss', 'src', 'styles', n), 'utf8')).join('\n');
const HTML = `<!doctype html><html lang="es" data-palette="olivino"><head><style>${hojas}</style></head><body></body></html>`;

test('navegador/fx: los efectos animan dentro de un shadow con useFx', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasos(ENTRADA, HTML);
  assert.ok(Object.keys(res).length >= 5, 'cinco casos como mínimo');
  assert.deepEqual(Object.entries(res).filter(([, r]) => r !== true), []);
});

test('navegador/fx: el esqueleto es el mismo gris medio en claro, oscuro y panda, y quieto con menos movimiento', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const salida = await esbuild.build({
    entryPoints: [join(raiz, ENTRADA)], bundle: true, ignoreAnnotations: true, format: 'esm', target: 'es2022', write: false,
    plugins: [aliasKit(), cssVirtual()], logLevel: 'silent',
  });
  const codigo = salida.outputFiles[0]!.text;
  const navegador = await lanzarChromium();
  try {
    const pagina = await navegador.newPage({ viewport: { width: 400, height: 300 } });
    await pagina.setContent(HTML);
    await pagina.addScriptTag({ content: codigo, type: 'module' });
    await pagina.waitForFunction(() => (globalThis as { __montarEsqueleto?: unknown }).__montarEsqueleto);
    const grises: Record<string, { min: number; max: number }> = {};
    for (const [modo, panda] of [['light', false], ['dark', false], ['light', true], ['dark', true]] as const) {
      await pagina.evaluate(([m, p]) => (globalThis as unknown as { __montarEsqueleto: (m: string, p: boolean) => void }).__montarEsqueleto(m, p), [modo, panda] as const);
      const caja = await pagina.locator('#sk').boundingBox();
      assert.ok(caja, 'la caja existe');
      const png = (await pagina.screenshot({ clip: { x: caja.x, y: caja.y, width: caja.width, height: caja.height } })).toString('base64');
      // Cada canal de cada píxel de la caja (fondo, texto y borde): todos deben ser el mismo gris.
      grises[`${modo}${panda ? '+panda' : ''}`] = await pagina.evaluate(async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const lienzo = document.createElement('canvas');
        lienzo.width = img.width;
        lienzo.height = img.height;
        const ctx = lienzo.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, img.width, img.height).data;
        let min = 255;
        let max = 0;
        for (let i = 0; i < d.length; i += 1) {
          if (i % 4 === 3) continue;
          min = Math.min(min, d[i]!);
          max = Math.max(max, d[i]!);
        }
        return { min, max };
      }, png);
    }
    for (const [modo, g] of Object.entries(grises)) {
      assert.ok(g.min >= 126 && g.max <= 130, `${modo}: la caja debe ser un gris medio uniforme (#808080), y fue ${g.min}..${g.max}`);
    }
    await pagina.emulateMedia({ reducedMotion: 'reduce' });
    await pagina.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'rm';
      host.attachShadow({ mode: 'open' }).innerHTML = '<div class="iswc-fx-skeleton">x</div>';
      document.body.append(host);
      (globalThis as unknown as { __useFx: (r: ShadowRoot) => void }).__useFx(host.shadowRoot!);
    });
    const quieto = await pagina.evaluate(() => {
      const caja = document.querySelector('#rm')!.shadowRoot!.firstElementChild!;
      const cs = getComputedStyle(caja);
      return { nombre: cs.animationName, opacidad: cs.opacity };
    });
    assert.deepEqual(quieto, { nombre: 'none', opacidad: '0.6' }, 'menos movimiento: quieto a opacidad .6');
  } finally {
    await cerrarChromium(navegador);
  }
});

export default lista();
