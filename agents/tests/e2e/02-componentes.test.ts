// @contexto INDICE.md · agents/tests/README.md
// S-D5: requisito de agents/specs/diagramas/spec.md (WHAT-first, ver agents/specs/testing.md S-T6)
// 02-componentes.test.ts: visita representativa por categorias del catalogo.
// Para cada tag: el preview controlado monta contenido real (no placeholder),
// el componente esta definido y el docs usa instancias del kit. Las vistas
// pesadas (diagramas/graficos) exigen ademas senal de render (svg/canvas).
import assert from 'node:assert/strict';
import type { Page } from '@browserbasehq/stagehand';
import { arrancar, abrirGaleria, esperarMs, evidencia, crearTestE2E } from '../.audit/e2e/harness.ts';
import { faltanRequisitos } from '../.audit/e2e/env.ts';
import type { CtxE2E } from '../.audit/e2e/schemas/tipos.schemas.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });

const DISPONIBLE = faltanRequisitos().length === 0;
let ctx: CtxE2E | null = null;
const testE2E = crearTestE2E(() => (ctx ? ctx.page : null));

before(async () => {
  if (!DISPONIBLE) return;
  ctx = await arrancar({ etiqueta: '02-componentes' });
});

after(async () => {
  if (ctx) await ctx.cerrar();
});

function pagina(): Page {
  assert.ok(ctx, 'contexto no disponible');
  return ctx.page;
}

/** [tag, senal extra opcional { svg: true }] */
const VISTAS: Array<[string, { svg: boolean } | null]> = [
  ['iswc-button', null],
  ['iswc-input', null],
  ['iswc-icon', null],
  ['iswc-progress-bar', null],
  ['iswc-confirm-modal', null],
  ['iswc-cdn-snippet', null],
  ['iswc-component-diagram', { svg: true }],
  ['iswc-flowchart', { svg: true }],
  ['iswc-er-diagram', { svg: true }],
  ['iswc-bar-chart', { svg: true }],
  ['iswc-split-panel', null],
];
type EstadoVista = { definido: boolean; instancias: number; texto: number; svg: number; canvas: number; demos: number; };
testE2E('cada vista representativa monta contenido real con su componente definido', { timeout: 600000 }, async (t) => {
  if (!DISPONIBLE) return t.skip('faltan variables E2E');
  const page = pagina();
  const fallos: string[] = [];
  for (const [tag, senal] of VISTAS) {
    try {
      await abrirGaleria(page, tag, { ms: 5000 });
    } catch (e) {
      fallos.push(`${tag}: no monto preview — ${String(e instanceof Error ? e.message : e).slice(0, 200)}`);
      continue;
    }
    await esperarMs(2000);
    const r = (await page.evaluate((tg: string) => {
      const host = document.getElementById('previewHost');
      // Los diagramas/graficos dibujan dentro de su shadow root: contar
      // svg/canvas penetrando todos los shadow roots del host.
      const cuentaPercolando = (raiz: ParentNode, sel: string): number => {
        let n = raiz.querySelectorAll(sel).length;
        for (const el of raiz.querySelectorAll('*')) {
          const sr = (el as HTMLElement).shadowRoot;
          if (sr) n += cuentaPercolando(sr, sel);
        }
        return n;
      };
      return {
        definido: !!customElements.get(tg),
        instancias: host?.querySelectorAll(tg).length ?? 0,
        texto: (host?.textContent ?? '').trim().length,
        svg: host ? cuentaPercolando(host, 'svg') : 0,
        canvas: host ? cuentaPercolando(host, 'canvas') : 0,
        demos: host?.querySelectorAll('iswc-demo').length ?? 0,
      };
    }, tag)) as EstadoVista;
    if (!r.definido) fallos.push(`${tag}: el custom element no esta definido`);
    if (r.instancias === 0 && r.demos === 0) {
      fallos.push(`${tag}: el preview no monta instancias ni demos (texto ${r.texto})`);
    }
    if (r.texto < 120) fallos.push(`${tag}: contenido demasiado corto (${r.texto})`);
    if (senal?.svg && r.svg === 0 && r.canvas === 0) {
      fallos.push(`${tag}: vista de diagrama/grafico sin svg ni canvas (${r.svg}/${r.canvas})`);
    }
    t.diagnostic(`vista ${tag}: ${r.instancias} instancias, ${r.demos} demos, texto ${r.texto}, svg ${r.svg}, canvas ${r.canvas}`);
    await evidencia(page, `02-${tag}`);
  }
  assert.deepEqual(fallos, [], `FALLOS DE RENDER:\n${fallos.join('\n')}`);
});

export default lista();
