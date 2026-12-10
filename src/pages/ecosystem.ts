// @contexto INDICE.md · src/pages/README.md
/**
 * Preview «Ecosistema JS»: get started + playground del loader + catálogo _shared.
 */
import type {
  PreviewMountContext,
  IswcComponentPreviewLike,
} from '@jeff-aporta/iswc-base/previews/_kit/schemas/preview.schemas.ts';
import type { LoaderCatalog, LoaderModule, SharedModuleEntry, SharedCatalogJSON, SnippetEditor } from "./schemas/ecosystem.schemas.js";

/** Snippet editable: <iswc-code>, <textarea> o <input>. */

export async function mount(ctx: PreviewMountContext, preview: IswcComponentPreviewLike): Promise<void> {
  const root = ctx.main;
  const signal = preview.signal;
  const opts = signal ? { signal } : undefined;

  const getStarted = root.querySelector<HTMLElement>('#ecoGetStarted');
  if (getStarted) {
    const snip = `<script type="module">
  import { iswcLoader } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/dist/cdn/core/loader.min.mjs';

  // Pin a un commit (inmutable) o unpin() / sin pin → tip de main
  // iswcLoader.pin('abcdef0123456789…');
  iswcLoader.configure({ mirrors: ['jsdelivr', 'pages'] });

  // is-base.min.css se auto-carga al inicializar el loader (W52).
  await iswcLoader.loadPageStyles(['iswc-palettes-default']);
  await iswcLoader.load('iswc-button', 'iswc-button-group');
  // Categorías: load('actions', 'data-viz')  // alias: charts → data-viz
  // Todo el kit: load('all')
</script>

<iswc-button color="brand">Hola</iswc-button>`;
    setEditorValue(getStarted, snip);
  }

  await mountPlayground(root, opts);
  await mountSharedCatalog(root, preview, opts);
}

/** Asigna valor a un editor de snippet (iswc-code / textarea / input / pre). */
function setEditorValue(el: HTMLElement, value: string): void {
  if ('value' in el && (el.localName === 'iswc-code' || el.localName === 'textarea' || el.localName === 'input')) {
    (el as SnippetEditor).value = value;
  } else {
    el.textContent = value;
  }
  el.dataset.cmSource = value;
}

/**
 * El loader del kit: lo deja en `globalThis` el shell de la galería (mismo patrón
 * que `src/app/app.ts`). No se importa el bundle de `dist/` porque es un
 * artefacto generado (minificado, sin tipos) y esta página vive dentro de la
 * galería, donde el loader ya está cargado.
 */
function loaderGlobal(): LoaderModule | null {
  const mod = (globalThis as Record<string, unknown>).iswcLoader;
  return mod ? (mod as LoaderModule) : null;
}

/**
 * Playground: toggles por categoría/tag + botón "Aplicar" que invoca el loader.
 */
async function mountPlayground(root: ParentNode, opts: AddEventListenerOptions | undefined): Promise<void> {
  const catsEl = root.querySelector<HTMLElement>('#ecoCats');
  const tagsEl = root.querySelector<HTMLElement>('#ecoTags');
  const snipEl = root.querySelector<HTMLElement>('#ecoSnippet');
  const liveEl = root.querySelector<HTMLElement>('#ecoLive');
  const applyBtn = root.querySelector<HTMLElement>('#ecoApply');
  if (!catsEl || !tagsEl) return;

  const loader = loaderGlobal();
  if (!loader) {
    catsEl.innerHTML = '<p class="lede">Cargá el loader del kit (o corré <code>deno task build</code>) para ver el catálogo.</p>';
    return;
  }
  let catalog: LoaderCatalog = loader.catalog;

  const quickTags = ['iswc-button', 'iswc-button-group', 'iswc-icon', 'iswc-input', 'iswc-card', 'iswc-toast', 'iswc-code'];
  const catNames = Object.keys(catalog.categories).sort();

  for (const c of catNames) {
    const lab = document.createElement('label');
    const len = catalog.categories[c]?.length ?? 0;
    lab.innerHTML = `<input type="checkbox" data-kind="cat" value="${c}" /> <span>${c}</span> <code>${len}</code>`;
    catsEl.appendChild(lab);
  }
  for (const t of quickTags) {
    if (!catalog.tags[t]) continue;
    const lab = document.createElement('label');
    lab.innerHTML = `<input type="checkbox" data-kind="tag" value="${t}" /> <code>${t}</code>`;
    tagsEl.appendChild(lab);
  }

  const selected = (): { cats: string[]; tags: string[] } => {
    const cats = [...catsEl.querySelectorAll<HTMLInputElement>('input:checked')].map((el) => el.value);
    const tags = [...tagsEl.querySelectorAll<HTMLInputElement>('input:checked')].map((el) => el.value);
    return { cats, tags };
  };

  const paintSnippet = (): void => {
    const { cats, tags } = selected();
    const args = [...cats, ...tags].map((x) => `'${x}'`).join(', ');
    const body = args
      ? `await iswcLoader.load(${args});`
      : `await iswcLoader.load('iswc-button'); // elegí arriba`;
    const snip = `<script type="module">
  import { iswcLoader } from '../previews/behaviors/dist/cdn/core/loader.min.mjs';
  // is-base.min.css se auto-carga al inicializar el loader (W52).
  await iswcLoader.loadPageStyles(['iswc-palettes-default']);
  ${body}
</script>`;
    if (snipEl) setEditorValue(snipEl, snip);
  };

  catsEl.addEventListener('change', paintSnippet, opts);
  tagsEl.addEventListener('change', paintSnippet, opts);
  paintSnippet();

  applyBtn?.addEventListener('click', async () => {
    const { cats, tags } = selected();
    const ids = [...cats, ...tags];
    if (!ids.length) {
      if (liveEl) liveEl.textContent = 'Elegí al menos un tag o categoría.';
      return;
    }
    try {
      const mod = loaderGlobal();
      if (!mod) throw new Error('el loader del kit no está cargado');
      await mod.load(...ids);
      if (liveEl) {
        liveEl.replaceChildren();
        if (ids.some((id) => id === 'iswc-button' || id === 'actions' || catalog.tags[id]?.file === 'button')) {
          const b = document.createElement('iswc-button');
          b.setAttribute('color', 'brand');
          b.textContent = 'Brand listo';
          liveEl.appendChild(b);
        }
        const note = document.createElement('span');
        note.textContent = ` load(${ids.map((x) => `"${x}"`).join(', ')}) OK`;
        liveEl.appendChild(note);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (liveEl) liveEl.textContent = msg;
    }
  }, opts);
}

/**
 * Catálogo de módulos _shared: lista + filtro por nombre.
 */
async function mountSharedCatalog(
  root: ParentNode,
  preview: IswcComponentPreviewLike,
  opts: AddEventListenerOptions | undefined,
): Promise<void> {
  const list = root.querySelector<HTMLElement>('#ecoList');
  const count = root.querySelector<HTMLElement>('#ecoCount');
  const filter = root.querySelector<HTMLInputElement>('#ecoFilter');
  if (!list) return;

  let modules: SharedModuleEntry[] = [];
  try {
    const url = new URL('../previews/shared-modules.json', import.meta.url);
    const res = await fetch(url, { cache: 'no-cache', signal: preview.signal });
    if (!res.ok) throw new Error(`${res.status}`);
    const catalog = (await res.json()) as SharedCatalogJSON;
    modules = catalog.modules || [];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    list.innerHTML = `<p class="lede">No se pudo cargar <code>shared-modules.json</code>. Ejecuta <code>deno run -A --no-check scripts/sondas/gen-shared-index.ts</code>. (${msg})</p>`;
    return;
  }

  const esc = (s: unknown): string => String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

  const paint = (q: string = ''): void => {
    const needle = q.trim().toLowerCase();
    const rows = needle
      ? modules.filter((m) => {
        const hay = `${m.id} ${m.file} ${m.path} ${m.summary} ${(m.exports || []).join(' ')}`.toLowerCase();
        return hay.includes(needle);
      })
      : modules;

    if (count) {
      count.textContent = needle
        ? `${rows.length} de ${modules.length} módulos`
        : `${modules.length} módulos en src/components/_shared/`;
    }

    list.replaceChildren(...rows.map((m) => {
      const card = document.createElement('article');
      card.className = 'eco-card';
      card.innerHTML = `
        <div class="eco-card__head">
          <iswc-heading class="eco-card__id" level="4">${esc(m.id)}</iswc-heading>
          <span class="eco-card__path">${esc(m.path)}</span>
        </div>
        <p class="eco-card__sum">${esc(m.summary)}</p>
        ${m.exports?.length
          ? `<ul class="eco-exports">${m.exports.map((e: string) => `<li><code>${esc(e)}</code></li>`).join('')}</ul>`
          : ''}
        <p class="eco-meta">${Math.round((m.bytes || 0) / 1024 * 10) / 10} KB</p>
      `;
      return card;
    }));
  };

  filter?.addEventListener('input', () => paint(filter.value), opts);
  paint();
}

export function unmount(): void {
  /* AbortSignal */
}
