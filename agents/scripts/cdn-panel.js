// @contexto INDICE.md · agents/scripts/README.md
/**
 * cdn-panel.js — bloque «Consumo por CDN» al final de la página de cada
 * componente.
 *
 * El panel lo pinta `<iswc-cdn-snippet>`; aquí solo se resuelve QUÉ componente
 * se está viendo y de dónde salen sus enlaces de documentación. Vive en
 * `agents/scripts/` porque necesita el `src/manifest.js` del repo, y un componente del
 * kit no puede importarlo (acabaría dentro del bundle del CDN).
 *
 * Esto era parte de `preview-chrome.js` y sacaba el tag del nombre del archivo
 * (`iswc-button.html`). Al pasar el docs a una sola página que monta los previews
 * desde JSON ese nombre desapareció —la galería es `index.html` y el fullscreen
 * `_shell.html`—, así que el panel dejó de aparecer en todos los componentes.
 * Ahora el tag lo trae el propio preview montado, en `iswc-preview-ready`.
 *
 * `iswc-cdn-snippet` vive en la LIB `iswc-ui-kit` (protocolo 17): el núcleo NUNCA importa un plugin, así que
 * el panel se lo PIDE al loader (que sabe de qué repo y SHA sale cada tag). Antes era un import estático
 * a `dist/cdn/feedback/cdn-snippet.min.mjs`, que ya no se publica en el núcleo.
 */
import components from '../../src/manifest.js';

/** Pide al loader el componente del panel (vive en la LIB `iswc-ui-kit`). Sin loader, el panel queda vacío. */
const pedirSnippet = async () => {
  const loader = globalThis.iswcLoader;
  if (typeof loader?.load !== 'function') return;
  try {
    await loader.load('iswc-cdn-snippet');
  } catch {
    // Sin red (o sin plugin publicado): el panel se queda sin pintar.
  }
};
await pedirSnippet();

/**
 * Enlaces a los LLM.md del REPO tal cual, sin copia en dist. Se usa
 * raw.githubusercontent porque es la única de las tres rutas que responde
 * `text/plain`, así que el navegador MUESTRA el texto al entrar; jsDelivr y
 * GitHub Pages lo mandan como `text/markdown` y lo descargan. Verificado con
 * curl sobre las tres. Para un fetch cualquiera de ellas sirve.
 *
 * Antes esto apuntaba a `../LLM.md`, o sea `previews/LLM.md`, que no existe:
 * el enlace daba 404 en blanco.
 *
 * La ruta de la categoría se deriva del `script` del manifest, NO del nombre
 * de la categoría: no son lo mismo. Los tags de `data-viz` viven repartidos
 * entre `components/charts/` y `components/data-viz/`, así que componer
 * `components/<categoria>/LLM.md` daba rutas inexistentes.
 *
 * El "índice global" apunta a `components/LLM.md`, NO a `AGENTS.md` de la raíz:
 * son documentos distintos. `AGENTS.md` = convenciones internas del repo;
 * `components/LLM.md` = catálogo para consumir componentes.
 */
const LLM_BASE = 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src';

/**
 * El `.md` REAL de un componente de plugin: vive junto a su ficha `.json` en el repo del plugin. La ficha la
 * conoce la galería (`definition.fuente`, la URL de donde se leyó); de ahí sale la ruta dentro del repo.
 * Publicado (GitHub Pages) el enlace es la página del md en GitHub; en local, el md que sirve el propio servidor.
 */
export function mdDeFicha(fuente, repo) {
  if (typeof fuente !== 'string' || !fuente) return null;
  let url;
  try { url = new URL(fuente); } catch { return null; }
  let ruta = decodeURIComponent(url.pathname).replace(/^\//, '');
  const nombre = typeof repo === 'string' ? repo.split('/')[1] : '';
  if (nombre && ruta.startsWith(`${nombre}/`)) ruta = ruta.slice(nombre.length + 1);
  ruta = ruta.replace(/\.json$/, '.md');
  if (!ruta.endsWith('.md')) return null;
  if (repo && /\.github\.io$/.test(url.hostname)) return `https://github.com/${repo}/blob/main/${ruta}`;
  return `${url.origin}/${ruta}`;
}

function llmDocs(entry, fuente) {
  // Solo el MD del módulo. La skill general vive en SKILL_DOCS (cdn-snippet).
  // Un componente de plugin no tiene `script` en el kit: su md sale de la ficha que montó la galería.
  const delPlugin = mdDeFicha(fuente, entry?.plugin?.repo);
  if (delPlugin) return [{ label: 'Módulo', url: delPlugin }];
  // script → ruta fuente relativa al repo (p. ej. components/actions/button.js)
  const scriptPath = (entry.script || '')
    .replace(/^\.\.\/\.\.\//, '')
    .replace(/^\.\.\//, '');
  const moduleMd = scriptPath.replace(/\.js$/, '.md');
  const docs = [];
  if (moduleMd && moduleMd !== scriptPath) {
    docs.push({ label: 'Módulo', url: `${LLM_BASE}/${moduleMd}` });
  }
  return docs;
}

/**
 * Añade el panel al final del main. Idempotente: `renderDefinition()` vacía el
 * main en cada preview, así que en la navegación el panel anterior ya no está
 * y hay que volver a montarlo; si sigue ahí, no se duplica.
 *
 * Sin entrada en el manifest no hay panel: `home` y `theming` son páginas
 * sueltas, no componentes del catálogo.
 */
function mountCdnPanel(tag) {
  const host = document.querySelector('iswc-main.main, main.main');
  if (!host) return;
  if (host.querySelector(':scope > iswc-cdn-snippet[data-auto-cdn]')) return;

  const fuente = document.querySelector('iswc-preview-component')?.preview?.definition?.fuente;
  const entry = components.find((c) => c.tag === tag) ?? (fuente ? { tag, title: tag, category: '' } : null);
  if (!entry) return;

  const snippet = document.createElement('iswc-cdn-snippet');
  snippet.dataset.autoCdn = '1';
  snippet.setAttribute('tag', entry.tag);
  snippet.setAttribute('category', entry.category || '');
  snippet.setAttribute('title', `CDN · ${entry.title || entry.tag}`);
  // Los enlaces a la documentación viajan como `config` del propio snippet:
  // es él quien decide si los pinta. Son opcionales, no obligatorios.
  snippet.setAttribute('config', JSON.stringify({ docs: llmDocs(entry, fuente) }));
  host.append(snippet);
}

document.addEventListener('iswc-preview-ready', (e) => {
  const { tag } = e.detail ?? {};
  if (typeof tag === 'string') mountCdnPanel(tag);
});

// El preview a veces ya emitio ready antes de que este modulo enganche.
const ya = document.querySelector('iswc-preview-component');
const tagListo = ya?.preview?.definition?.tag;
if (typeof tagListo === 'string') mountCdnPanel(tagListo);

export { mountCdnPanel };
