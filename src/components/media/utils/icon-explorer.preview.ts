// @contexto INDICE.md · src/components/media/README.md
import { iconApiUrl, listIconFamilies, listIconNames, prefetchIcons, resolveIconRaw, searchIconNames } from '@jeff-aporta/iswc-base/core/icon-loader.js';
import { pedirTag } from '@jeff-aporta/iswc-base/core/pedir-tag.js';
import type { IconFamily } from '@jeff-aporta/iswc-base/core/schemas/icon-loader.schemas.js';

/**
 * Behavior migrado desde HTML inline de icon-explorer.
 * Se ejecuta en mount() tras pintar la definition JSON.
 *
 * Datos (4-nov-2026): ninguna colección completa viaja en el repo. Familias, nombres y SVG salen de la
 * API de Iconify vía `core/icon-loader` (cacheados en localStorage con su TTL); los SVG del grid llegan
 * POR LOTES, un fetch por página (`prefetchIcons`). Sin API, aviso en vez de romperse.
 * @param ctx Contexto de montaje (root, main, aside, definition).
 */
export async function mount(ctx: import('@jeff-aporta/iswc-base/previews/_kit/schemas/preview.schemas.ts').PreviewMountContext): Promise<void> {
  const root = ctx.main;
  void root;

  // `iswc-card` vive en la LIB iswc-ui (protocolo 17): el núcleo no importa plugins, lo pide al loader.
  await pedirTag('iswc-card');

  /* ── Tipos internos del behavior ───────────────────────────────────── */

  /** Cast seguro de `document.getElementById` a `T | null`. */
  const $byId = <T extends Element>(id: string): T | null =>
    document.getElementById(id) as T | null;

  /** Cast seguro a `T` cuando sabemos que el id existe en este preview. */
  const $mustId = <T extends Element>(id: string): T => {
    const el = document.getElementById(id) as T | null;
    if (!el) throw new Error(`icon-explorer: missing #${id}`);
    return el;
  };

  /** `<iswc-input>`: input de texto/número/search. */
  interface IswcInput extends HTMLElement {
    value: string;
    error: boolean;
  }

  /** `<iswc-color-picker>`: igual que IswcInput pero emite `iswc-input` con `detail.value`. */
  interface IswcColorPicker extends HTMLElement {
    value: string;
  }

  /** `<iswc-select>`: value como string. */
  interface IswcSelect extends HTMLElement {
    value: string;
  }

  /** `<iswc-checkbox>`: checked como boolean. */
  interface IswcCheckbox extends HTMLElement {
    checked: boolean;
  }

  /** `<iswc-slider>`: value como string. */
  interface IswcSlider extends HTMLElement {
    value: string;
  }

  /** `<iswc-drawer>`: open como boolean. */
  interface IswcDrawer extends HTMLElement {
    open: boolean;
  }

  /** `<iswc-button>` / `<iswc-copy-button>`: disabled / value. */
  interface IswcButton extends HTMLElement {
    disabled: boolean;
  }
  interface IswcCopyButton extends HTMLElement {
    value: string;
  }

  /** `<iswc-code>`: contenedor de código que admite `textContent` y opcionalmente `value`. */
  interface IswcCode extends HTMLElement {
    value?: string;
  }

  /** `<iswc-toast>` raíz (toaster): expone `create(message, opts)`. */
  interface IswcToast extends HTMLElement {
    create(message: string, opts?: { variant?: string }): void;
  }

  /** Detail de los eventos `iswc-input` / `iswc-change` que disparan los `<is-*>` con `value`. */
  interface IswcInputDetail {
    value: string;
  }

  /* ── Datos de la API de Iconify (vía core/icon-loader): familias, nombres y SVGs ── */

  /** Metadatos de una familia (`/collections`): nombre, categoría, autor, licencia, grid y paleta. */
  type CollectionMeta = Partial<IconFamily>;

  type FamilyItem = IconFamily;

  interface IconsJson {
    icons: string[];
  }

  interface SvgParsed {
    body: string;
    left: number;
    top: number;
    w: number;
    h: number;
  }

  interface IconListItem {
    prefix: string;
    name: string;
  }

  interface IconState {
    prefix: string | null;
    name: string | null;
    list: IconListItem[];
    pos: number;
    svg: SvgParsed | null;
  }

  interface FilterValues {
    q: string;
    category: string;
    author: string;
    grid: string;
    palette: string;
    license: string;
  }

  interface OutDims {
    w: string;
    h: string;
  }

  /* ── Helpers DOM (tipados) ─────────────────────────────────────────── */

  const app = $byId<HTMLElement>('app');
  const scroller = $byId<HTMLElement>('scroller');

  const params = new URLSearchParams(location.search);
  const family = params.get('f');
  const PAGE = 240;

  const esc = (s: string): string =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  /** Nombres de una familia (`/collection?prefix=`, cacheados por icon-loader); lanza si no existe o sin API. */
  async function iconosDe(prefix: string): Promise<IconsJson> {
    const icons = await listIconNames(prefix);
    if (!icons.length) throw new Error(prefix);
    return { icons };
  }

  /** Aviso cuando la API de Iconify no responde (sin red, bloqueada o caída): el explorador no se rompe. */
  const AVISO_SIN_API = `<iswc-callout color="warning" variant="outlined" icon="mdi:cloud-off-outline">El explorador lee el catálogo de la API de Iconify (<code>api.iconify.design</code>) y no respondió. Revisa la conexión y recarga; los íconos del kit siguen sirviéndose desde <code>assets/iconify/</code>.</iswc-callout>`;

  /* El feedback de "copiado" lo da <iswc-copy-button> por sí solo; el toaster
     queda para lo que no nace de un botón de copia (descargas, errores). */
  const toaster = $byId<IswcToast>('toaster');
  const toast = (message: string, variant: 'brand' | 'danger' | 'success' = 'brand'): void => {
    toaster?.create(message, { variant });
  };

  /* ══ Personalizador (drawer) ════════════════════════════════════════ */
  const F = {
    root: $mustId<IswcDrawer>('form'),
    id: $mustId<HTMLElement>('fId'),
    collection: $mustId<HTMLElement>('fCollection'),
    size: $mustId<HTMLElement>('fSize'),
    alt: $mustId<HTMLElement>('fAlt'),
    preview: $mustId<HTMLElement>('fPreview'),
    options: $mustId<HTMLElement>('fOptions'),
    format: $mustId<IswcSelect>('fFormat'),
    sizeVal: $mustId<IswcInput>('fSizeVal'),
    unit: $mustId<IswcSelect>('fUnit'),
    color: $mustId<IswcInput>('fColor'),
    colorPick: $mustId<IswcColorPicker>('fColorPick'),
    pretty: $mustId<IswcCheckbox>('fPretty'),
    rect: $mustId<IswcCheckbox>('fRect'),
    code: $mustId<IswcCode>('fCode'),
    codeLabel: $mustId<HTMLElement>('fCodeLabel'),
    copyId: $mustId<IswcCopyButton>('fCopyId'),
    copyCode: $mustId<IswcCopyButton>('fCopyCode'),
    copyUrl: $mustId<IswcCopyButton>('fCopyUrl'),
  };

  /** Estado del formulario. Se conserva al cambiar de icono (requisito). */
  const state: IconState = { prefix: null, name: null, list: [], pos: -1, svg: null };

  /* svgCache: `${prefix}:${name}` → SvgParsed. */
  const svgCache = new Map<string, Promise<SvgParsed>>();

  async function loadSvg(prefix: string, name: string): Promise<SvgParsed> {
    const key = `${prefix}:${name}`;
    const cached = svgCache.get(key);
    if (cached) return cached;
    // El mismo resolvedor que <iswc-icon>: memoria/localStorage (el lote del grid ya lo dejó ahí) → API.
    const p: Promise<SvgParsed> = resolveIconRaw(prefix, name)
      .then((txt: string | null) => (txt ?? Promise.reject(new Error(key))))
      .then((txt: string): SvgParsed => {
        const vb = txt.match(/viewBox="\s*([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s*"/);
        const body = txt.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
        return {
          body,
          left: vb ? +vb[1]! : 0,
          top: vb ? +vb[2]! : 0,
          w: vb ? +vb[3]! : 24,
          h: vb ? +vb[4]! : 24,
        };
      });
    svgCache.set(key, p);
    return p;
  }

  const isValidSize = (v: number): boolean => Number.isFinite(v) && v > 0 && v <= 4096;

  function isValidColor(v: string): boolean {
    const s = String(v).trim();
    if (!s) return false;
    if (s === 'currentColor' || s.startsWith('var(')) return true;
    return CSS.supports('color', s);
  }

  /** Dimensiones de salida según tamaño + unidad + proporción original. */
  function outDims(): OutDims | null {
    const n = parseFloat(F.sizeVal.value);
    const ratio = state.svg ? state.svg.w / state.svg.h : 1;
    if (F.unit.value === 'auto') {
      // Convención Iconify: alto 1em, ancho proporcional.
      return { w: `${+(ratio).toFixed(4)}em`, h: '1em' };
    }
    if (!isValidSize(n)) return null;
    const u = F.unit.value === 'none' ? '' : F.unit.value;
    return { w: `${+(n * ratio).toFixed(4)}${u}`, h: `${n}${u}` };
  }

  const prettyBody = (body: string, indent = '  '): string =>
    body
      .replace(/></g, '>\n<')
      .split('\n')
      .map((l: string): string => indent + l.trim())
      .filter((l: string): boolean => l.trim() !== '')
      .join('\n');

  function buildSvg({ forRaster = false }: { forRaster?: boolean } = {}): string {
    if (!state.svg) return '';
    const dims = outDims();
    if (!dims) return '';
    const { left, top, w, h } = state.svg;
    const color = String(F.color.value).trim();
    let body = state.svg.body;
    // `currentColor` solo hereda dentro del DOM. Para un archivo suelto (PNG,
    // data-URI de CSS) hay que materializarlo o el icono sale negro/vacío.
    if (color && color !== 'currentColor') body = body.replaceAll('currentColor', color);
    else if (forRaster) body = body.replaceAll('currentColor', '#000');

    const rect = F.rect.checked
      ? `<rect x="${left}" y="${top}" width="${w}" height="${h}" fill="transparent"/>`
      : '';
    const inner = rect + body;
    const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${forRaster ? w : dims.w}" height="${forRaster ? h : dims.h}" viewBox="${left} ${top} ${w} ${h}">`;
    return F.pretty.checked && !forRaster ? `${open}\n${prettyBody(inner)}\n</svg>` : `${open}${inner}</svg>`;
  }

  function buildCss(): string {
    const svg = buildSvg();
    if (!svg) return '';
    const dims = outDims();
    if (!dims) return '';
    const uri = `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\n\s*/g, ''))}")`;
    return [
      `.icon-${state.name?.replace(/[^a-z0-9]+/gi, '-')} {`,
      `  display: inline-block;`,
      `  width: ${dims.w};`,
      `  height: ${dims.h};`,
      `  background-image: ${uri};`,
      `  background-repeat: no-repeat;`,
      `  background-size: 100% 100%;`,
      `}`,
    ].join('\n');
  }

  function currentCode(): string {
    if (F.format.value === 'css') return buildCss();
    if (F.format.value === 'png') {
      const dims = outDims();
      return dims
        ? `/* PNG ${dims.w} × ${dims.h} — se genera al pulsar «Descargar».\n   Fuente rasterizada: */\n${buildSvg()}`
        : '';
    }
    return buildSvg();
  }

  /** Marca los campos inválidos usando el estado `error` de <iswc-input>. */
  function validate(): boolean {
    const okSize = F.unit.value === 'auto' || isValidSize(parseFloat(F.sizeVal.value));
    const okColor = isValidColor(F.color.value);
    F.sizeVal.toggleAttribute('error', !okSize);
    F.sizeVal.setAttribute('error-text', okSize ? '' : 'Entre 1 y 4096');
    F.color.toggleAttribute('error', !okColor);
    F.color.setAttribute('error-text', okColor ? '' : 'Color CSS no válido');
    return okSize && okColor;
  }

  /** Único punto de verdad: recalcula vista previa + código a la vez. */
  function sync(): void {
    if (!state.svg) return;
    if (!validate()) {
      F.code.textContent = '/* Corrige los valores marcados para generar el código. */';
      F.copyCode.value = '';
      return;
    }
    F.preview.innerHTML = buildSvg();
    const el = F.preview.querySelector<HTMLElement>('svg');
    if (el && F.unit.value === 'auto') el.style.fontSize = `${parseFloat(F.sizeVal.value) || 24}px`;
    const code = currentCode();
    F.code.textContent = code;
    F.codeLabel.textContent = F.format.value === 'css' ? 'CSS generado' : 'SVG generado';
    // <iswc-copy-button> copia su propio `value`: no hace falta un handler.
    F.copyCode.value = code;
  }

  async function showIcon(
    prefix: string,
    name: string,
    list: IconListItem[] | null,
    pos: number | null,
  ): Promise<void> {
    state.prefix = prefix;
    state.name = name;
    if (list) {
      state.list = list;
      state.pos = pos ?? -1;
    }
    F.root.open = true;
    F.id.textContent = `${prefix}:${name}`;
    F.copyId.value = `${prefix}:${name}`;
    F.copyUrl.value = iconApiUrl(prefix, name);
    F.alt.textContent = `Alt sugerido: “${name.replace(/[-_]/g, ' ')}”`;
    const meta: CollectionMeta = collectionsMeta[prefix] ?? {};
    F.collection.textContent = meta
      ? `${meta.name ?? ''} · ${meta.category ?? ''}${meta.license ? ` · ${meta.license}` : ''}`
      : prefix;
    try {
      state.svg = await loadSvg(prefix, name);
      F.size.textContent = `Tamaño original: ${state.svg.w} × ${state.svg.h}`;
    } catch {
      state.svg = null;
      F.size.textContent = 'No se pudo cargar el SVG';
      F.code.textContent = '';
      F.preview.innerHTML = '';
      return;
    }
    const fPrev = $mustId<IswcButton>('fPrev');
    const fNext = $mustId<IswcButton>('fNext');
    fPrev.disabled = state.pos <= 0;
    fNext.disabled = state.pos < 0 || state.pos >= state.list.length - 1;
    sync();
  }

  function step(delta: number): void {
    const next = state.pos + delta;
    if (next < 0 || next >= state.list.length) return;
    const it = state.list[next];
    if (!it) return;
    void showIcon(it.prefix, it.name, state.list, next);
  }

  for (const el of [F.format, F.unit, F.pretty, F.rect, F.sizeVal, F.color]) {
    el.addEventListener('iswc-change', sync);
    el.addEventListener('iswc-input', sync);
  }
  F.colorPick.addEventListener('iswc-input', (e: Event): void => {
    const detail = (e as CustomEvent<IswcInputDetail>).detail;
    F.color.value = detail.value;
    sync();
  });
  const fPrevBtn = $mustId<IswcButton>('fPrev');
  const fNextBtn = $mustId<IswcButton>('fNext');
  fPrevBtn.addEventListener('click', () => step(-1));
  fNextBtn.addEventListener('click', () => step(1));
  $mustId<IswcButton>('fMore').addEventListener('click', (e: Event): void => {
    const open = F.options.hidden;
    F.options.hidden = !open;
    const t = e.currentTarget as HTMLElement | null;
    t?.setAttribute('aria-expanded', String(open));
  });
  F.copyCode.addEventListener('click', (): void => {
    if (!validate()) toast('Corrige los valores inválidos', 'danger');
  });

  const fDownload = $mustId<IswcButton>('fDownload');
  fDownload.addEventListener('click', async (): Promise<void> => {
    if (!state.svg || !validate()) {
      toast('Corrige los valores inválidos', 'danger');
      return;
    }
    const fileBase = `${state.prefix}-${state.name}`;
    if (F.format.value === 'png') {
      await downloadPng(fileBase);
      return;
    }
    const isCss = F.format.value === 'css';
    saveBlob(
      new Blob([currentCode()], { type: isCss ? 'text/css' : 'image/svg+xml' }),
      `${fileBase}.${isCss ? 'css' : 'svg'}`,
    );
    toast('Descargado', 'success');
  });

  function saveBlob(blob: Blob, filename: string): void {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function downloadPng(fileBase: string): Promise<void> {
    if (!state.svg) {
      toast('No hay SVG cargado', 'danger');
      return;
    }
    const n = F.unit.value === 'auto' ? 256 : parseFloat(F.sizeVal.value);
    const ratio = state.svg.w / state.svg.h;
    const h = Math.max(1, Math.round(n));
    const w = Math.max(1, Math.round(n * ratio));
    const url = URL.createObjectURL(
      new Blob([buildSvg({ forRaster: true })], { type: 'image/svg+xml' }),
    );
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = (): void => res();
      img.onerror = (): void => rej(new Error('image load failed'));
      img.src = url;
    }).catch(() => {
      /* swallow: toBlob reportará el fallo abajo */
    });
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob: Blob | null): void => {
      if (!blob) {
        toast('No se pudo generar el PNG', 'danger');
        return;
      }
      saveBlob(blob, `${fileBase}-${w}x${h}.png`);
      toast('PNG descargado', 'success');
    }, 'image/png');
  }

  /* ══ Datos compartidos ══════════════════════════════════════════════ */
  let collectionsMeta: Record<string, CollectionMeta> = {};
  let families: FamilyItem[] = [];

  /** Catálogo de familias (`/collections`): una sola petición, cacheada por icon-loader. */
  async function loadMeta(): Promise<void> {
    families = await listIconFamilies();
    collectionsMeta = Object.fromEntries(families.map((f: FamilyItem) => [f.prefix, f]));
  }

  const uniqSorted = (vals: string[]): string[] =>
    [...new Set(vals.filter((v: string): boolean => Boolean(v)))].sort((a: string, b: string): number =>
      a.localeCompare(b, 'es'),
    );

  function filterFamilies(families: FamilyItem[], f: Partial<FilterValues>): FamilyItem[] {
    return families.filter((fam: FamilyItem): boolean => {
      const m: CollectionMeta = collectionsMeta[fam.prefix] ?? {};
      if (f.q && !`${fam.prefix} ${m.name ?? ''}`.toLowerCase().includes(f.q)) return false;
      if (f.category && m.category !== f.category) return false;
      if (f.author && m.author !== f.author) return false;
      if (f.license && m.license !== f.license) return false;
      if (f.grid && String(m.height ?? '') !== f.grid) return false;
      if (f.palette === 'color' && !m.palette) return false;
      if (f.palette === 'mono' && m.palette) return false;
      return true;
    });
  }

  function filtersMarkup(): string {
    const metas: CollectionMeta[] = Object.values(collectionsMeta);
    const sel = (id: string, label: string, vals: string[], todos: string): string => `
      <iswc-select id="${id}" label="${label}" value="" clearable>
        <iswc-option value="">${todos}</iswc-option>
        ${vals.map((v: string): string => `<iswc-option value="${esc(v)}">${esc(v)}</iswc-option>`).join('')}
      </iswc-select>`;
    const grids: string[] = uniqSorted(
      metas.map((m: CollectionMeta): string => (m.height == null ? '' : String(m.height))),
    ).sort((a: string, b: string): number => Number(a) - Number(b));
    return `
      <div class="filters">
        ${sel('fltCategory', 'Categoría', uniqSorted(metas.map((m: CollectionMeta): string => m.category ?? '')), 'Todas')}
        ${sel('fltAuthor', 'Autor / tag', uniqSorted(metas.map((m: CollectionMeta): string => m.author ?? '')), 'Todos')}
        ${sel('fltGrid', 'Grid', grids, 'Cualquiera')}
        <iswc-select id="fltPalette" label="Paleta" value="">
          <iswc-option value="">Cualquiera</iswc-option>
          <iswc-option value="mono">Monocromo</iswc-option>
          <iswc-option value="color">Color</iswc-option>
        </iswc-select>
        ${sel('fltLicense', 'Licencia', uniqSorted(metas.map((m: CollectionMeta): string => m.license ?? '')), 'Cualquiera')}
        <iswc-button id="fltReset" color="neutral" variant="plain">Limpiar</iswc-button>
      </div>`;
  }

  const FILTER_IDS = ['fltCategory', 'fltAuthor', 'fltGrid', 'fltPalette', 'fltLicense'] as const;

  /* ══ Vista índice: familias + búsqueda global de iconos ════════════ */
  async function renderIndex(): Promise<void> {
    if (!app) return;
    if (!families.length) {
      app.innerHTML = AVISO_SIN_API;
      return;
    }
    const total = families.reduce((n: number, f: FamilyItem): number => n + f.count, 0);
    app.innerHTML = `
      <div class="xp-head">
        <h1>Explorador de iconos</h1>
        <span class="count">${families.length} familias · ${total.toLocaleString('es')} iconos</span>
      </div>
      <div class="xp-bar">
        <div class="xp-bar__search">
          <iswc-input id="q" type="search" clearable placeholder="Buscar por palabra clave (mdi, tabler, lucide...)">
            <iswc-icon slot="start" icon="mdi:magnify"></iswc-icon>
          </iswc-input>
          <iswc-button-group id="scope" select="single" value="fam" label="Ámbito de búsqueda">
            <iswc-button value="fam">Familias</iswc-button>
            <iswc-button value="icon">Iconos</iswc-button>
          </iswc-button-group>
        </div>
        ${filtersMarkup()}
      </div>
      <div id="results"></div>`;

    const q = $mustId<IswcInput>('q');
    const results = $mustId<HTMLElement>('results');
    const scopeGroup = $mustId<HTMLElement>('scope');
    let scope: 'fam' | 'icon' = 'fam';

    const readFilters = (): FilterValues => ({
      q: String(q.value).trim().toLowerCase(),
      category: $mustId<IswcSelect>('fltCategory').value,
      author: $mustId<IswcSelect>('fltAuthor').value,
      grid: $mustId<IswcSelect>('fltGrid').value,
      palette: $mustId<IswcSelect>('fltPalette').value,
      license: $mustId<IswcSelect>('fltLicense').value,
    });

    /* — familias — */
    let io: IntersectionObserver | null = null;

    function paintFamilies(): void {
      io?.disconnect();
      const list = filterFamilies(families, readFilters());
      if (list.length === 0) {
        results.innerHTML = `<iswc-callout color="neutral" variant="outlined" icon="mdi:filter-off">Ninguna familia coincide con los filtros.</iswc-callout>`;
        return;
      }
      results.innerHTML = `<div class="fam-grid">${list
        .map((f: FamilyItem): string => {
          const m: CollectionMeta = collectionsMeta[f.prefix] ?? {};
          return `
            <a class="fam" href="?f=${encodeURIComponent(f.prefix)}">
              <iswc-card variant="outlined">
                <b>${esc(m.name ?? f.prefix)}</b>
                <small>${esc(f.prefix)} · ${f.count.toLocaleString('es')} iconos</small>
                <span class="sample" data-prefix="${esc(f.prefix)}"></span>
                <span class="meta">
                  ${m.category ? `<iswc-tag color="neutral" variant="outlined" pill>${esc(m.category)}</iswc-tag>` : ''}
                  ${m.height ? `<iswc-tag color="neutral" variant="outlined" pill>${m.height}px</iswc-tag>` : ''}
                  <iswc-tag color="${m.palette ? 'info' : 'neutral'}" variant="outlined" pill>${m.palette ? 'color' : 'mono'}</iswc-tag>
                  ${m.license ? `<iswc-tag color="neutral" variant="outlined" pill>${esc(m.license)}</iswc-tag>` : ''}
                </span>
              </iswc-card>
            </a>`;
        })
        .join('')}</div>`;

      const root0 = scroller as Element | null;
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            io?.unobserve(e.target);
            const prefix = (e.target as HTMLElement).dataset.prefix ?? '';
            // Muestras del catálogo (`samples` de /collections) y sus SVG en UN lote por familia.
            const muestras = (collectionsMeta[prefix]?.samples ?? []).slice(0, 4);
            const nombres = muestras.length ? Promise.resolve(muestras) : iconosDe(prefix).then((d: IconsJson) => d.icons.slice(0, 4));
            nombres
              .then(async (lista: string[]) => {
                await prefetchIcons(prefix, lista);
                for (const n of lista) {
                  const ic = document.createElement('iswc-icon');
                  ic.setAttribute('icon', `${prefix}:${n}`);
                  e.target.appendChild(ic);
                }
              })
              .catch(() => {
                /* muestreo opcional: ignorar fallos individuales */
              });
          }
        },
        { root: root0, rootMargin: '160px' },
      );
      results
        .querySelectorAll<HTMLElement>('.sample')
        .forEach((el: HTMLElement) => io?.observe(el));
    }

    /* — búsqueda global de iconos —
       La hace la API (`/search`): nada de bajar los nombres de las 200+ familias. Los SVG de los
       resultados llegan en un lote por familia antes de pintar el grid. */
    const LIMIT = 600;

    /** Ids que coinciden con `term` en las familias permitidas por los filtros (todas si no hay filtro). */
    async function ensureIcons(term: string, allowed: Set<string>): Promise<IconListItem[]> {
      const prefijos = allowed.size < families.length ? [...allowed] : [];
      const ids = await searchIconNames(term, prefijos, LIMIT);
      const out: IconListItem[] = [];
      for (const id of ids) {
        const corte = id.indexOf(':');
        const it = { prefix: id.slice(0, corte), name: id.slice(corte + 1) };
        if (allowed.has(it.prefix)) out.push(it);
      }
      const porFamilia = new Map<string, string[]>();
      for (const it of out) porFamilia.set(it.prefix, [...(porFamilia.get(it.prefix) ?? []), it.name]);
      await Promise.all([...porFamilia].map(([prefix, nombres]) => prefetchIcons(prefix, nombres)));
      return out;
    }

    let searchToken = 0;

    async function paintIcons(): Promise<void> {
      const f = readFilters();
      const token = ++searchToken;
      const allowed = new Set(
        filterFamilies(families, { ...f, q: '' }).map((x: FamilyItem): string => x.prefix),
      );
      const term = f.q;
      if (!term) {
        results.innerHTML = `<iswc-callout color="neutral" variant="outlined" icon="mdi:magnify">Escribe una palabra para buscar íconos en todas las familias.</iswc-callout>`;
        return;
      }
      results.innerHTML = `
        <div class="status">
          <iswc-progress-bar id="prog" indeterminate label="Buscando iconos"></iswc-progress-bar>
          <span class="count" id="progTxt">Buscando “${esc(term)}”…</span>
        </div>`;
      const matches = await ensureIcons(term, allowed);
      if (token !== searchToken) return;
      if (matches.length === 0) {
        results.innerHTML = `<iswc-callout color="neutral" variant="outlined" icon="mdi:magnify-close">Ningún icono coincide${term ? ` con “${esc(term)}”` : ''}.</iswc-callout>`;
        return;
      }
      results.innerHTML =
        `<p class="count" style="margin:6px 0">${matches.length}${matches.length >= LIMIT ? '+' : ''} coincidencias</p>` +
        `<div class="icon-grid" id="grid"></div>`;
      const grid = $mustId<HTMLElement>('grid');
      const frag = document.createDocumentFragment();
      matches.forEach((it: IconListItem, i: number): void => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'icon-cell';
        btn.dataset.pos = String(i);
        const ic = document.createElement('iswc-icon');
        ic.setAttribute('icon', `${it.prefix}:${it.name}`);
        const nm = document.createElement('small');
        nm.textContent = it.name;
        const fam = document.createElement('small');
        fam.className = 'fam-tag';
        fam.textContent = it.prefix;
        btn.append(ic, nm, fam);
        frag.appendChild(btn);
      });
      grid.appendChild(frag);
      grid.addEventListener('click', (e: Event): void => {
        const cell = (e.target as Element | null)?.closest('.icon-cell');
        if (!cell) return;
        grid.querySelector<HTMLElement>('.icon-cell.sel')?.classList.remove('sel');
        cell.classList.add('sel');
        const pos = Number((cell as HTMLElement).dataset.pos ?? '-1');
        const it = matches[pos];
        if (!it) return;
        void showIcon(it.prefix, it.name, matches, pos);
      });
    }

    const paint = (): void => {
      if (scope === 'fam') paintFamilies();
      else void paintIcons();
    };
    let debounce: ReturnType<typeof setTimeout> | null = null;
    q.addEventListener('iswc-input', () => {
      if (debounce !== null) clearTimeout(debounce);
      debounce = setTimeout(paint, scope === 'fam' ? 60 : 220);
    });
    for (const id of FILTER_IDS) {
      const el = $mustId<IswcSelect>(id);
      el.addEventListener('iswc-change', paint);
    }
    const fltReset = $mustId<IswcButton>('fltReset');
    fltReset.addEventListener('click', (): void => {
      for (const id of FILTER_IDS) {
        const el = $mustId<IswcSelect>(id);
        el.value = '';
      }
      q.value = '';
      paint();
    });
    scopeGroup.addEventListener('iswc-change', (e: Event): void => {
      const detail = (e as CustomEvent<IswcInputDetail>).detail;
      scope = detail.value === 'icon' ? 'icon' : 'fam';
      q.setAttribute(
        'placeholder',
        scope === 'fam'
          ? 'Buscar por palabra clave (mdi, tabler, lucide...)'
          : 'Buscar icono en todas las familias (home, arrow-left...)',
      );
      paint();
    });

    paint();
  }

  /* ══ Vista familia (?f=mdi) ════════════════════════════════════════ */
  async function renderFamily(prefix: string): Promise<void> {
    let data: IconsJson;
    try {
      data = await iconosDe(prefix);
    } catch {
      if (app) {
        app.innerHTML = families.length
          ? `<iswc-callout color="danger" variant="outlined" icon="mdi:alert">No existe la familia <code>${esc(prefix)}</code>. <a href="icon-explorer.html">Volver</a></iswc-callout>`
          : AVISO_SIN_API;
      }
      return;
    }
    const meta: CollectionMeta = collectionsMeta[prefix] ?? {};
    document.title = `${prefix} · Explorador de iconos`;
    if (!app) return;
    app.innerHTML = `
      <iswc-breadcrumb style="margin-bottom:6px">
        <iswc-breadcrumb-item href="icon-explorer.html">Todas las familias</iswc-breadcrumb-item>
        <iswc-breadcrumb-item>${esc(meta.name ?? prefix)}</iswc-breadcrumb-item>
      </iswc-breadcrumb>
      <div class="xp-head">
        <h1>${esc(meta.name ?? prefix)}</h1>
        <span class="count">${esc(prefix)} · ${data.icons.length.toLocaleString('es')} iconos${meta.height ? ` · grid ${meta.height}px` : ''}${meta.license ? ` · ${esc(meta.license)}` : ''}</span>
      </div>
      <div class="xp-bar">
        <div class="xp-bar__search">
          <iswc-input id="q" type="search" clearable placeholder="Buscar en ${esc(prefix)}...">
            <iswc-icon slot="start" icon="mdi:magnify"></iswc-icon>
          </iswc-input>
        </div>
        <div class="tools">
          <iswc-color-picker id="tColor" label="Color" value="#e8eaf1"></iswc-color-picker>
          <iswc-checkbox id="tInherit" checked>Heredar del tema</iswc-checkbox>
          <iswc-slider id="tSize" label="Tamaño" min="16" max="64" value="26" value-label with-tooltip format="{v}px"></iswc-slider>
        </div>
      </div>
      <div class="icon-grid" id="grid"></div>
      <iswc-button class="more" id="more" color="neutral" variant="outlined">Mostrar más</iswc-button>`;

    const grid = $mustId<HTMLElement>('grid');
    const q = $mustId<IswcInput>('q');
    const more = $mustId<IswcButton>('more');
    const tColor = $mustId<IswcColorPicker>('tColor');
    const tInherit = $mustId<IswcCheckbox>('tInherit');
    const tSize = $mustId<IswcSlider>('tSize');
    let filtered: string[] = data.icons;
    let shown = 0;

    const applyTools = (): void => {
      grid.style.setProperty('--xp-size', `${tSize.value}px`);
      if (tInherit.checked) grid.style.removeProperty('--xp-color');
      else grid.style.setProperty('--xp-color', tColor.value);
    };
    tColor.addEventListener('iswc-input', (): void => {
      tInherit.checked = false;
      applyTools();
    });
    tInherit.addEventListener('iswc-change', applyTools);
    tSize.addEventListener('iswc-input', applyTools);
    tSize.addEventListener('iswc-change', applyTools);

    // Una página del grid = UN fetch (`/<set>.json?icons=…`): los <iswc-icon> la encuentran en memoria.
    let pagina = 0;
    const appendPage = async (): Promise<void> => {
      const turno = ++pagina;
      const lote = filtered.slice(shown, shown + PAGE);
      more.disabled = true;
      await prefetchIcons(prefix, lote);
      more.disabled = false;
      if (turno !== pagina) return; // otra búsqueda repintó mientras llegaba el lote
      const frag = document.createDocumentFragment();
      for (const name of lote) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'icon-cell';
        btn.dataset.name = name;
        const ic = document.createElement('iswc-icon');
        ic.setAttribute('icon', `${prefix}:${name}`);
        const nm = document.createElement('small');
        nm.textContent = name;
        btn.append(ic, nm);
        frag.appendChild(btn);
      }
      grid.appendChild(frag);
      shown = Math.min(shown + PAGE, filtered.length);
      more.hidden = shown >= filtered.length;
    };
    const repaint = (): void => {
      grid.innerHTML = '';
      shown = 0;
      void appendPage();
    };
    more.addEventListener('click', () => void appendPage());
    // Con espera corta: cada repintado es un lote a la API, no uno por tecla.
    let espera: ReturnType<typeof setTimeout> | null = null;
    q.addEventListener('iswc-input', (): void => {
      if (espera !== null) clearTimeout(espera);
      espera = setTimeout((): void => {
        const term = String(q.value).trim().toLowerCase();
        filtered = term ? data.icons.filter((n: string): boolean => n.includes(term)) : data.icons;
        repaint();
      }, 160);
    });

    grid.addEventListener('click', (e: Event): void => {
      const cell = (e.target as Element | null)?.closest('.icon-cell');
      if (!cell) return;
      grid.querySelector<HTMLElement>('.icon-cell.sel')?.classList.remove('sel');
      cell.classList.add('sel');
      const name = (cell as HTMLElement).dataset.name ?? '';
      void showIcon(
        prefix,
        name,
        filtered.map((n: string): IconListItem => ({ prefix, name: n })),
        filtered.indexOf(name),
      );
    });

    applyTools();
    await appendPage();
  }

  await loadMeta();
  try {
    if (family) await renderFamily(family);
    else await renderIndex();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (app) {
      app.innerHTML = `<iswc-callout color="danger" variant="outlined" icon="mdi:alert">Error cargando el índice de iconos: ${esc(msg)}</iswc-callout>`;
    }
  }
}

export function unmount(): void {
  /* no-op: listeners del HTML legado no tenían teardown */
}