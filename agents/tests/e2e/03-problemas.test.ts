// @contexto INDICE.md · agents/tests/README.md
// 03-problemas.test.ts: barrido detector (el "ataque") por las vistas del
// catalogo. Abre cada tag con ?s= y exige: sin errores de consola
// (console.error), sin patrones de peligro en el arbol de accesibilidad y sin
// rastro de CodeMirror. Cada hallazgo se reporta con la vista, el texto y una
// captura como evidencia. Este test queda ROJO mientras existan problemas
// reales en la galeria/componentes.
import assert from 'node:assert/strict';
import type { Page } from '@browserbasehq/stagehand';
import { arrancar, openGallery, arbolText, evidencia, problemasOfConsole, rastroCodeMirror, createTestE2E } from '../.audit/e2e/harness.ts';
import { faltanRequisitos, ENV } from '../.audit/e2e/env.ts';
import { type CtxE2E } from '../.audit/e2e/schemas.ts';
import { coleccionTests } from '../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list, before, after } = coleccionTests({ categoria: 'what' });

const DISPONIBLE = faltanRequisitos().length === 0;
let ctx: CtxE2E | null = null;
const testE2E = createTestE2E(() => (ctx ? ctx.page : null));

before(async () => {
  if (!DISPONIBLE) return;
  ctx = await arrancar({ etiqueta: '03-problemas' });
});

after(async () => {
  if (ctx) await ctx.cerrar();
});

function pagina(): Page {
  assert.ok(ctx, 'contexto no disponible');
  return ctx.page;
}
type Hallazgo = { vista: string; tipo: string; text: string; captura: string; };
testE2E('barrido: ninguna vista del catalogo debe producir errores ni peligros', { timeout: 900000 }, async (t) => {
  if (!DISPONIBLE) return t.skip('faltan variables E2E');
  const page = pagina();
  const hallazgos: Hallazgo[] = [];
  const vistas: Array<string | null> = [null, ...ENV.sweep]; // home + sweep
  for (const tag of vistas) {
    const nombre = tag ?? 'home';
    const marcador = ctx!.consola.length;
    try {
      await openGallery(page, tag, { ms: 4500 });
    } catch (e) {
      hallazgos.push({
        vista: nombre,
        tipo: 'montaje',
        text: String(e instanceof Error ? e.message : e).slice(0, 300),
        captura: '',
      });
      continue;
    }
    await new Promise((r) => setTimeout(r, 1200));
    const problemas = problemasOfConsole(ctx!.consola.slice(marcador));
    const rastro = await rastroCodeMirror(page);
    const arbol = await arbolText(page);
    const textAlerta = /TypeError|ReferenceError|is not defined|Uncaught|Cannot read propert|Failed to fetch|Internal Server Error/i.exec(arbol);
    const ev = await evidencia(page, `03-${nombre.replace(/^iswc-/, '')}`);
    t.diagnostic(`vista ${nombre}: ${problemas.length} error(es) de consola, rastro CM ${rastro.total}; captura ${ev.png}`);
    for (const p of problemas) {
      hallazgos.push({ vista: nombre, tipo: p.tipo, text: p.text, captura: ev.png });
    }
    if (rastro.total > 0) {
      hallazgos.push({
        vista: nombre,
        tipo: 'rastro-codemirror',
        text: JSON.stringify({ nodos: rastro.nodos, resources: rastro.resources, tags: rastro.tags }),
        captura: ev.png,
      });
    }
    if (textAlerta && problemas.length === 0) {
      hallazgos.push({ vista: nombre, tipo: 'texto-en-pantalla', text: textAlerta[0], captura: ev.png });
    }
  }
  const resumen = hallazgos.map((h) => `[${h.vista}] ${h.tipo}: ${h.text}${h.captura ? ` (${h.captura})` : ''}`).join('\n');
  assert.deepEqual(
    hallazgos,
    [],
    `PROBLEMAS DETECTADOS en la galeria iswc-base:\n${resumen}`,
  );
});

testE2E('sin rastro de CodeMirror tras el barrido (motor nativo)', { timeout: 60000 }, async (t) => {
  if (!DISPONIBLE) return t.skip('faltan variables E2E');
  const page = pagina();
  const rastro = await rastroCodeMirror(page);
  assert.equal(rastro.total, 0, `no debe quedar rastro de codemirror tras el barrido (${JSON.stringify(rastro)})`);
});

export default list();
