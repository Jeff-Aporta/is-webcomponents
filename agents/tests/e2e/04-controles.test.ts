// @contexto INDICE.md · agents/tests/README.md
// 04-controles.test.ts: e2e DATA-DRIVEN por componente sobre el playground.
// Descubre en src/previews los JSON (iswc-preview/v1) cuyos bloques declaran
// `controls` y, por cada tag: abre la vista, localiza los paneles
// <iswc-preview-controls>, manipula cada control (select/boolean/text/number/
// range/color/json) y verifica que el host del componente reacciona
// (prop/attr) — el cambio SIEMPRE viaja JSON -> prop/attr, nunca otro sistema.
// Filtro opcional: E2E_TAGS=iswc-button,iswc-code (coma separada).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@browserbasehq/stagehand';
import { arrancar, abrirGaleria, esperarMs, evidencia, problemasDeConsola, crearTestE2E } from '../.audit/e2e/harness.ts';
import { faltanRequisitos } from '../.audit/e2e/env.ts';
import { repoDir } from '../.audit/e2e/env.ts';
import { type CtxE2E } from '../.audit/e2e/schemas.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });

const DISPONIBLE = faltanRequisitos().length === 0;
let ctx: CtxE2E | null = null;
const testE2E = crearTestE2E(() => (ctx ? ctx.page : null));

before(async () => {
  if (!DISPONIBLE) return;
  ctx = await arrancar({ etiqueta: '04-controles' });
});

after(async () => {
  if (ctx) await ctx.cerrar();
});

function pagina(): Page {
  assert.ok(ctx, 'contexto no disponible');
  return ctx.page;
}

const previewsDir = join(repoDir, 'src', 'previews');
type TagConControles = { tag: string; cat: string; nControles: number; nPaneles: number; };
/** Documentación .md del componente (si existe) para verificar objetivos. */
function mdDelComponente(tag: string, cat: string): string | null {
  const base = tag.replace(/^iswc-/, '');
  const candidatos = [
    join(repoDir, 'src', 'components', cat, `${tag}.md`),
    join(repoDir, 'src', 'components', cat, `${base}.md`),
  ];
  for (const c of candidatos) {
    try {
      const texto = readFileSync(c, 'utf8').toLowerCase();
      if (texto.trim()) return texto;
    } catch {
      /* siguiente candidato */
    }
  }
  return null;
}

function listarTagsConControles(): TagConControles[] {
  const out: TagConControles[] = [];
  const walk = (dir: string): void => {
    for (const nombre of readdirSync(dir)) {
      const p = join(dir, nombre);
      const st = statSync(p);
      if (st.isDirectory()) {
        if (nombre === '_kit') continue;
        walk(p);
      } else if (nombre.endsWith('.json') && !nombre.startsWith('_')) {
        try {
          const def = JSON.parse(readFileSync(p, 'utf8')) as {
            tag?: string;
            sections?: Array<{ blocks?: Array<Record<string, unknown>> }>;
          };
          if (!def.tag || !Array.isArray(def.sections)) continue;
          let nPaneles = 0;
          let nControles = 0;
          for (const sec of def.sections) {
            for (const b of sec.blocks ?? []) {
              const ctr = (b as { controls?: unknown[] }).controls;
              if (Array.isArray(ctr) && ctr.length > 0) {
                nPaneles++;
                nControles += ctr.length;
              }
            }
          }
          if (nPaneles > 0) {
            const rel = p.slice(previewsDir.length + 1);
            const cat = rel.split(/[\\/]/)[0] ?? '';
            out.push({ tag: def.tag, cat, nControles, nPaneles });
          }
        } catch {
          /* JSON inválido: lo reporta preview-json-contract */
        }
      }
    }
  };
  walk(previewsDir);
  const solo = process.env.E2E_TAGS?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
  return solo.length ? out.filter((t) => solo.includes(t.tag)) : out;
}
type ControlVivo = { control: string; prop: string; label: string; options?: Array<{ value: unknown; label: string }>; min?: number; max?: number; value?: unknown; };
type PanelVivo = { idx: number; target: string; spec: ControlVivo[]; };
async function panelesVivos(page: Page): Promise<PanelVivo[]> {
  return (await page.evaluate(() => {
    const paneles = [...document.querySelectorAll('iswc-preview-controls')];
    return paneles.map((p, idx) => ({
      idx,
      target: (p as HTMLElement).dataset.target ?? '',
      spec: (((p as unknown as { getSpec: () => unknown }).getSpec?.() ?? []) as ControlVivo[]).map((s) => ({ ...s })),
    }));
  })) as PanelVivo[];
}

function nuevoValor(c: ControlVivo): { v: unknown; esperado: unknown } {
  switch (c.control) {
    case 'select': {
      const opciones = c.options ?? [];
      const actual = String(c.value ?? '');
      const op = opciones.find((o) => String(o.value) !== actual) ?? opciones[0];
      return { v: op?.value ?? '', esperado: op?.value ?? '' };
    }
    case 'boolean':
      return { v: !c.value, esperado: !c.value };
    case 'text':
      return { v: `E2E ${c.label}`, esperado: `E2E ${c.label}` };
    case 'color':
      return { v: '#ff6600', esperado: '#ff6600' };
    case 'number': {
      const base = Number(c.value ?? 0);
      const v = Number.isFinite(base) ? base + 1 : 5;
      return { v, esperado: v };
    }
    case 'range': {
      const min = c.min ?? 0;
      const max = c.max ?? 100;
      return { v: Math.round((min + max) / 2), esperado: Math.round((min + max) / 2) };
    }
    case 'json':
      return { v: { e2e: true }, esperado: { e2e: true } };
    default:
      return { v: 'x', esperado: 'x' };
  }
}

/**
 * En la página: manipula el control del panel (input + eventos reales) y
 * verifica que el host reaccionó (prop/attr). Devuelve {ok, actual} o null si
 * no se pudo resolver el host. Toda la lógica vive DENTRO del evaluate.
 */
async function manipularYVerificar(
  page: Page,
  panelIdx: number,
  c: ControlVivo,
  v: unknown,
  esperado: unknown,
): Promise<{ ok: boolean; actual: unknown } | null> {
  return (await page.evaluate(({ idx, control, prop, vRaw, esp }) => {
    const esc = (s: string): string => String(s).replace(/[\\"]/g, '\\$&');
    const paneles = [...document.querySelectorAll('iswc-preview-controls')];
    const panel = paneles[idx] as HTMLElement | undefined;
    if (!panel?.shadowRoot) return null;
    const fila = panel.shadowRoot.querySelector<HTMLElement>(`[data-control-prop="${esc(prop)}"]`);
    if (!fila) return { ok: false, actual: '(sin fila en el panel)' };

    // 1) manipular el control (widgets iswc-* o nativos color/range/json)
    const panelApi = panel as unknown as { setValor?: (p: string, v: unknown) => void };
    if (typeof panelApi.setValor === 'function') {
      panelApi.setValor(prop, vRaw);
    } else {
      const entrada = fila.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea');
      if (!entrada) return { ok: false, actual: '(sin input en el panel)' };
      if (control === 'boolean') {
        (entrada as HTMLInputElement).checked = Boolean(vRaw);
        entrada.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        entrada.value = control === 'json' ? JSON.stringify(vRaw) : String(vRaw ?? '');
        const evento = entrada instanceof HTMLSelectElement ? 'change' : 'input';
        entrada.dispatchEvent(new Event(evento, { bubbles: true }));
      }
    }

    // 2) resolver el host (misma lógica que system/controles)
    const target = panel.dataset.target ?? '';
    const caja = panel.closest('.demo-block');
    const raiz = (caja?.querySelector('iswc-demo') ?? caja) as ParentNode | null;
    if (!raiz) return { ok: false, actual: '(sin demo-block)' };
    const host = target
      ? raiz.querySelector<HTMLElement>(target)
      : [...raiz.querySelectorAll('*')].find((el) => el.tagName.toLowerCase().startsWith('iswc-')) ?? null;
    if (!host) return { ok: false, actual: '(host no resuelto)' };

    // 3) leer el valor actual del host (espejo de leerValor)
    const leer = (el: Element, p: string): unknown => {
      if (p.startsWith('attr:')) return el.getAttribute(p.slice(5));
      const key = p.replace(/^prop:/, '');
      const rec = el as unknown as Record<string, unknown>;
      if (key in el || key in rec) return rec[key];
      return el.getAttribute(key);
    };
    const actual = leer(host, prop);

    // 4) comparar (attr booleano por presencia; prop booleano por valor)
    const ok = ((): boolean => {
      const attrMode = prop.startsWith('attr:');
      if (typeof esp === 'boolean') {
        if (attrMode) return (actual !== null && actual !== undefined) === esp;
        return Boolean(actual) === esp;
      }
      if (typeof esp === 'number') return Number(actual) === esp;
      if (esp && typeof esp === 'object') {
        try {
          return JSON.stringify(actual) === JSON.stringify(esp);
        } catch { return false; }
      }
      return String(actual ?? '') === String(esp);
    })();
    return { ok, actual };
  }, { idx: panelIdx, control: c.control, prop: c.prop, vRaw: v, esp: esperado })) as { ok: boolean; actual: unknown } | null;
}
type Fallo = { tag: string; control: string; detalle: string; };
testE2E('controles data-driven: cada control del panel reacciona en el host', { timeout: 1200000 }, async (t) => {
  if (!DISPONIBLE) return t.skip('faltan variables E2E');
  const page = pagina();
  const tags = listarTagsConControles();
  t.diagnostic(`tags con controles JSON: ${tags.map((x) => x.tag).join(', ') || '(ninguno aún)'}`);
  if (tags.length === 0) return t.skip('ningún preview declara controles todavía');
  const fallos: Fallo[] = [];
  for (const { tag, cat, nPaneles } of tags) {
    const marcador = ctx!.consola.length;
    try {
      await abrirGaleria(page, tag, { ms: 5000 });
    } catch (e) {
      const cons = problemasDeConsola(ctx!.consola.slice(marcador)).map((p) => p.texto.slice(0, 140)).join(' | ');
      fallos.push({
        tag,
        control: '(montaje)',
        detalle: `${String(e instanceof Error ? e.message : e).slice(0, 200)}${cons ? ` · consola: ${cons}` : ''}`,
      });
      continue;
    }
    await esperarMs(1200);
    const paneles = await panelesVivos(page);
    if (paneles.length < nPaneles) {
      fallos.push({ tag, control: '(panel)', detalle: `se esperaban ${nPaneles} paneles, montados ${paneles.length}` });
    }
    const propsEjercitados = new Set<string>();
    for (const panel of paneles) {
      for (const c of panel.spec) {
        const { v, esperado } = nuevoValor(c);
        propsEjercitados.add(c.prop.replace(/^(attr:|prop:)/, ''));
        const res = await manipularYVerificar(page, panel.idx, c, v, esperado);
        if (res === null) {
          fallos.push({ tag, control: `${c.control}:${c.prop}`, detalle: 'host no resuelto' });
          continue;
        }
        if (!res.ok) {
          fallos.push({
            tag,
            control: `${c.control}:${c.prop}`,
            detalle: `esperado ${JSON.stringify(esperado)} · obtenido ${JSON.stringify(res.actual)}`,
          });
        }
        await esperarMs(80);
      }
    }
    // Objetivos documentados: si el componente tiene .md, cada prop controlada
    // debe estar documentada (verificación por testing de la documentación).
    const md = mdDelComponente(tag, cat);
    if (md) {
      const sinDoc = [...propsEjercitados].filter((prop) => !md.includes(prop.toLowerCase()));
      if (sinDoc.length) {
        t.diagnostic(`md ${tag}: sin documentar ${sinDoc.join(', ')}`);
      }
    } else {
      t.diagnostic(`sin .md para ${tag} (${cat}): se omite la verificación documental`);
    }
    const problemas = problemasDeConsola(ctx!.consola.slice(marcador));
    if (problemas.length) {
      fallos.push({ tag, control: '(consola)', detalle: problemas.map((p) => p.texto.slice(0, 140)).join(' | ') });
    }
    await evidencia(page, `04-${tag}`);
    t.diagnostic(`controles ${tag}: ${paneles.reduce((n, p) => n + p.spec.length, 0)} control(es) ejercitado(s)`);
  }
  const resumen = fallos.map((f) => `[${f.tag}] ${f.control}: ${f.detalle}`).join('\n');
  assert.deepEqual(fallos, [], `CONTROLES CON FALLOS:\n${resumen}`);
});

export default lista();
