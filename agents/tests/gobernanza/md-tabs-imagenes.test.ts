// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardianes WHAT de los tabs de imágenes del markdown (`md-lite`): entre dos `---`, solo imágenes
 * (2 o más) → un `iswc-tab-group` con una pestaña por imagen y el `alt` como nombre. En markdown
 * plano (GitHub, Obsidian) el mismo texto se lee como separadores con imágenes.
 *   T1 el bloque se vuelve tabs: nombres = alt, en orden; los dos `---` se consumen.
 *   T2 una sola imagen, o texto entre los `---`, NO son tabs (separadores normales).
 *   T3 sin componentes: figuras con su nombre (HTML plano, legible).
 *   T4 anota los tags que necesita (para que md-hydrate los cargue).
 */
import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { mdToHtml } from '../../../src/components/helpers/utils/md-lite.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);


const BLOQUE = '---\n\n![Secuencia](a.svg)\n![Secuencia enriquecida](b.svg "Ruta ilustrada")\n\n---';

denoTest('md tabs: T1 bloque de imágenes entre --- → tabs con el alt como nombre', () => {
  const html = mdToHtml(`Antes\n\n${BLOQUE}\n\nDespués`);
  assert(html.includes('<iswc-tab-group'), html);
  const nombres = [...html.matchAll(/<iswc-tab slot="nav"[^>]*>([^<]*)<\/iswc-tab>/g)].map((m) => m[1]);
  assertEquals(nombres, ['Secuencia', 'Secuencia enriquecida']);
  assertEquals((html.match(/<iswc-tab-panel/g) ?? []).length, 2);
  assert(!html.includes('iswc-divider'), 'los --- del bloque no se pintan');
});

denoTest('md tabs: T2 una imagen sola o texto entre --- no son tabs', () => {
  assert(!mdToHtml('---\n\n![Sola](a.svg)\n\n---').includes('iswc-tab-group'));
  assert(!mdToHtml('---\n\n![A](a.svg)\nTexto\n![B](b.svg)\n\n---').includes('iswc-tab-group'));
});

denoTest('md tabs: T3 sin componentes: figuras con su nombre', () => {
  const html = mdToHtml(BLOQUE, { componentes: false });
  assert(html.includes('<figcaption>Secuencia</figcaption>') && html.includes('<figcaption>Secuencia enriquecida</figcaption>'), html);
});

denoTest('md tabs: T4 anota los tags del kit que necesita', () => {
  const tags = new Set<string>();
  mdToHtml(BLOQUE, { tags });
  for (const t of ['iswc-tab-group', 'iswc-tab', 'iswc-tab-panel']) assert(tags.has(t), t);
});

const FENCES = '---\n\n```iswc-flowchart tab="Enriquecido" diagram-style=iswc\n{"nodes":[]}\n```\n\n```iswc-sequence tab="Secuencia"\n{"participants":[]}\n```\n\n---';

denoTest('md tabs: T5 bloque con dos fences → tabs etiquetadas por tab="…", sin tab en el tag', () => {
  const html = mdToHtml(FENCES);
  assert(html.includes('<iswc-tab-group'), html);
  const nombres = [...html.matchAll(/<iswc-tab slot="nav"[^>]*>([^<]*)<\/iswc-tab>/g)].map((m) => m[1]);
  assertEquals(nombres, ['Enriquecido', 'Secuencia']);
  assertEquals((html.match(/<iswd-[a-z-]+/g) ?? []).length, 2);
  assert(!/<iswd-[^>]*\btab=/.test(html), 'tab no pasa al tag');
  assert(html.includes('diagram-style="iswc"'), 'los demás atributos sí');
});

denoTest('md tabs: T6 fence sin tab → «Diagrama N»; mezcla con imagen; párrafo dentro no convierte', () => {
  const sin = mdToHtml('---\n```iswc-flowchart\n{}\n```\n![Img](a.svg)\n---');
  const nombres = [...sin.matchAll(/<iswc-tab slot="nav"[^>]*>([^<]*)<\/iswc-tab>/g)].map((m) => m[1]);
  assertEquals(nombres, ['Diagrama 1', 'Img']);
  const no = mdToHtml('---\n\n```iswc-flowchart tab="A"\n{}\n```\n\nUn párrafo\n\n```iswc-sequence tab="B"\n{}\n```\n\n---');
  assert(!no.includes('iswc-tab-group'), no);
});

denoTest('md tabs: T7 color solo admite viewer y animation pasa al tag', () => {
  const ok = mdToHtml('```iswc-flowchart animation=flow color=viewer tab="E"\n{}\n```');
  assert(ok.includes('animation="flow"'), ok);
  assertEquals((ok.match(/color="viewer"/g) ?? []).length, 1);
  assert(!ok.includes('tab='), ok);
  const mal = mdToHtml('```iswc-flowchart color=red\n{}\n```');
  assert(!mal.includes('color="red"'), mal);
});

export default lista();
