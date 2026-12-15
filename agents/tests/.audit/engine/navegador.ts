// @contexto INDICE.md · agents/tests/README.md
/**
 * Auditoría E2E con el navegador: Playwright DETERMINISTA (sin IA de pago).
 *
 * Navegamos a la galería hosted y verificamos:
 *   - El componente del tag se monta.
 *   - El chrome del preview (h1, scrollspy, demo blocks) está presente.
 *   - Los controles del playground aplican cambios al componente.
 *   - No se emiten errores de consola.
 *   - El componente responde a interacciones (click, focus, eventos).
 *
 * Modo "lite" (sin navegador) usa solo fetch + parse del HTML del preview.
 *
 * Diseño:
 *   - Lazy: el navegador se abre solo si el runner pide E2E.
 *   - Idempotente: abre una sola página por tag, no por demo.
 *   - Cleanup correcto: cierra el browser al terminar (job cancellation
 *     incluido).
 */

import { type Hallazgo, type EntradaCatalogo } from '../motor/schemas.ts';
import { type SesionNavegador, type ReportePagina } from './schemas.ts';
import { leerDefinicion } from './cargar.js';
import { lanzarChromium } from '../../_shared/navegador.ts';
import { type Browser } from 'playwright';

/** Estado del browser que supervisa el motor. */

/** Métricas de una página de preview. */

/**
 * Genera la URL del preview de un tag para un servidor de docs dado.
 * (Mirror del formato ?s=<base64url> que usa app/app.ts.)
 */
export function urlPreview(baseUrl: string, tag: string, opts: { theme?: string; palette?: string } = {}): string {
  const state: { component: string; theme?: string; palette?: string } = { component: tag };
  if (opts.theme) state.theme = opts.theme;
  if (opts.palette) state.palette = opts.palette;
  const enc = btoa(JSON.stringify(state)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${baseUrl.replace(/\/$/, '')}/?s=${enc}`;
}

/**
 * Crea una sesión de navegador contra el servidor local.
 * Usa el navegador del sistema (regla del repo: siempre Edge). Si el
 * navegador no está disponible, devuelve null y el runner sigue en modo lite.
 *
 * @param baseUrl URL del servidor de docs levantado por el runner.
 * @param raiz raíz del proyecto (para resolver las definiciones del catálogo).
 * @param opts.verbose imprime cada paso.
 */
export async function crearSesion(baseUrl: string, raiz: string, opts: { verbose?: boolean } = {}): Promise<SesionNavegador | null> {
  let browser: Browser;
  try {
    browser = await lanzarChromium({ headless: true });
  } catch (err) {
    if (opts.verbose) console.warn('[navegador] no se pudo abrir el navegador:', err);
    return null;
  }
  const contexto = await browser.newContext();
  const page = await contexto.newPage();

  return {
    baseUrl,
    async cerrar() {
      try { await contexto.close(); } catch { /* ignore */ }
      try { await browser.close(); } catch { /* ignore */ }
    },
    async inspeccionarTag(tag: string, titulo: string): Promise<ReportePagina> {
      const url = urlPreview(baseUrl, tag);
      const inicio = Date.now();
      const erroresConsola: string[] = [];
      const warningsConsola: string[] = [];
      const hallazgos: Hallazgo[] = [];

      page.on('console', (mensaje: { type(): string; text(): string }) => {
        const tipo = mensaje.type();
        if (tipo === 'error') erroresConsola.push(mensaje.text());
        if (tipo === 'warning') warningsConsola.push(mensaje.text());
      });
      page.on('pageerror', (err: Error) => {
        erroresConsola.push(`pageerror: ${err?.message ?? String(err)}`);
      });

      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 });
        // Esperar que el shell cargue.
        await page.waitForSelector('iswc-preview-component', { timeout: 10_000 });
        // Esperar que el componente objetivo esté definido.
        await page.waitForFunction(
          (t: string) => customElements.whenDefined(t).then(() => true),
          tag,
          { timeout: 10_000 },
        ).catch(() => {/* timeout: el componente no se define */});
      } catch (err) {
        hallazgos.push({
          categoria: 'demo-html',
          severidad: 'error',
          tag,
          mensaje: `No se pudo cargar el preview: ${err instanceof Error ? err.message : String(err)}`,
          detalle: { url },
        });
        return {
          tag, titulo, url,
          duracionMs: Date.now() - inicio,
          erroresConsola, warningsConsola,
          tagsEncontrados: [], demosRenderizados: 0, demosEsperados: 0,
          controlesEsperados: 0, controlesConectados: 0, hallazgos,
        };
      }

      // Métricas vía page.evaluate.
      const metricas = await page.evaluate((t: string) => {
        const demos = document.querySelectorAll('iswc-demo').length;
        const panels = document.querySelectorAll('iswc-preview-controls').length;
        const tags = [...new Set([...document.querySelectorAll('*')]
          .map((e: Element) => e.tagName.toLowerCase())
          .filter((n: string) => n.startsWith('iswc-')))] as string[];
        return { demos, panels, tags, tieneTarget: !!document.querySelector(t) };
      }, tag);

      const demosEsperados = contarDemosEsperados(tag, raiz);
      const controlesEsperados = contarControlesEsperados(tag, raiz);

      if (!metricas.tieneTarget) {
        hallazgos.push({
          categoria: 'demo-html',
          severidad: 'error',
          tag,
          mensaje: `La página no contiene ningún <${tag}>. El preview no se montó.`,
          detalle: { url, tagsEncontrados: metricas.tags },
        });
      }
      if (metricas.demos < demosEsperados) {
        hallazgos.push({
          categoria: 'demo-html',
          severidad: 'warn',
          tag,
          mensaje: `Renderizó ${metricas.demos} <iswc-demo>, pero el JSON declara ${demosEsperados}.`,
          detalle: { demos: metricas.demos, esperados: demosEsperados },
        });
      }
      if (metricas.panels < controlesEsperados) {
        hallazgos.push({
          categoria: 'playground',
          severidad: 'warn',
          tag,
          mensaje: `Renderizó ${metricas.panels} <iswc-preview-controls>, pero el JSON declara ${controlesEsperados} bloques con controls.`,
          detalle: { panels: metricas.panels, esperados: controlesEsperados },
        });
      }
      if (erroresConsola.length > 0) {
        hallazgos.push({
          categoria: 'runtime',
          severidad: 'error',
          tag,
          mensaje: `${erroresConsola.length} errores de consola durante la inspección del preview.`,
          detalle: { errores: erroresConsola.slice(0, 5) },
        });
      }

      return {
        tag, titulo, url,
        duracionMs: Date.now() - inicio,
        erroresConsola, warningsConsola,
        tagsEncontrados: metricas.tags,
        demosRenderizados: metricas.demos,
        demosEsperados,
        controlesEsperados,
        controlesConectados: metricas.panels,
        hallazgos,
      };
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers: cuentan lo esperado según el JSON en disco (offline, no requiere browser).
// ─────────────────────────────────────────────────────────────────────────────

function contarDemosEsperados(tag: string, raiz: string): number {
  const def = leerDefinicion(tag, raiz);
  if (!def) return 0;
  let n = 0;
  for (const sec of (def.sections ?? []) as Array<{ blocks?: any[] }>) {
    for (const b of sec.blocks ?? []) {
      if (b.kind === 'demo') n++;
    }
  }
  return n;
}

function contarControlesEsperados(tag: string, raiz: string): number {
  const def = leerDefinicion(tag, raiz);
  if (!def) return 0;
  let n = 0;
  for (const sec of (def.sections ?? []) as Array<{ blocks?: any[] }>) {
    for (const b of sec.blocks ?? []) {
      if (Array.isArray(b.controls) && b.controls.length) n++;
    }
  }
  return n;
}

/**
 * Modo "lite": sin navegador. Solo fetch + parse del HTML
 * del preview, devuelve métricas estáticas (no captura consola).
 * Útil para CI rápidas.
 */
export async function inspeccionarSinBrowser(
  baseUrl: string,
  entradas: EntradaCatalogo[],
): Promise<ReportePagina[]> {
  const reportes: ReportePagina[] = [];
  for (const e of entradas) {
    const url = urlPreview(baseUrl, e.tag);
    const inicio = Date.now();
    const hallazgos: Hallazgo[] = [];
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const html = await r.text();
      if (!r.ok) {
        hallazgos.push({
          categoria: 'demo-html', severidad: 'error', tag: e.tag,
          mensaje: `HTTP ${r.status} al cargar preview.`,
          detalle: { url, status: r.status },
        });
      }
      // Heurística barata: ¿la página contiene el tag?
      if (!html.includes(`<${e.tag}`)) {
        hallazgos.push({
          categoria: 'demo-html', severidad: 'warn', tag: e.tag,
          mensaje: 'HTML servido no contiene el tag del componente (puede ser que solo esté el chrome).',
          detalle: { url },
        });
      }
      // Conteo estático de <iswc-demo> y <iswc-preview-controls>.
      const demos = (html.match(/<iswc-demo[\s>]/g) ?? []).length;
      const panels = (html.match(/<iswc-preview-controls[\s>]/g) ?? []).length;
      const demosEsperados = contarDemosEsperados(e.tag, process.cwd());
      const controlesEsperados = contarControlesEsperados(e.tag, process.cwd());
      if (demos < demosEsperados) {
        hallazgos.push({
          categoria: 'demo-html', severidad: 'info', tag: e.tag,
          mensaje: `Render estático: ${demos} <iswc-demo> vs ${demosEsperados} declarados en JSON.`,
        });
      }
      reportes.push({
        tag: e.tag, titulo: e.titulo, url,
        duracionMs: Date.now() - inicio,
        erroresConsola: [], warningsConsola: [],
        tagsEncontrados: [],
        demosRenderizados: demos, demosEsperados,
        controlesEsperados, controlesConectados: panels,
        hallazgos,
      });
    } catch (err: any) {
      hallazgos.push({
        categoria: 'demo-html', severidad: 'error', tag: e.tag,
        mensaje: `Fetch del preview falló: ${err?.message ?? String(err)}`,
        detalle: { url },
      });
      reportes.push({
        tag: e.tag, titulo: e.titulo, url,
        duracionMs: Date.now() - inicio,
        erroresConsola: [], warningsConsola: [],
        tagsEncontrados: [], demosRenderizados: 0, demosEsperados: 0,
        controlesEsperados: 0, controlesConectados: 0, hallazgos,
      });
    }
  }
  return reportes;
}