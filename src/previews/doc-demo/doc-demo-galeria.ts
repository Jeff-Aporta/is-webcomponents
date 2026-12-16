// @contexto INDICE.md · src/previews/README.md
/**
 * doc-demo-galeria.ts — explorador de demos para cualquier app: el mismo `<iswc-doc-demo>` del kit alimentado por un
 * manifest, con los playground `iswc-preview/v1` de la app.
 *
 *   <script type="module" src="…/dist/cdn/preview/doc-demo-host.min.mjs"></script>
 *   <iswc-doc-demo brand="MiApp" sheets-cache="mi-app-sheets"></iswc-doc-demo>
 *
 *   await L.load(...tagsDeLaApp);
 *   const { montarGaleria } = await import(`${cdn}preview/doc-demo-galeria.min.mjs`);
 *   await montarGaleria({ manifest: new URL('manifest.json', location.href), categorias: { panel: 'Panel' } });
 *
 * `manifest.json` es `[{ tag, file }]`, con `file` relativo al manifest. Cada `file` es la definición del componente:
 * el nav se agrupa por su `category` y el demo lo pinta `<iswc-preview-component>`. Un `props` en un bloque `demo` se
 * asigna a `target.props` al montar; sus `controls` los aplica `<iswc-playground>`. Lo que no cumple se avisa y no se lista.
 *
 * El manifest puede estar en OTRO origen (una app que publica el catálogo de otra, un plugin): se pasa su URL.
 * Los tags de la app (los que no son `iswc-*`: `iswd-`, `paty-`…) los carga la propia galería: pide el tag del
 * componente y los que aparecen en el markup de su demo, para que el playground se vea igual que en el kit.
 */
import { collectCustomTags, collectIsTags, GALLERY_CHROME_TAGS } from '@jeff-aporta/iswc-base/cdn/collect-iswc-tags.js';
import { montarAnatomia, resolverAnatomia } from '@jeff-aporta/iswc-base/previews/_kit/anatomia.js';
import type { DefinicionConAnatomia } from '@jeff-aporta/iswc-base/previews/_kit/anatomia.schemas.js';
import { codificarEstado, leerEstado, readPanelsCompactPref, writePanelsCompactPref } from '@jeff-aporta/iswc-base/core/doc-demo-estado.js';
import type { Definicion, HostPreview, Loader, Cajon, EstadoGaleria, OpcionesGaleria } from './schemas.ts';
import { categoriaDe } from './categoria-galeria.ts';



const TAGS_PLAYGROUND = ['iswc-tab-group', 'iswc-playground', 'iswc-preview-controls', 'iswc-select', 'iswc-option', 'iswc-input', 'iswc-details'];

/** Espera máxima a que el loader conozca un tag (el registrador de la app puede ir detrás). */
const MS_ESPERA_TAG = 3000;

/** Mismo `?s=` que la galería del kit: un enlace conserva el componente abierto. */
function guardarEstado(cambio: EstadoGaleria): void {
  const estado = { ...leerEstado<EstadoGaleria>(), ...cambio };
  const dest = new URL(location.href);
  dest.hash = '';
  dest.search = `?s=${codificarEstado(estado)}`;
  history.replaceState(null, '', dest);
}

async function leerDefiniciones(manifest: string | URL): Promise<Definicion[]> {
  const base = new URL(manifest, location.href);
  const indice = await fetch(base).then((r) => r.json()) as Array<{ tag: string; file: string }>;
  const leidas = await Promise.all(indice.map(async (item) => {
    try {
      const def = await fetch(new URL(item.file, base)).then((r) => r.json()) as Definicion;
      if (def.tag === item.tag && Array.isArray(def.sections)) return { ...def, fuente: new URL(item.file, base).href.split('?')[0], anatomy: resolverAnatomia(def.anatomy, new URL(item.file, base)) };
      console.warn(`[galería] ${item.file}: no cumple iswc-preview/v1`);
    } catch (e) {
      console.warn(`[galería] ${item.file}: no se pudo leer`, e);
    }
    return null;
  }));
  return leidas.filter((d) => d !== null) as Definicion[];
}

/** Tags del kit que pinta el demo, sin los que el loader no resuelve (rechazarlos tumbaría toda la carga). */
function tagsDe(def: Definicion, L: Loader): string[] {
  const conControles = def.sections.some((s) => s.blocks?.some((b) => b.target && b.controls?.length));
  const tags = [
    ...GALLERY_CHROME_TAGS,
    ...collectIsTags(def),
    ...collectCustomTags(def),
    // El propio componente de la demo: sin él, el playground se ve vacío.
    def.tag,
    ...(conControles ? TAGS_PLAYGROUND : []),
  ];
  return [...new Set<string>(tags)].filter((t) => sabeResolver(L, t));
}

/**
 * ¿El loader sabe traer este tag? Del kit (catálogo), de la app (`registerApp`) o de un plugin.
 * Un tag desconocido NO se pide: el loader lanza si le piden algo que no conoce, y con él se cae
 * toda la carga (y con ella, la demo entera).
 */
function sabeResolver(L: Loader, tag: string): boolean {
  if (!tag) return false;
  if (L.catalog?.tags?.[tag]) return true;
  const alias = L.catalog?.aliases?.[tag] ?? tag;
  if (L.catalog?.categories?.[alias]) return true;
  if (L.getAppComponents?.()?.[tag]) return true;
  for (const p of L.getPlugins?.() ?? []) {
    if (p.tags?.includes(tag)) return true;
  }
  return false;
}

/**
 * Espera a que el loader conozca el tag. El registrador de la app (`<prefijo>Loader.min.mjs`) y la
 * galería son dos módulos: si el registro llega después, el componente aún no se puede pedir.
 */
async function esperarTag(L: Loader, tag: string, ms = MS_ESPERA_TAG): Promise<boolean> {
  if (sabeResolver(L, tag)) return true;
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    await new Promise((r) => setTimeout(r, 100));
    if (sabeResolver(L, tag)) return true;
  }
  console.warn(`[galería] el loader no conoce <${tag}> (¿falta registrarlo con registerApp?)`);
  return false;
}

/** Carga los tags del demo. Si el lote falla, va tag a tag: un tag raro no tumba la demo. */
async function cargarTags(L: Loader, tags: string[]): Promise<void> {
  if (!tags.length) return;
  try {
    await L.load(...tags);
  } catch (err) {
    console.warn('[galería] la carga conjunta falló; se carga tag a tag', err);
    for (const tag of tags) {
      try {
        await L.load(tag);
      } catch (e) {
        console.warn(`[galería] no se pudo cargar <${tag}>`, e);
      }
    }
  }
}

/** Vuelca el shell como SPA: nav por categorías y selección en `?s=`; tema y paleta los pone el propio shell. */
export async function montarGaleria({ manifest, categorias = {}, categoriasPorTag = {}, prefijo }: OpcionesGaleria): Promise<void> {
  const L = (globalThis as unknown as { iswcLoader: Loader }).iswcLoader;
  await customElements.whenDefined('iswc-doc-demo');
  const shell = document.querySelector('iswc-doc-demo') as HTMLElement & { whenReady(): Promise<unknown> };
  await shell.whenReady();
  await customElements.whenDefined('iswc-preview-component');

  const nav = document.getElementById('shellNav')!;
  const host = document.getElementById('previewHost') as HostPreview;
  const marco = document.getElementById('previewFrame');
  const marca = shell.getAttribute('brand') ?? '';
  if (marco) marco.hidden = true;
  host.hidden = false;
  // Los componentes de una app son de página, no botones sueltos: el escenario les da todo el ancho.
  const estilo = document.createElement('style');
  estilo.textContent = 'iswc-playground::part(stage) { justify-self: stretch; inline-size: 100%; } iswc-playground > [slot="stage"], iswc-demo.demo { box-sizing: border-box; inline-size: 100%; max-inline-size: 100%; overflow-x: auto; } iswc-demo.demo > :not(.demo-code-dd, .demo-code-btn) { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; }';
  document.head.append(estilo);
  document.getElementById('fullscreenBtn')?.toggleAttribute('hidden', true);

  const defs = await leerDefiniciones(manifest);
  const enElNav = prefijo ? defs.filter((d) => d.tag.startsWith(prefijo)) : defs;
  const seleccionar = async (def: Definicion): Promise<void> => {
    (document.getElementById('navDrawer') as Cajon | null)?.hide?.();
    // El componente de la demo y sus ayudantes: sin esperarlos, el playground sale vacío.
    await esperarTag(L, def.tag);
    await cargarTags(L, tagsDe(def, L));
    await Promise.race([
      customElements.whenDefined(def.tag),
      new Promise<void>((r) => setTimeout(() => r(), 1000)),
    ]);
    if (Object.prototype.hasOwnProperty.call(host, 'preview')) Reflect.deleteProperty(host, 'preview');
    host.preview = {
      definition: def,
      unmount() {},
      mount({ main }) {
        for (const seccion of def.sections) {
          for (const b of seccion.blocks ?? []) {
            const destino = b.props && b.target ? (main as ParentNode | undefined)?.querySelector(b.target) : null;
            if (destino) (destino as HTMLElement & { props: unknown }).props = { ...b.props };
          }
        }
        // La definición de la galería es más laxa que la del preview (`Bloque` admite `props`/`target`): el
        // contrato de la anatomía es el del preview, y el JSON ya está validado.
        if (main) montarAnatomia(def as DefinicionConAnatomia, main as HTMLElement);
      },
    };
    for (const n of nav.querySelectorAll<HTMLElement>('.shell-nav__item')) n.setAttribute('aria-current', String(n.dataset.tag === def.tag));
    nav.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
    document.title = `${def.navTitle ?? def.tag} | ${marca}`;
    guardarEstado({ component: def.tag });
  };

  const grupos = new Map<string, Definicion[]>();
  for (const def of enElNav) {
    const grupo = categoriaDe(def, categoriasPorTag);
    grupos.set(grupo, [...(grupos.get(grupo) ?? []), def]);
  }
  const conocidas = Object.keys(categorias).filter((c) => grupos.has(c));
  const resto = [...grupos.keys()].filter((c) => !conocidas.includes(c)).sort((a, b) => a.localeCompare(b, 'es'));
  for (const categoria of [...conocidas, ...resto]) {
    const grupo = document.createElement('div');
    grupo.className = 'shell-nav__group';
    grupo.setAttribute('role', 'group');
    grupo.setAttribute('aria-label', categorias[categoria] ?? categoria);
    const titulo = document.createElement('div');
    titulo.className = 'shell-nav__heading';
    titulo.textContent = categorias[categoria] ?? categoria;
    grupo.append(titulo);
    const lista = [...grupos.get(categoria)!].sort((a, b) => (a.navTitle ?? a.tag).localeCompare(b.navTitle ?? b.tag, 'es', { sensitivity: 'base' }));
    for (const def of lista) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'shell-nav__item';
      item.dataset.tag = def.tag;
      item.setAttribute('aria-label', `${def.navTitle ?? def.tag} ${def.tag}`);
      const nombre = document.createElement('span');
      nombre.className = 'shell-nav__title';
      nombre.textContent = def.navTitle ?? def.tag;
      const tag = document.createElement('span');
      tag.className = 'shell-nav__tag';
      tag.textContent = `<${def.tag}>`;
      item.append(nombre, tag);
      item.addEventListener('click', () => void seleccionar(def));
      grupo.append(item);
    }
    nav.append(grupo);
  }

  montarCompacto(nav);
  const pedido = leerEstado<EstadoGaleria>()?.component;
  const inicial = enElNav.find((d) => d.tag === pedido) ?? enElNav[0];
  if (inicial) await seleccionar(inicial);
  document.documentElement.setAttribute('data-app-ready', '');
}

/** En móvil, o con el botón de compactar, el catálogo se muda al cajón (mismo contrato que la galería del kit). */
function montarCompacto(nav: HTMLElement): void {
  const division = document.getElementById('mainSplit');
  const cajon = document.getElementById('navDrawer') as Cajon | null;
  const abrir = document.getElementById('navToggle');
  const boton = document.getElementById('panelsCompactBtn');
  if (!division || !cajon || !abrir) return;
  const movil = matchMedia('(max-width: 640px)');
  let compacto = leerEstado<EstadoGaleria>()?.panelsCompact === true || readPanelsCompactPref();
  const aplicar = (): void => {
    const enCajon = movil.matches || compacto;
    abrir.hidden = !enCajon;
    document.body.dataset.navLayout = enCajon ? 'drawer' : 'split';
    if (compacto) document.body.dataset.panelsCompact = '1';
    else delete document.body.dataset.panelsCompact;
    document.dispatchEvent(new Event('iswc-panels-compact-change'));
    boton?.setAttribute('aria-pressed', String(compacto));
    boton?.querySelector('iswc-icon')?.setAttribute('icon', compacto ? 'mdi:arrow-expand-horizontal' : 'mdi:arrow-collapse-horizontal');
    if (enCajon && nav.parentElement !== cajon) {
      nav.removeAttribute('slot');
      cajon.append(nav);
      division.setAttribute('collapse', 'start');
    } else if (!enCajon && nav.parentElement !== division) {
      cajon.hide?.();
      nav.setAttribute('slot', 'start');
      division.prepend(nav);
      division.removeAttribute('collapse');
    }
  };
  movil.addEventListener('change', aplicar);
  abrir.addEventListener('click', () => cajon.show?.());
  boton?.addEventListener('click', () => {
    compacto = !compacto;
    writePanelsCompactPref(compacto);
    guardarEstado({ panelsCompact: compacto || undefined });
    aplicar();
  });
  aplicar();
}
