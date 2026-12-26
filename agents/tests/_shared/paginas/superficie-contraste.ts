// @contexto INDICE.md · agents/tests/README.md
// superficie-contraste.ts — contraste REAL de lo que se lee sobre superficies del tema (Edge headless).
// Lo corre agents/tests/navegador/superficie-contraste.test.ts en claro y oscuro, con y sin panda.
import '@jeff-aporta/iswc-base/components/helpers/popover.js';
import '@jeff-aporta/iswc-base/components/helpers/md-render.js';

const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
/** Un color CSS pintado sobre otro, en RGB. */
function paint(color: string, base: number[]): number[] {
  pen.fillStyle = `rgb(${base})`;
  pen.fillRect(0, 0, 1, 1);
  pen.fillStyle = color;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
/** Luminancia relativa (WCAG). */
function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** El padre en el árbol que se pinta (slot, sombra o documento). */
const parentOf = (node: Element): Element | null => node.assignedSlot ?? node.parentElement ?? (node.getRootNode() as ShadowRoot).host ?? null;

/** Todo elemento con texto propio a la vista, también dentro de las sombras. */
function readable(root: Document | ShadowRoot): Element[] {
  return [...root.querySelectorAll('*')].flatMap((el) => [
    ...([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && !['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName) && el.checkVisibility() ? [el] : []),
    ...(el.shadowRoot ? readable(el.shadowRoot) : []),
  ]);
}
/** El contraste del texto de un elemento contra el fondo que de verdad tiene debajo. */
function ratio(el: Element): number {
  const layers: string[] = [];
  for (let at: Element | null = el; at; at = parentOf(at)) layers.push(getComputedStyle(at).backgroundColor);
  const back = layers.reverse().reduce((base, color) => paint(color, base), [255, 255, 255]);
  const [a, b] = [luminance(paint(getComputedStyle(el).color, back)), luminance(back)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const FENCE = '`'.repeat(3);
const TEXT = ['# Titulo', '', 'Un parrafo con [enlace](https://example.com), `codigo` y <kbd>Ctrl</kbd>.', '', '| Plato | Precio |', '| --- | --- |', '| Sopa | [doce](https://example.com) |', '', '> [!WARNING]', '> Cuidado con esto.', '', FENCE + 'js', 'const amount = 12;', FENCE].join('\n');

/** Pinta la escena en un modo y devuelve lo que no se lee. */
async function scene(theme: string, panda: boolean): Promise<true | string> {
  const html = document.documentElement;
  html.dataset.theme = theme;
  html.toggleAttribute('data-panda', panda);
  document.body.style.background = 'var(--iswc-bg-page)';
  document.body.innerHTML = '<button id="ancla">ancla</button><iswc-md-render></iswc-md-render><iswc-popover for="ancla" open><p>Texto del panel</p></iswc-popover>';
  const md = document.querySelector('iswc-md-render') as HTMLElement & { value: string };
  md.value = TEXT;
  await new Promise((done) => setTimeout(done, 1200));
  const all = readable(document).filter((el) => el.id !== 'ancla');
  const seen = all.map((el) => el.textContent!).join(' ');
  for (const must of ['Texto del panel', 'Sopa', 'Titulo', 'amount', 'Ctrl', 'Cuidado']) {
    if (!seen.includes(must)) return `no se pinto «${must}»: ${seen.slice(0, 200)}`;
  }
  const bad = all.map((el) => ({ el, k: ratio(el) })).filter(({ k }) => k < 4.5);
  return bad.length ? bad.map(({ el, k }) => `${el.localName}.${el.className} «${el.textContent!.trim().slice(0, 20)}» ${k.toFixed(2)}`).join(' | ') : true;
}

(globalThis as { __casos?: Record<string, () => Promise<true | string>> }).__casos = Object.fromEntries(
  ['light', 'dark'].flatMap((theme) => [false, true].map((panda) => [`${theme}${panda ? ' + panda' : ''}`, () => scene(theme, panda)])),
);
