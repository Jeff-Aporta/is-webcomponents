// @contexto INDICE.md · agents/scripts/README.md
/**
 * preview-chrome.js — barra theme + paleta en docs de componentes.
 *
 * Standalone: controles + localStorage. La URL (?s=) solo se escribe al pulsar
 * «Guardar» (y se copia al portapapeles).
 * Embebido (s.embed / data-embed): oculta controles; aplica iswc-context del parent.
 *
 * El bloque «Consumo por CDN» ya no se inyecta aquí: vive en `cdn-panel.js`,
 * que lo monta con el tag del preview y no con el nombre del archivo. Cada
 * página lo carga por su cuenta, igual que este módulo.
 */
import '../src/components/feedback/theme-toggle.js';
import '../src/components/feedback/prefs-clear.js';
import '../src/components/actions/button.js';
import '../src/components/actions/button-group.js';
import '../../../src/components/media/icon.js';
import '../src/components/actions/copy-button.js';

const THEMES = new Set(['light', 'dark']);
const PALETTES = new Set(['delfin', 'cardenal', 'iguana', 'rubi', 'esmeralda', 'zafiro', 'citrino', 'orquidea', 'turquesa', 'marte', 'granate', 'neptuno', 'peridoto', 'jade', 'aguamarina', 'amatista', 'menta', 'luna', 'jupiter', 'flamenco', 'lapislazuli', 'cobre', 'tanzanita', 'olivino', 'ambar']);
const root = document.documentElement;
const embedded = root.dataset.embed === '1';

const b64urlEncode = (input) => {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const applyTheme = (theme) => {
  if (!THEMES.has(theme)) return;
  // W51: solo data-theme (las clases .theme-dark/.theme-light se erradicaron).
  root.dataset.theme = theme;
  const toggle = document.getElementById('previewTheme');
  if (toggle && typeof toggle.forceSync === 'function') toggle.forceSync();
};

const applyPalette = (palette) => {
  if (!PALETTES.has(palette)) return;
  root.dataset.palette = palette;
  const sel = document.getElementById('previewPalette');
  if (sel && sel.value !== palette) sel.value = palette;
};

const persist = () => {
  if (embedded) return;
  localStorage.setItem('iswc-theme', root.dataset.theme || 'dark');
  localStorage.setItem('iswc-palette', root.dataset.palette || 'delfin');
};

/** Escribe theme/palette en ?s= y devuelve la URL absoluta resultante. */
const writeShareUrl = () => {
  const theme = root.dataset.theme || 'dark';
  const palette = root.dataset.palette || 'delfin';
  const encoded = b64urlEncode(JSON.stringify({ theme, palette }));
  const next = new URL(location.href);
  next.searchParams.set('s', encoded);
  // Quitar legacy si existían
  next.searchParams.delete('theme');
  next.searchParams.delete('palette');
  next.searchParams.delete('mode');
  next.searchParams.delete('embed');
  history.replaceState(null, '', next);
  return next.href;
};

const copyText = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
};

addEventListener('message', ({ data, origin }) => {
  if (data?.type !== 'iswc-context') return;
  if (origin && origin !== location.origin) return;
  if (data.theme) applyTheme(data.theme);
  if (data.palette) applyPalette(data.palette);
});

function mount() {
  if (document.getElementById('previewChrome')) return;

  const bar = document.createElement('div');
  bar.id = 'previewChrome';
  bar.className = 'preview-chrome';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Tema y paleta');
  bar.innerHTML = /* html */ `
    <label class="preview-chrome__palette">
      <span class="preview-chrome__label">Paleta</span>
      <select id="previewPalette" aria-label="Paleta">
        <option value="delfin">Delfín</option>
        <option value="cardenal">Cardenal</option>
        <option value="iguana">Iguana</option>
        <option value="rubi">Rubí</option>
        <option value="esmeralda">Esmeralda</option>
        <option value="zafiro">Zafiro</option>
        <option value="citrino">Citrino</option>
        <option value="orquidea">Orquídea</option>
        <option value="turquesa">Turquesa</option>
        <option value="marte">Marte</option>
        <option value="granate">Granate</option>
        <option value="neptuno">Neptuno</option>
        <option value="peridoto">Peridoto</option>
        <option value="jade">Jade</option>
        <option value="aguamarina">Aguamarina</option>
        <option value="amatista">Amatista</option>
        <option value="menta">Menta</option>
        <option value="luna">Luna</option>
        <option value="jupiter">Júpiter</option>
        <option value="flamenco">Flamenco</option>
        <option value="lapislazuli">Lapislázuli</option>
        <option value="cobre">Cobre</option>
        <option value="tanzanita">Tanzanita</option>
        <option value="olivino">Olivino</option>
        <option value="ambar">Ámbar</option>
      </select>
    </label>
    <iswc-button-group class="preview-chrome__actions" pill aria-label="Acciones de la vista">
      <iswc-theme-toggle id="previewTheme"></iswc-theme-toggle>
      <iswc-prefs-clear
        id="previewPrefsClear"
        color="neutral"
        variant="plain"
        title="Limpiar memoria UI (splits, scrolls…)"
      ></iswc-prefs-clear>
      <iswc-button
        id="previewSave"
        class="preview-chrome__save"
        color="neutral"
        variant="plain"
        type="button"
        aria-label="Guardar enlace con tema y paleta"
        title="Guardar en la URL y copiar al portapapeles"
      >
        <iswc-icon slot="start" icon="mdi:content-save-outline"></iswc-icon>
      </iswc-button>
    </iswc-button-group>
  `;

  const main = document.querySelector('iswc-main.main, main.main');
  if (main) main.prepend(bar);
  else document.body.appendChild(bar);

  // Montar un preview vacía el main, y la barra se va con él. Volver a
  // ponerla es más simple que sacarla de ahí: su CSS la posiciona respecto
  // al scroller del contenido.
  document.addEventListener('iswc-preview-ready', () => {
    const host = document.querySelector('iswc-main.main, main.main');
    if (host && !bar.isConnected) host.prepend(bar);
  });

  if (embedded) {
    bar.hidden = true;
    bar.setAttribute('inert', '');
    return;
  }

  applyTheme(root.dataset.theme || 'dark');
  applyPalette(root.dataset.palette || 'delfin');

  document.getElementById('previewTheme')?.addEventListener('iswc-theme-change', (e) => {
    const theme = e.detail?.theme || (root.dataset.theme === 'dark' ? 'light' : 'dark');
    if (e.detail?.container === root || !e.detail?.container) {
      applyTheme(theme);
      persist();
    } else {
      document.getElementById('previewTheme')?.forceSync?.();
    }
  });
  document.getElementById('previewPalette')?.addEventListener('change', (e) => {
    applyPalette(e.target.value);
    persist();
  });

  const saveBtn = document.getElementById('previewSave');
  saveBtn?.addEventListener('click', async () => {
    persist();
    const url = writeShareUrl();
    const icon = saveBtn.querySelector('iswc-icon');
    try {
      await copyText(url);
      saveBtn.setAttribute('aria-label', 'Enlace copiado');
      saveBtn.title = 'Copiado';
      if (icon) icon.setAttribute('icon', 'mdi:check');
      setTimeout(() => {
        saveBtn.setAttribute('aria-label', 'Guardar enlace con tema y paleta');
        saveBtn.title = 'Guardar en la URL y copiar al portapapeles';
        if (icon) icon.setAttribute('icon', 'mdi:content-save-outline');
      }, 1600);
    } catch {
      saveBtn.title = 'No se pudo copiar';
      if (icon) icon.setAttribute('icon', 'mdi:alert-circle-outline');
      setTimeout(() => {
        saveBtn.title = 'Guardar en la URL y copiar al portapapeles';
        if (icon) icon.setAttribute('icon', 'mdi:content-save-outline');
      }, 1600);
    }
  });
}

await customElements.whenDefined('iswc-theme-toggle');
await customElements.whenDefined('iswc-button');
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, { once: true });
} else {
  mount();
}
