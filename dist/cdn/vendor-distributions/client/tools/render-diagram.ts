// @vendor 2026-10-13T19:16:35.461Z Jeff-Aporta/is-webcomponents@main src/vendor-distributions/client/tools/render-diagram.ts
// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/src/cdn/loader.md
/**
 * Render headless de diagramas iswc-* → SVG (y opcional PNG).
 *
 * Deno/Node inyectan Playwright — no se bundlea aquí:
 *
 *   import { createRequire } from 'node:module';
 *   import { renderDiagram, writeDiagramOutputs } from './render-diagram.ts';
 *   const { chromium } = createRequire(import.meta.url)('playwright');
 *   const r = await renderDiagram(
 *     { scriptUrl: 'dist/cdn/diagrams/component-diagram.min.mjs', payload, attrs: { theme: 'paradigm-cd' } },
 *     { chromium, serveRoot: kitRoot, timeoutMs: 900_000 },
 *   );
 *   await writeDiagramOutputs(r, 'out/diagram.svg');
 *
 * Modos: sintético (tag+scriptUrl+payload) o pageUrl (HTML ya armado).
 *
 * Perfil: client. Vendor: `dist/cdn/vendor-distributions/client/tools/render-diagram.ts` → carpeta `ISU/` del consumidor (`tools/vendor.ts`, pin por fecha ISO). Imports relativos que deben viajar con él: `../../shared/lib/ref-obj.ts` y `./obj.ts` (vendor.ts reescribe la ruta al aplanar), `./hosts.js`, `../../shared/schemas.ts` (secciones `render-diagram`, `static-server`, `obj`), `./sanitize-svg.js`, `./static-server.js`.
 * Skill: agents/skills/iswc-diagramas-enriquecidos/SKILL.md
 * Doc: https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/src/cdn/loader.md
 */
import { mkdir, writeFile, rm, rename, readFile } from 'node:fs/promises';
import { RefObj } from '../../shared/lib/ref-obj.ts';
import process from 'node:process';
import { join, dirname, isAbsolute, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { startStaticServer } from './static-server.js';
import { DIAGRAM_HOSTS, probeSvgExpression } from './hosts.js';
import { sanitizeSvgRoot, staticSvgWrapper } from './sanitize-svg.js';
import type {
  HostAttrs,
  RenderBrowser,
  RenderDiagramOptions,
  RenderDiagramResult,
  RenderPage,
  SyntheticDiagramJob,
  PageDiagramJob,
  StaticServer,
} from '../../shared/schemas.ts';

const READY_FLAG = '__ISWC_RENDER_READY__';
const ERR_FLAG = '__ISWC_RENDER_ERR__';
const TMP_DIR_NAME = '.iswc-render-tmp';

function isPageJob(job: SyntheticDiagramJob | PageDiagramJob): job is PageDiagramJob {
  return 'pageUrl' in job && typeof (job as PageDiagramJob).pageUrl === 'string';
}

function attrsToHtml(attrs: HostAttrs = {}): string {
  return Object.entries(attrs)
    .map(([k, v]) => `${k}=${JSON.stringify(String(v))}`)
    .join(' ');
}

/** `<script type="importmap">` del host (vacío si no hay mapa): los componentes de plugin importan el kit por alias. */
function mapaDeImportacion(imports?: Record<string, string>): string {
  return imports && Object.keys(imports).length ? `<script type="importmap">${JSON.stringify({ imports }).replace(/</g, '\u003c')}</script>
` : '';
}

/** HTML mínimo: importa el .min.js, setea payload, marca ready. */
export function buildHostHtml(opts: {
  scriptUrl: string;
  tag?: string;
  payload?: unknown;
  attrs?: HostAttrs;
  css?: string;
  importMap?: Record<string, string>;
}): string {
  const tag = opts.tag || 'iswc-component-diagram';
  const attrStr = attrsToHtml(opts.attrs);
  const css = opts.css ||
    `html,body{margin:0;padding:8px;background:#fff}${tag}{display:block;width:100%;min-height:400px}`;
  const payloadLit = JSON.stringify(opts.payload ?? null);
  return `<!doctype html>
<html lang="es" class="theme-light" data-theme="light">
<head><meta charset="utf-8"/>
${mapaDeImportacion(opts.importMap)}<style>${css}</style>
</head>
<body>
<${tag} id="d" ${attrStr}></${tag}>
<script type="module">
  try {
    await import(${JSON.stringify(opts.scriptUrl)});
    await customElements.whenDefined(${JSON.stringify(tag)});
    const el = document.getElementById('d');
    el.payload = ${payloadLit};
    if (typeof el.updateComplete === 'function') await el.updateComplete();
    window.${ERR_FLAG} = null;
  } catch (e) {
    window.${ERR_FLAG} = String(e && e.stack || e);
  }
  window.${READY_FLAG} = true;
</script>
</body></html>`;
}

async function extractSvg(page: RenderPage): Promise<{
  svgOuter: string;
  hrefs: string[];
  w: number;
  h: number;
}> {
  const probe = probeSvgExpression();
  const extraido = await page.evaluate(`(() => {
    const svg = ${probe};
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    const hrefs = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .map((l) => l.href).filter(Boolean);
    return {
      svgOuter: svg.outerHTML,
      hrefs,
      w: Math.round(r.width),
      h: Math.round(r.height),
    };
  })()`) as { svgOuter: string; hrefs: string[]; w: number; h: number } | null;
  if (!extraido?.svgOuter) throw new Error('sin <svg> de diagrama en el shadow DOM');
  return extraido;
}

/**
 * Espera el diagrama listo. Con el HTML sintético (`buildHostHtml`) manda solo la bandera, que se pone
 * tras `updateComplete()`: el sondeo del `<svg>` daba por listo el lienzo vacío que el host monta antes de
 * pintar (con el equipo cargado salía un SVG sin viewBox). Una página ajena no trae bandera: se sondea.
 */
async function waitReady(page: RenderPage, timeoutMs: number, sintetico: boolean): Promise<void> {
  const probe = probeSvgExpression();
  await page.waitForFunction(
    sintetico ? `() => window.${READY_FLAG} === true` : `() => window.${READY_FLAG} === true || !!(${probe})`,
    null,
    { timeout: timeoutMs },
  );
  const err = await page.evaluate(`window.${ERR_FLAG} || null`) as string | null;
  if (err) throw new Error(`render fail: ${err}`);
}

async function writeServedHtml(
  serveRoot: string,
  html: string,
  stem: string,
): Promise<{ abs: string; rel: string }> {
  const dir = join(serveRoot, TMP_DIR_NAME);
  await mkdir(dir, { recursive: true });
  const abs = join(dir, `${stem}-${Date.now()}.html`);
  await writeFile(abs, html, 'utf8');
  const rel = relative(serveRoot, abs).replace(/\\/g, '/');
  return { abs, rel };
}

function absolutizeScript(scriptUrl: string, base: string): string {
  if (/^https?:\/\//i.test(scriptUrl) || scriptUrl.startsWith('file:')) return scriptUrl;
  return base + scriptUrl.replace(/^\/+/, '');
}

/** Pixeles maximos del PNG (ancho x alto ya multiplicados por deviceScaleFactor). */
export const PNG_MAX_PX = 36_000_000;

/**
 * Tamano CSS del wrapper del PNG: el SVG es vectorial, asi que si el raster (CSS x `scale`) superaria
 * `maxPx` se encoge en proporcion (mismo factor `k` en ambos ejes) hasta caber; uno pequeno no se toca
 * (`k` = 1). Un eje desconocido (null) deja `k` = 1 y se devuelve tal cual.
 */
export function pngCanvasSize(
  width: number | null,
  height: number | null,
  scale = 2,
  maxPx = PNG_MAX_PX,
): { k: number; width: number | null; height: number | null } {
  const k = width && height ? Math.min(1, Math.sqrt(maxPx / (width * height * scale * scale))) : 1;
  return {
    k,
    width: width ? Math.floor(width * k) : width,
    height: height ? Math.floor(height * k) : height,
  };
}

/**
 * Deja el SVG del wrapper estático antes de la captura: los pulsos del flujo son SMIL (`<animate
 * begin="1.5s">`, ver `pulsoRadar`/`animarRiel`) y `animation: none` no los detiene. Con una espera fija
 * la captura caía antes o después de su arranque según la carga del equipo (A8: el PNG del diagrama vivo
 * salía con radares y puntos). Se quitan las animaciones SMIL (rige el valor base) y las capas que solo
 * existen para animarse (radares y puntos, transparentes en reposo): el PNG del diagrama vivo es el del
 * quieto. Solo el wrapper del PNG; el SVG exportado las conserva. Luego espera las webfonts y dos cuadros.
 */
const CONGELAR_SVG = `(async () => {
  for (const a of document.querySelectorAll('animate, animateMotion, animateTransform, set')) a.remove();
  for (const e of document.querySelectorAll('.iswc-flow__radar, .iswc-flow__dots')) e.remove();
  document.body.getBoundingClientRect();
  await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
})()`;

async function capturePng(
  ctx: { newPage: () => Promise<RenderPage> },
  sano: { svg: string; width: number | null; height: number | null },
  hrefs: string[],
  id: string,
): Promise<Uint8Array> {
  // Chromium no pinta capturas muy grandes: por encima de ~40 Mpx los tiles fuera del primero salen
  // vacios o del color del fondo (el PNG de clases del ISS, 9262x9566 a escala 2, salia corrupto). El
  // SVG es vectorial: se reduce su tamano CSS para que el raster (CSS x deviceScaleFactor 2) quepa.
  const lienzo = pngCanvasSize(sano.width, sano.height, 2);
  const wrap = staticSvgWrapper(sano.svg, { width: lienzo.width, height: lienzo.height, cssHrefs: hrefs });
  const wrapPath = join(tmpdir(), `iswc-png-${id}-${Date.now()}.html`);
  await writeFile(wrapPath, wrap, 'utf8');
  try {
    const page2 = await ctx.newPage();
    if (page2.emulateMedia) await page2.emulateMedia({ colorScheme: 'light' });
    await page2.goto(pathToFileURL(wrapPath).href, { waitUntil: 'load', timeout: 60_000 });
    await page2.evaluate(CONGELAR_SVG);
    const handle = await page2.$('svg');
    if (!handle) throw new Error('sin <svg> en wrapper PNG');
    const buf = await handle.screenshot({ type: 'png', scale: 'device', timeout: 60_000 });
    await page2.close();
    return buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  } finally {
    await rm(wrapPath, { force: true }).catch(() => {});
  }
}

/** Edge headless del sistema (canal `msedge`): nunca el Chrome del usuario ni el Chromium descargado. */
async function lanzarNavegador(chromium: RenderDiagramOptions['chromium']): Promise<RenderBrowser> {
  return chromium.launch({ headless: true, channel: 'msedge' });
}

/**
 * Plazo (ms) para esperar el cierre del navegador. El resultado ya está listo cuando se cierra: con el
 * equipo cargado Edge tarda 23-80 s en salir (Playwright espera 30 s el cierre amable, mata y aún espera la
 * salida; medido 6-nov-2026 en TEMU-JEFF: 0,7-8 s sin carga), así que pasado el plazo se sigue sin
 * esperarlo. Edge sale solo al cerrarse su canal (medido: sin procesos a los 60 s aunque el llamador salga).
 * Un cierre lento casi nunca termina en pocos segundos más: el plazo es corto.
 */
const CIERRE_MS = 2000;

/** Tope (ms) de la espera de las hojas de webfonts del tema antes de extraer el SVG. */
const HOJAS_MS = 30_000;

async function cerrarNavegador(browser: RenderBrowser): Promise<void> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const plazo = new Promise<void>((r) => { reloj = setTimeout(r, CIERRE_MS); });
  await Promise.race([browser.close().catch(() => {}), plazo]);
  clearTimeout(reloj);
}

async function runOnePage(
  browser: RenderBrowser,
  pageUrl: string,
  opts: RenderDiagramOptions,
  id: string,
  sintetico: boolean,
): Promise<RenderDiagramResult> {
  const timeoutMs = opts.timeoutMs ?? 90_000;
  const settleMs = opts.settleMs ?? 400;
  const viewport = opts.viewport ?? { width: 1920, height: 1200 };

  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: opts.png ? 2 : 1,
    colorScheme: 'light',
  });
  try {
    const page = await ctx.newPage();
    if (page.emulateMedia) await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(pageUrl, {
      waitUntil: 'networkidle',
      timeout: Math.max(timeoutMs, 60_000),
    });
    await waitReady(page, timeoutMs, sintetico);
    // El diagrama registra la webfont de su tema al pintar y repite el layout
    // cuando termina de cargar (las cajas se miden con la fuente real). Sin
    // esperar eso, el SVG salía medido con la fuente de respaldo y, al
    // rasterizarlo ya con Poppins, los textos desbordaban sus cajas.
    await page.evaluate(`(async () => {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      // 1) Las hojas de las webfonts (<link data-iswc-font>) terminan de cargar. Tope ${HOJAS_MS} ms: con el
      //    equipo cargado la hoja remota tardó más que los 5 s de antes y el diagrama quedaba con la fuente
      //    de respaldo (sin hoja, la cara ni se pide y fonts.ready no espera nada).
      for (const fin = Date.now() + ${HOJAS_MS}; Date.now() < fin;) {
        const links = [...document.querySelectorAll('link[data-iswc-font]')];
        if (links.every((l) => l.sheet)) break;
        await espera(100);
      }
      // 2) Las caras que usa el diagrama cargan (fonts.ready cubre las pedidas).
      await espera(50);
      await document.fonts.ready;
      // 3) El diagrama repite el layout al detectar el cambio de ancho.
      await espera(400);
      await document.fonts.ready;
      // 4) Si la fuente (o su hoja) llegó tras el primer pintado, el host ya encoló el re-layout
      //    (flowchart #watchFont): se espera sin encolar otro. Con el equipo cargado salía el SVG medido con
      //    la fuente de respaldo (636 px en vez de 668).
      for (const h of document.querySelectorAll(${JSON.stringify(DIAGRAM_HOSTS.join(', '))})) {
        if (typeof h.renderEnCurso === 'function') await h.renderEnCurso();
      }
    })()`);
    if (settleMs > 0) await page.waitForTimeout(settleMs);
    // El `<svg>` con medidas es lo que se extrae: se espera esa condición (con el equipo cargado, 1 de 9
    // renders llegó aquí antes de que el lienzo tuviera tamaño y falló con «sin <svg> de diagrama»).
    // Si no llega, `extractSvg` da el error de siempre.
    await page.waitForFunction(`() => !!(${probeSvgExpression()})`, null, { timeout: timeoutMs }).catch(() => undefined);

    const extraido = await extractSvg(page);
    const sano = sanitizeSvgRoot(extraido.svgOuter);
    let svg = sano.svg;
    if (opts.transformSvg) svg = opts.transformSvg(svg);
    // Guardia: el SVG exportado tiene que ser XML bien formado (un .svg roto se ve como imagen rota
    // en cualquier visor). Se parsea como image/svg+xml en el mismo navegador.
    const errorXml = await page.evaluate(`(() => {
      const d = new DOMParser().parseFromString(${JSON.stringify(sinInyeccion(svg))}, 'image/svg+xml');
      const e = d.querySelector('parsererror');
      return e ? (e.textContent || 'parsererror').slice(0, 300) : '';
    })()`) as string;
    if (errorXml) throw new Error(`SVG mal formado (${id}): ${errorXml}`);

    let png: Uint8Array | undefined;
    if (opts.png) {
      png = await capturePng(ctx, sano, extraido.hrefs, id);
    }

    return { svg, width: sano.width, height: sano.height, png };
  } finally {
    await ctx.close();
  }
}

/**
 * Renderiza un diagrama. Abre browser, sirve CDN local si hace falta, extrae SVG.
 * Cierra browser/server en finally.
 */
export async function renderDiagram(
  job: SyntheticDiagramJob | PageDiagramJob,
  opts: RenderDiagramOptions,
): Promise<RenderDiagramResult> {
  let server: StaticServer | null = null;
  let browser: RenderBrowser | null = null;
  let servedHtml: string | null = null;

  try {
    let pageUrl: string;

    if (isPageJob(job)) {
      pageUrl = job.pageUrl;
      if (opts.serveRoot && pageUrl.startsWith('/')) {
        server = await startStaticServer(opts.serveRoot, opts.remoteBase);
        pageUrl = server.base.replace(/\/$/, '') + pageUrl;
      }
    } else {
      if (!opts.serveRoot) {
        throw new Error('renderDiagram sintético requiere serveRoot (raíz del kit / vendor CDN)');
      }
      server = await startStaticServer(opts.serveRoot, opts.remoteBase);
      const scriptUrl = absolutizeScript(job.scriptUrl, server.base);
      const html = buildHostHtml({
        scriptUrl,
        tag: job.tag,
        payload: await payloadResuelto(job),
        attrs: job.attrs,
        css: job.css,
        importMap: job.importMap,
      });
      const written = await writeServedHtml(opts.serveRoot, html, 'diagram');
      servedHtml = written.abs;
      pageUrl = server.base + written.rel;
    }

    browser = await lanzarNavegador(opts.chromium);
    // El `await` va dentro del `try`: el `finally` cierra el navegador DESPUÉS del render.
    const resultado = await runOnePage(browser, pageUrl, opts, 'one', !isPageJob(job));
    return resultado;
  } finally {
    if (browser) await cerrarNavegador(browser);
    if (server) server.close();
    if (servedHtml) await rm(servedHtml, { force: true }).catch(() => {});
  }
}

/** Varios jobs en un solo browser (labs batch). */
export async function renderDiagramBatch(
  jobs: Array<{ id: string; job: SyntheticDiagramJob | PageDiagramJob }>,
  opts: RenderDiagramOptions,
): Promise<Array<{ id: string; result?: RenderDiagramResult; error?: string }>> {
  let server: StaticServer | null = null;
  let browser: RenderBrowser | null = null;
  const written: string[] = [];
  const results: Array<{ id: string; result?: RenderDiagramResult; error?: string }> = [];

  try {
    let base = '';
    if (opts.serveRoot) {
      server = await startStaticServer(opts.serveRoot, opts.remoteBase);
      base = server.base;
    }

    browser = await lanzarNavegador(opts.chromium);

    for (const { id, job } of jobs) {
      try {
        let pageUrl: string;
        if (isPageJob(job)) {
          pageUrl = job.pageUrl;
        } else {
          if (!opts.serveRoot || !base) {
            throw new Error(`job ${id}: sintético requiere serveRoot`);
          }
          const scriptUrl = absolutizeScript(job.scriptUrl, base);
          const html = buildHostHtml({
            scriptUrl,
            tag: job.tag,
            payload: await payloadResuelto(job),
            attrs: job.attrs,
            css: job.css,
        importMap: job.importMap,
          });
          const w = await writeServedHtml(opts.serveRoot, html, id);
          written.push(w.abs);
          pageUrl = base + w.rel;
        }
        const result = await runOnePage(browser, pageUrl, opts, id, !isPageJob(job));
        results.push({ id, result });
      } catch (e) {
        results.push({ id, error: String((e as Error).message || e) });
      }
    }
  } finally {
    if (browser) await cerrarNavegador(browser);
    if (server) server.close();
    for (const f of written) await rm(f, { force: true }).catch(() => {});
  }

  return results;
}

/** Escribe SVG (y opcional PNG) a disco. */
export async function writeDiagramOutputs(
  result: RenderDiagramResult,
  outSvg: string,
  outPng?: string,
): Promise<void> {
  // Escritura atómica (tmp + rename): un visor abierto (live server) nunca
  // lee un SVG a medio escribir — eso se veía como "XML roto" y aristas sueltas.
  const atomic = async (file: string, data: string | Uint8Array): Promise<void> => {
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.tmp-${process.pid}`;
    await writeFile(tmp, data);
    await rename(tmp, file);
  };
  await atomic(outSvg, sinInyeccion(result.svg));
  if (outPng && result.png) await atomic(outPng, result.png);
}

/**
 * Cierra cada `</svg>` como `</svg >` (XML equivalente). Live Server (live-server) inyecta su script
 * de recarga antes del primer `</svg>` que encuentra, también en un .svg servido como imagen: ese
 * script rompe el XML («Comment not terminated») y la imagen sale rota. Con el espacio el patrón no
 * coincide y el archivo llega intacto.
 */
export function sinInyeccion(svg: string): string {
  return svg.replace(/<\/svg>/g, '</svg >');
}

/**
 * Payload con sus referencias `{ path, query, actions }` resueltas contra `payloadBase` (archivo
 * local o URL). Sin `payloadBase`, el payload va tal cual.
 */
export async function payloadResuelto(job: SyntheticDiagramJob): Promise<unknown> {
  if (!job.payloadBase) return job.payload;
  return RefObj.resolver(job.payload, {
    base: job.payloadBase,
    cargar: async (url) => JSON.parse(/^https?:/i.test(url) ? await (await fetch(url)).text() : await readFile(url.startsWith('file:') ? new URL(url) : url, 'utf8')),
  });
}

/** Resuelve ruta de script relativa a un CDN root (local o URL). */
export function resolveCdnScript(cdnRoot: string, categoryTagPath: string): string {
  const root = cdnRoot.replace(/\/+$/, '');
  const rel = categoryTagPath.replace(/^\/+/, '');
  if (/^https?:\/\//i.test(root)) return `${root}/${rel}`;
  if (isAbsolute(root)) return join(root, rel).replace(/\\/g, '/');
  return rel;
}
