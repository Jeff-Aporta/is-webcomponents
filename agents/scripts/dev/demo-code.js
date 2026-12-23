// @contexto INDICE.md · agents/scripts/README.md
/**
 * demo-code.js — botón "Ver código del ejemplo" en cada `.demo`.
 *
 * El snippet es un **fragmento mínimo pegable**, no un documento completo:
 * primero los `<link>` / `<script type="module">` del CDN, después el markup
 * del ejemplo. Se pega dentro de cualquier `<body>` o contenedor y funciona.
 * (Antes emitía un HTML entero con head, body y un bloque de alternativas
 * comentado: demasiado ruido para copiar y pegar.)
 *
 * El panel va dentro de un <iswc-dropdown>, así queda anclado al trigger y se
 * reposiciona al hacer scroll; copiar usa <iswc-copy-button>.
 *
 * Override opcional: data-code="..." | data-no-code
 *
 * No entra al snippet: botones «Ver código» / «Ver fuentes», `.demo-label`,
 * `.demo-caption`, `.demo__heading` ni modales — solo markup replicable.
 *
 * Por contrato Phase E, el snippet NO incluye bloques `<style>` con utility
 * classes (`.matrix`, `.demo-row`, …) ni estilos del preview: el ejemplo debe
 * usar los estilos por default de los componentes iswc-*.
 *
 * Es un módulo ES: importa lo que necesita (manifest, cdn-ref, el pintor y los
 * componentes del chrome) en vez de leerlo de `window.__*`.
 */
import '../../../src/components/media/icon.js';
import './highlight-pre.js';
import { paint } from '../../../src/core/format/code.js';
import { resolveRef, jsdelivrBase } from '../../../src/core/app/cdn-ref.js';
import manifest from '../../../src/manifest.js';

/**
 * El chrome del panel (`iswc-dropdown`, `iswc-copy-button`, `iswc-code`) vive en la LIB `iswc-ui-kit` (protocolo 17):
 * el núcleo NUNCA importa un plugin, así que se lo PIDE al loader (que sabe de qué repo y SHA sale cada tag).
 */
const requestChrome = async () => {
  const loader = globalThis.iswcLoader;
  if (typeof loader?.load !== 'function') return;
  for (const tag of ['iswc-dropdown', 'iswc-copy-button', 'iswc-code']) {
    try {
      await loader.load(tag);
    } catch {
      // Sin red (o sin plugin publicado): el panel se queda sin pintar.
    }
  }
};
await requestChrome();

{
  /** CDN base — el snippet debe usar URLs públicas para que sea portable. */
  /** Base de arranque. El snippet se emite con el commit resuelto (ver
   *  `cdnBase()`): `@main` cambiaría bajo los pies de quien lo pegó. */
  const CDN_BASE = jsdelivrBase('main');

  /** Base congelada al último commit. */
  const cdnBase = async () => {
    try {
      const ref = await resolveRef();
      if (ref) return jsdelivrBase(ref);
    } catch { /* sin red: se queda en main */ }
    return CDN_BASE;
  };

  /** Componentes que sí exponen CSS propio (los demás sólo JS). */
  const COMPONENTS_WITH_CSS = new Set([
    'avatar', 'badge', 'block-diagram', 'button', 'button-group', 'bar-chart',
    'bubble-chart', 'card', 'chart', 'check-icon-button', 'checkbox',
    'class-diagram', 'color-picker', 'combobox', 'component-diagram', 'copy-button', 'data-grid',
    'date-field', 'date-input', 'date-picker', 'date-range-input',
    'date-range-picker', 'date-time-field', 'date-time-input',
    'diagram-lightbox', 'divider', 'doughnut-chart', 'dropdown',
    'dropdown-item', 'er-diagram', 'file-input', 'flowchart',
    'funnel-chart', 'gantt', 'input', 'lightbox', 'line-chart', 'main',
    'marks-cartesian', 'marks-funnel', 'marks-radial', 'marks-waterfall',
    'mindmap', 'month-calendar', 'mutation-observer', 'pie-chart',
    'polar-area-chart', 'popover', 'popup', 'progress-bar', 'progress-ring',
    'radio', 'radio-group', 'radar-chart', 'rating', 'relative-time',
    'resize-observer', 'scatter-chart', 'select', 'sequence-diagram',
    'skeleton', 'slider', 'sparkline', 'split-panel', 'state-diagram',
    'switch', 'tag', 'textarea', 'theme-toggle', 'timeline',
    'time-clock', 'time-field', 'time-input', 'toast', 'toast-item',
    'tooltip', 'treemap', 'video', 'video-playlist', 'waterfall-chart',
    'year-calendar', 'code',
  ]);

  /** UI de la galería que NO va al snippet pegable (botones, rótulos, modales). */
  const SNIPPET_CHROME_SEL = [
    '.demo-code-dd',
    '.demo-code-btn',
    '.demo-code-pop',
    '.demo-sources-btn',
    '.demo__heading',
    '.demo-label',
    '.demo-caption',
    'dialog',
  ].join(', ');

  const isSnippetChrome = (el) => el?.nodeType === 1 && el.matches?.(SNIPPET_CHROME_SEL);

  const stripSnippetChrome = (root) => {
    root.querySelectorAll(SNIPPET_CHROME_SEL).forEach((el) => el.remove());
    return root;
  };

  /** Devuelve un Set con los nombres cortos (sin prefijo `is-`) de los
   *  componentes <is-*> que aparecen dentro del demo. */
  const collectTags = (root) => {
    const tags = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.closest?.(SNIPPET_CHROME_SEL)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT),
    });
    if (root.nodeType === 1 && root.tagName.toLowerCase().startsWith('iswc-')) {
      tags.add(root.tagName.toLowerCase().slice(3));
    }
    let n;
    while ((n = walker.nextNode())) {
      const tag = n.tagName.toLowerCase();
      if (tag.startsWith('iswc-')) tags.add(tag.slice(3));
    }
    return [...tags].sort();
  };

  /** Tema / paleta activos en el preview (html). */
  const currentTheme = () => (
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  );
  const currentPalette = () => (
    document.documentElement.dataset.palette || 'delfin'
  );

  /** Sella data-theme + data-palette en un nodo raíz del snippet para que,
   *  al pegarlo, el ejemplo herede el contexto sin pintar toda la página
   *  (el canvas lo decide la app). Contrato W51: sin clases .theme-*. */
  const stampContext = (el, theme, palette) => {
    el.setAttribute('data-theme', theme);
    el.setAttribute('data-palette', palette);
  };

  /** Inyecta el contexto actual en la(s) raíz(ces) del markup serializado. */
  const withSnippetContext = (html) => {
    const theme = currentTheme();
    const palette = currentPalette();
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    const elements = [...tpl.content.children];
    if (elements.length === 1) {
      stampContext(elements[0], theme, palette);
    } else if (elements.length > 1) {
      const wrap = document.createElement('div');
      stampContext(wrap, theme, palette);
      for (const el of elements) wrap.appendChild(el);
      tpl.content.replaceChildren(wrap);
    } else {
      const wrap = document.createElement('div');
      stampContext(wrap, theme, palette);
      wrap.append(...tpl.content.childNodes);
      tpl.content.replaceChildren(wrap);
    }
    return pretty(dropEmptyAttrValues(
      [...tpl.content.childNodes]
        .map((n) => (n.nodeType === 1 ? n.outerHTML : n.textContent))
        .join('\n'),
    ));
  };

  /** HTML pretty del demo sin chrome de la galería (botones, rótulos, modales). */
  const serializeDemoHtml = (demo) => {
    const wrap = document.createElement('div');
    for (const node of demo.childNodes) {
      if (node.nodeType === 1) {
        if (isSnippetChrome(node)) continue;
        wrap.appendChild(node.cloneNode(true));
      } else if (node.nodeType === 3) {
        const t = node.textContent.trim();
        if (t) wrap.appendChild(document.createTextNode(t));
      }
    }
    stripSnippetChrome(wrap);
    const parts = [];
    for (const node of wrap.childNodes) {
      if (node.nodeType === 1) parts.push(node.outerHTML);
      else if (node.nodeType === 3) {
        const t = node.textContent.trim();
        if (t) parts.push(t);
      }
    }
    return withSnippetContext(pretty(dropEmptyAttrValues(parts.join('\n'))));
  };

  /** `outerHTML` serializa los booleanos como `pill=""`. En HTML eso es lo
   *  mismo que `pill` a secas, que es como se escriben a mano y como se leen
   *  mejor en el snippet. Solo se quita el `=""`: un valor real no se toca. */
  const dropEmptyAttrValues = (html) => html.replace(/(\s[a-zA-Z][\w-]*)=""/g, '$1');

  const pretty = (html) => {
    const flat = html
      .replace(/>\s+</g, '>\n<')
      .replace(/^\s+|\s+$/g, '');
    const lines = flat.split('\n');
    let depth = 0;
    const out = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (/^<\//.test(trimmed)) depth = Math.max(0, depth - 1);
      out.push(`${'  '.repeat(depth)}${trimmed}`);
      if (/^<[^/!][^>]*[^/]>$/.test(trimmed) && !/^<(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i.test(trimmed)) {
        depth += 1;
      }
    }
    return out.join('\n');
  };

  const catOf = (t) => {
    const entry = manifest.find((c) => c.tag === `is-${t}` || c.tag === t);
    return entry?.category || 'helpers';
  };

  /** Fragmento mínimo: loader + L.load(tags del demo) + markup. */
  const buildSnippet = async (demo) => {
    const raw = demo.getAttribute('data-code');
    const inner = raw != null && raw !== ''
      ? withSnippetContext(raw.trim())
      : serializeDemoHtml(demo);

    const CDN = await cdnBase();
    const tags = collectTags(demo);
    const cssTags = tags.filter((t) => COMPONENTS_WITH_CSS.has(t));

    const lines = [];
    const urls = [`${CDN}/core/loader.min.mjs`, `${CDN}/core/is-base.min.css`, `${CDN}/core/palettes.min.css`];
    for (const t of cssTags) urls.push(`${CDN}/${catOf(t)}/${t}.min.css`);
    for (const t of tags) urls.push(`${CDN}/${catOf(t)}/${t}.min.js`);

    const args = tags.map((t) => JSON.stringify(`is-${t}`)).join(', ');
    lines.push(`<script type="module" src="${CDN}/core/loader.min.mjs"><\/script>`);
    lines.push('<script type="module">');
    lines.push('  const L = globalThis.iswcLoader;');
    lines.push('  // is-base.min.css se auto-carga al inicializar el loader (W52).');
    lines.push("  await L.loadPageStyles(['iswc-palettes-default']);");
    if (args) lines.push(`  await L.load(${args});`);
    lines.push('<\/script>');

    if (lines.length) lines.push('');
    lines.push(inner);

    return { snippet: lines.join('\n'), urls };
  };

  const highlight = (el) => {
    if (!el.getAttribute('lang') && !el.getAttribute('data-lang')) {
      el.setAttribute('lang', 'html');
      el.setAttribute('data-lang', 'html');
    }
    delete el.dataset.cm;
    delete el.dataset.cmSource;
    paint(el).catch(console.error);
  };

  const enhance = (demo) => {
    if (demo.dataset.codeReady || demo.hasAttribute('data-no-code')) return;
    demo.dataset.codeReady = '1';
    demo.classList.add('demo--with-code');

    // iswc-dropdown ancla el panel al trigger y lo reposiciona en scroll/resize.
    // Antes era un popover con coordenadas calculadas a mano que se despegaba.
    const dd = document.createElement('iswc-dropdown');
    dd.className = 'demo-code-dd';
    dd.setAttribute('placement', 'bottom-end');
    dd.setAttribute('distance', '8');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.slot = 'trigger';
    btn.className = 'demo-code-btn';
    btn.setAttribute('aria-label', 'Ver código del ejemplo');
    btn.title = 'Ver código';
    btn.innerHTML = '<iswc-icon icon="mdi:code-tags"></iswc-icon>';

    const pop = document.createElement('div');
    pop.className = 'demo-code-pop';
    pop.innerHTML = `
      <div class="demo-code-pop__bar">
        <div class="demo-code-pop__meta">
          <span class="demo-code-pop__hint">snippet</span>
        </div>
        <iswc-copy-button class="demo-code-pop__copy" copy-label="Copiar" success-label="Copiado"
                        tooltip-placement="left"></iswc-copy-button>
      </div>
    `;

    /** Editor lazy: montar solo cuando el snippet existe, no al crear el dropdown. */
    let pre = null;
    const mountCodeEl = (snippet) => {
      if (pre?.isConnected) return pre;
      pre = document.createElement('iswc-code');
      pre.className = 'code demo-code-pop__pre iswc-code-view';
      pre.setAttribute('readonly', '');
      pre.setAttribute('compact', '');
      pre.setAttribute('wrap', '');
      pre.setAttribute('line-numbers', 'false');
      pre.setAttribute('lang', 'html');
      pre.dataset.src = snippet;
      pre.dataset.cmSource = snippet;
      pre.dataset.forceCm = '1';
      pre.setAttribute('value', snippet);
      pop.appendChild(pre);
      return pre;
    };

    const copyBtn = pop.querySelector('iswc-copy-button');
    let panelOpen = false;

    const renderSnippet = async () => {
      const { snippet } = await buildSnippet(demo);
      copyBtn.setAttribute('value', snippet);
      await customElements.whenDefined('iswc-code');
      const codeEl = pre?.isConnected ? pre : mountCodeEl(snippet);
      const contentOk = () => (codeEl.value || codeEl.dataset.cmSource || codeEl.dataset.src || '').trim();
      if (!(codeEl.dataset.filled === '1' && codeEl.dataset.src === snippet && contentOk())) {
        codeEl.dataset.src = snippet;
        codeEl.dataset.cmSource = snippet;
        codeEl.dataset.forceCm = '1';
        delete codeEl.dataset.cm;
        codeEl.setAttribute('lang', 'html');
        codeEl.setAttribute('value', snippet);
        codeEl.value = snippet;
        await highlight(codeEl);
        codeEl.dataset.filled = '1';
        requestAnimationFrame(() => codeEl.refresh?.());
      }
    };

    /** Tema/paleta del preview cambiaron → invalidar cache y, si el panel
     *  está abierto, regenerar el snippet con los attrs actuales. */
    const onContextChange = () => {
      if (pre) {
        delete pre.dataset.filled;
        delete pre.dataset.src;
        delete pre.dataset.cmSource;
      }
      if (panelOpen) renderSnippet().catch(console.error);
    };

    // El snippet se calcula al abrir: el demo puede haber cambiado por JS.
    dd.addEventListener('iswc-show', () => {
      panelOpen = true;
      renderSnippet().catch(console.error);
    });
    dd.addEventListener('iswc-hide', () => { panelOpen = false; });

    document.addEventListener('iswc-theme-change', onContextChange);
    document.addEventListener('iswc-palette-change', onContextChange);
    const ctxObs = new MutationObserver(onContextChange);
    ctxObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-palette', 'class'],
    });

    dd.append(btn, pop);
    demo.append(dd);
  };

  // <iswc-demo> es un componente y no puede importar de `agents/scripts/`, así que el
  // acople va por evento: al conectarse emite `iswc-demo-connected` (bubbles +
  // composed) y aquí lo recogemos. Se registra YA, antes del barrido inicial,
  // para no perder los que se conecten mientras tanto; `enhance()` es
  // idempotente (`data-code-ready`), así que un doble paso no molesta.
  document.addEventListener('iswc-demo-connected', (e) => {
    const el = e.target;
    if (el instanceof Element) enhance(el);
  });

  const boot = () => {
    document.querySelectorAll('.demo, iswc-demo').forEach(enhance);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
