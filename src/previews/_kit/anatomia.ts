// @contexto INDICE.md · src/previews/README.md
/**
 * anatomia.ts — sección «Anatomía» de todo demo: lo que el componente construye de verdad, para auditarlo.
 *   - Estructura: el shadow DOM vivo del `target`, sin `<style>`: los fragmentos de HTML que inyecta.
 *   - Consume: los componentes que usa esa estructura.
 *   - SCSS: la fuente de sus estilos, junto a su `.json` (`resolverAnatomia`); `bundle-scripts.mjs` la publica en dist/previews.
 * Todo sale del componente montado: el JSON no repite nada, así que no se desactualiza. El presentador es el mismo
 * `<iswc-code>` del snippet «Ver código».
 */
import { ZAnatomia, type Anatomia } from './schemas.ts';
import type { DefinicionWithAnatomia } from './anatomia.schemas.js';


const MAX_LINEAS = 400;
const IGNORADOS = new Set(['style', 'link', 'script']);
const WAIT_MS = 500;

/**
 * `scss` va relativo al `.json` que la declara (`kanban.scss` en un subcomponente). Sin `anatomy` es el `.scss` hermano;
 * `"anatomy": {}` dice que no tiene estilos propios y la galería no los pide.
 */
export function resolveAnatomia(anatomia: Anatomia | undefined, json: string | URL): Anatomia {
  if (anatomia && !anatomia.scss) return anatomia;
  const url = new URL(json);
  const hermano = (url.pathname.split('/').pop() ?? '').replace(/.json$/, '.scss');
  return { scss: new URL(anatomia?.scss ?? hermano, url).href };
}

/** Serializa un nodo con sangría; no entra en la sombra de los hijos: cada uno tiene su anatomía. */
function lineasOf(nodo: Node, nivel: number, out: string[]): void {
  const sangria = '  '.repeat(nivel);
  if (nodo.nodeType === Node.TEXT_NODE) {
    const text = nodo.textContent?.trim();
    if (text) out.push(`${sangria}${text.length > 80 ? `${text.slice(0, 80)}…` : text}`);
    return;
  }
  if (nodo.nodeType !== Node.ELEMENT_NODE) return;
  const el = nodo as Element;
  const tag = el.localName;
  if (IGNORADOS.has(tag)) return;
  const attrs = [...el.attributes].filter((a) => a.name !== 'style' && !a.name.startsWith('data-size') && !a.name.startsWith('data-sz')).map((a) => (a.value ? ` ${a.name}="${a.value.length > 60 ? `${a.value.slice(0, 60)}…` : a.value}"` : ` ${a.name}`)).join('');
  const hijos = [...el.childNodes].filter((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent?.trim());
  if (!hijos.length) {
    out.push(`${sangria}<${tag}${attrs}></${tag}>`);
    return;
  }
  out.push(`${sangria}<${tag}${attrs}>`);
  for (const h of hijos) lineasOf(h, nivel + 1, out);
  out.push(`${sangria}</${tag}>`);
}

/** HTML legible de la estructura que construye un componente. */
export function estructuraOf(host: Element): string {
  const out: string[] = [];
  for (const n of (host.shadowRoot ?? host).childNodes) lineasOf(n, 0, out);
  return out.length > MAX_LINEAS ? [...out.slice(0, MAX_LINEAS), `… ${out.length - MAX_LINEAS} líneas más`].join('\n') : out.join('\n');
}

/** Componentes que usa su estructura, sin repetir. */
export function consumeOf(host: Element): string[] {
  const raiz = host.shadowRoot ?? host;
  return [...new Set([...raiz.querySelectorAll('*')].map((e) => e.localName).filter((t) => t.includes('-')))].sort();
}

function bloqueCode(valor: string, lang: string): HTMLElement {
  const code = document.createElement('iswc-code');
  code.className = 'code demo-code-pop__pre iswc-code-view';
  for (const a of ['readonly', 'compact', 'wrap']) code.setAttribute(a, '');
  code.setAttribute('line-numbers', 'false');
  code.setAttribute('lang', lang);
  code.dataset['forceCm'] = '1';
  code.dataset['src'] = valor;
  code.dataset['cmSource'] = valor;
  code.setAttribute('value', valor);
  return code;
}

function pestana(grupo: HTMLElement, nombre: string, rotulo: string, contenido: Node): void {
  const tab = document.createElement('iswc-tab');
  tab.slot = 'nav';
  tab.setAttribute('panel', nombre);
  tab.textContent = rotulo;
  const panel = document.createElement('iswc-tab-panel');
  panel.setAttribute('name', nombre);
  panel.append(contenido);
  grupo.append(tab, panel);
}

/** El componente vivo del primer bloque demo que lo apunta; si no, el primero con ese tag. */
function hostOf(def: DefinicionWithAnatomia, main: ParentNode): Element | null {
  for (const s of def.sections ?? []) {
    for (const b of s.blocks ?? []) {
      const target = 'target' in b ? b.target : undefined;
      const el = target ? main.querySelector(target) : null;
      if (el) return el;
    }
  }
  return main.querySelector(def.tag);
}

async function scssOf(anatomia: Anatomia | undefined): Promise<string> {
  const r = ZAnatomia.safeParse(anatomia ?? {});
  if (!r.success || !r.data.scss) return '';
  try {
    const res = await fetch(r.data.scss);
    return res.ok ? await res.text() : '';
  } catch {
    return '';
  }
}

/** Agrega la sección al final del demo cuando el componente ya pintó. */
export function montarAnatomia(def: DefinicionWithAnatomia, main: HTMLElement): void {
  main.querySelector('#anatomia')?.remove();
  setTimeout(async () => {
    const host = hostOf(def, main);
    if (!host || !main.isConnected) return;
    const consume = consumeOf(host);
    const scss = await scssOf(def.anatomy);
    if (!main.isConnected || main.querySelector('#anatomia')) return;
    const seccion = document.createElement('iswc-demo-section');
    seccion.className = 'section';
    seccion.id = 'anatomia';
    const titulo = document.createElement('h2');
    titulo.slot = 'title';
    titulo.textContent = 'Anatomía';
    const lede = document.createElement('div');
    lede.className = 'lede';
    lede.slot = 'lede';
    lede.textContent = 'La estructura que construye, lo que consume y sus estilos.';
    const grupo = document.createElement('iswc-tab-group');
    grupo.setAttribute('active', 'estructura');
    pestana(grupo, 'estructura', 'Estructura', bloqueCode(estructuraOf(host) || 'Sin estructura propia: pinta sus hijos.', 'html'));
    const list = document.createElement('div');
    if (consume.length) list.append(bloqueCode(consume.map((t) => `<${t}>`).join('\n'), 'html'));
    else list.textContent = 'No consume otros componentes.';
    pestana(grupo, 'consume', `Consume (${consume.length})`, list);
    if (scss) pestana(grupo, 'scss', 'SCSS', bloqueCode(scss, 'css'));
    seccion.append(titulo, lede, grupo);
    main.append(seccion);
  }, WAIT_MS);
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `resolveAnatomia` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const resolverAnatomia = resolveAnatomia;

/**
 * @deprecated Renombrado a `estructuraOf` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const estructuraDe = estructuraOf;

/**
 * @deprecated Renombrado a `consumeOf` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const consumeDe = consumeOf;
