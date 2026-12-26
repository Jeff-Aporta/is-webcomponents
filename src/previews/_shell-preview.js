// @contexto INDICE.md · src/previews/README.md
import { loadPreview } from './registry.js';
import { collectIsTags } from '../../src/cdn/collect-iswc-tags.js';

const params = new URLSearchParams(location.search);
const tag = params.get('tag');
if (!tag) {
  document.body.innerHTML = '<p class="lede" style="padding:2rem">Falta ?tag=…</p>';
  throw new Error('missing tag');
}
document.title = `${tag} · ISWC`;
const preview = await loadPreview(tag);
if (!preview) {
  document.body.innerHTML = `<p class="lede" style="padding:2rem">Sin preview controlado para <code>${tag}</code>.</p>`;
  throw new Error(`no controlled preview: ${tag}`);
}
const L = globalThis.iswcLoader;
if (L) await L.load(...collectIsTags(preview.definition ?? preview));
document.getElementById('host').preview = preview;
