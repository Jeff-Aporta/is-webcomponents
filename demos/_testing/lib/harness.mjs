// @contexto INDICE.md · demos/README.md
// harness.mjs — utilidades compartidas por las suites Playwright deterministas
// de los demos. Es el UNICO harness del repo: todas las demos lo importan
// desde aquí (demos/_testing/lib/harness.mjs).
//
// Qué hace:
//   - lanza Chromium (SIEMPRE Edge: `channel: 'msedge'`) apuntando al servidor de demos;
//   - espera al boot del demo (data-*-ready en <html>);
//   - exporta screenshots a .artifacts/ con timestamp;
//   - reporta el resultado con el mismo contrato (report sale con 1 si falla).
//
// Ninguna prueba depende de IA: aquí no hay LLM, ni juez, ni credenciales.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
// _testing/lib → _testing → demos → raíz del repo (3 niveles)
export const REPO_ROOT = join(here, '..', '..', '..');
export const ARTIFACTS_DIR = join(here, '..', '.artifacts');

await mkdir(ARTIFACTS_DIR, { recursive: true });

export const BASE_URL = process.env.DEMOS_BASE_URL ?? 'http://127.0.0.1:8491';

export async function newPage(opts = {}) {
  const browser = await chromium.launch({ channel: 'msedge',
    headless: process.env.DEMOS_HEADLESS !== 'false',
  });
  const page = await (await browser.newContext({
    viewport: { width: 1400, height: 900 },
    reducedMotion: opts.reducedMotion ?? 'no-preference',
  })).newPage();
  return { browser, page };
}

export async function close({ browser, page }) {
  await page?.close?.().catch(() => {});
  await browser?.close?.().catch(() => {});
}

/** Espera a que el atributo data-*-ready se setee en <html>. */
export async function waitReady(page, readyAttr, opts = {}) {
  const timeout = opts.timeout ?? 30000;
  const interval = opts.interval ?? 100;
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const ready = await page.evaluate((a) => document.documentElement.hasAttribute(a), readyAttr);
    if (ready) return true;
    await new Promise((r) => setTimeout(r, interval));
  }
  throw new Error(`[harness] waitReady(${readyAttr}) timeout after ${timeout}ms`);
}

/** Captura screenshot con timestamp. */
export async function screenshot(page, name) {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const path = join(ARTIFACTS_DIR, `${name}-${ts}.png`);
  await page.screenshot({ path, fullPage: true });
  return path;
}

/** Reporta el resultado del test de manera uniforme. */
export function report(name, ok, detail = {}) {
  const report = { name, ok, ...detail };
  console.log(JSON.stringify(report, null, 2));
  if (!ok) process.exit(1);
  return report;
}

/**
 * Comprobación visual DETERMINISTA (sustituye al rubric con IA): el SVG
 * principal (el de mayor area) de la demo (en light DOM o en un shadow root) tiene caja visible, la
 * página no desborda en horizontal y cada texto con contenido tiene una caja
 * de tamaño legible. Devuelve la lista de fallos (vacía = todo bien).
 */
export async function checkVisualDeterminista(page) {
  return await page.evaluate(() => {
    const fails = [];
    // Todos los SVG (light DOM y shadow roots); el diagrama es el de mayor area (no los iconos).
    const todos = [];
    const recoger = (raiz) => {
      todos.push(...raiz.querySelectorAll('svg'));
      for (const el of raiz.querySelectorAll('*')) if (el.shadowRoot) recoger(el.shadowRoot);
    };
    recoger(document);
    const area = (e) => { const b = e.getBoundingClientRect(); return b.width * b.height; };
    const svg = todos.sort((x, y) => area(y) - area(x))[0] ?? null;
    if (!svg) return ['sin_svg'];
    const r = svg.getBoundingClientRect();
    if (r.width < 50 || r.height < 50) fails.push('svg_sin_caja_visible');
    if (document.documentElement.scrollWidth > window.innerWidth + 1) fails.push('desborda_en_horizontal');
    const textos = [...svg.querySelectorAll('text')].filter((t) => (t.textContent ?? '').trim().length > 0);
    if (!textos.length) fails.push('sin_textos');
    const ilegibles = textos.filter((t) => { const b = t.getBoundingClientRect(); return b.width < 2 || b.height < 6; });
    if (ilegibles.length) fails.push('textos_ilegibles:' + ilegibles.length);
    return fails;
  });
}
