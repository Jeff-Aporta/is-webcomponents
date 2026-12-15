// @contexto INDICE.md · agents/tests/README.md
// posicion-flotante.ts — casos del motor de posición en un navegador real (Edge headless).
//
// Lo corre agents/tests/navegador/posicion-flotante.test.ts a 390 px y a 1280 px de ancho.
//
// Qué afirma (filosofía del autor, 13-dic-2026): un panel flotante que se sale del viewport se voltea
// o se desplaza para quedar COMPLETO dentro de la ventana, con un margen; y si es más alto que la
// ventana, se recorta a la altura disponible y hace scroll interno.
import '@jeff-aporta/iswc-base/components/helpers/popover.js';
import { computePosition } from '@jeff-aporta/iswc-base/core/position.js';

type Caso = () => Promise<true | string>;

const casos: Record<string, Caso> = {};
const registrar = (nombre: string, caso: Caso): void => {
  casos[nombre] = caso;
};

/** Margen por defecto del motor contra el borde de la ventana, en em del panel. */
const MARGEN_EM = 0.5;

/** Espera dos frames: el primero paints, el segundo deja el panel ya colocado. */
const dosFrames = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** El ancla fija en una esquina de la ventana. */
function ancla(id: string, esquina: 'tl' | 'tr' | 'bl' | 'br'): HTMLButtonElement {
  const b = document.createElement('button');
  b.id = id;
  b.textContent = 'ancla';
  const estilo: Record<string, string> = { position: 'fixed', zIndex: '1' };
  if (esquina.includes('t')) estilo.top = '0px';
  else estilo.bottom = '0px';
  if (esquina.includes('l')) estilo.left = '0px';
  else estilo.right = '0px';
  Object.assign(b.style, estilo);
  document.body.appendChild(b);
  return b;
}

/** Crea un popover anclado a `idAncla` con el contenido dado. */
function popover(idAncla: string, id: string, ancho: number, alto: number): HTMLElement {
  const p = document.createElement('iswc-popover') as HTMLElement;
  p.setAttribute('for', idAncla);
  p.setAttribute('placement', 'bottom');
  p.id = id;
  const cuerpo = document.createElement('div');
  cuerpo.style.width = `${ancho}px`;
  cuerpo.style.height = `${alto}px`;
  cuerpo.style.background = 'var(--iswc-bg-elev, #eee)';
  p.appendChild(cuerpo);
  document.body.appendChild(p);
  return p;
}

/** La caja real del panel (dentro del shadow del popover y del floating). */
function caja(pop: HTMLElement): HTMLElement {
  const floating = pop.shadowRoot!.querySelector('iswc-floating') as HTMLElement;
  return floating.shadowRoot!.querySelector('.popup') as HTMLElement;
}

/** El elemento que hace scroll dentro del panel (el cuerpo del popover). */
function cuerpo(pop: HTMLElement): HTMLElement {
  return pop.shadowRoot!.querySelector('.body') as HTMLElement;
}

async function abrir(pop: HTMLElement): Promise<void> {
  pop.setAttribute('open', '');
  await dosFrames();
}

function cerrar(pop: HTMLElement): void {
  pop.removeAttribute('open');
}

const ESQUINAS = [
  { nombre: 'arriba-izquierda', esq: 'tl' as const },
  { nombre: 'arriba-derecha', esq: 'tr' as const },
  { nombre: 'abajo-izquierda', esq: 'bl' as const },
  { nombre: 'abajo-derecha', esq: 'br' as const },
];

for (const { nombre, esq } of ESQUINAS) {
  registrar(`el panel pegado a ${nombre} queda entero en la ventana`, async () => {
    const idAncla = `ancla-${esq}`;
    ancla(idAncla, esq);
    const pop = popover(idAncla, `pop-${esq}`, 320, 180);
    await abrir(pop);
    const cajaEl = caja(pop);
    const r = cajaEl.getBoundingClientRect();
    const margen = MARGEN_EM * (parseFloat(getComputedStyle(cajaEl).fontSize) || 16);
    const tol = 1;
    const fuera: string[] = [];
    if (r.left < margen - tol) fuera.push(`left ${r.left.toFixed(1)} < ${margen}`);
    if (r.top < margen - tol) fuera.push(`top ${r.top.toFixed(1)} < ${margen}`);
    if (r.right > window.innerWidth - margen + tol) fuera.push(`right ${r.right.toFixed(1)} > ${window.innerWidth - margen}`);
    if (r.bottom > window.innerHeight - margen + tol) fuera.push(`bottom ${r.bottom.toFixed(1)} > ${window.innerHeight - margen}`);
    cerrar(pop);
    if (fuera.length) return `el panel se sale de la ventana: ${fuera.join('; ')}`;
    return true;
  });
}

registrar('un panel que crece despues de colocarse vuelve a colocarse entero', async () => {
  const idAncla = 'ancla-crece';
  ancla(idAncla, 'bl');
  const pop = popover(idAncla, 'pop-crece', 320, 120);
  await abrir(pop);
  // El contenido llega TARDE (un calendario que se monta perezoso): el panel crece y tiene que
  // volver a colocarse, o se queda con la medida vieja y se sale de la ventana.
  const tardio = document.createElement('div');
  tardio.style.height = '420px';
  tardio.style.background = 'var(--iswc-bg-elev, #eee)';
  const cuerpoEl = cuerpo(pop);
  cuerpoEl.appendChild(tardio);
  await dosFrames();
  await new Promise((r) => setTimeout(r, 300));
  await dosFrames();
  const cajaEl = caja(pop);
  const r = cajaEl.getBoundingClientRect();
  const margen = MARGEN_EM * (parseFloat(getComputedStyle(cajaEl).fontSize) || 16);
  const tol = 1;
  const fuera: string[] = [];
  if (r.left < margen - tol) fuera.push(`left ${r.left.toFixed(1)} < ${margen}`);
  if (r.top < margen - tol) fuera.push(`top ${r.top.toFixed(1)} < ${margen}`);
  if (r.right > window.innerWidth - margen + tol) fuera.push(`right ${r.right.toFixed(1)} > ${window.innerWidth - margen}`);
  if (r.bottom > window.innerHeight - margen + tol) fuera.push(`bottom ${r.bottom.toFixed(1)} > ${window.innerHeight - margen}`);
  cerrar(pop);
  if (fuera.length) return `el panel que se crece se sale de la ventana: ${fuera.join('; ')}`;
  return true;
});

registrar('un panel con ancho en línea conserva su ancho y queda entero en la ventana', async () => {
  const idAncla = 'ancla-ancho';
  const elAncla = ancla(idAncla, 'br');
  const panel = document.createElement('div');
  panel.style.width = '320px';
  panel.style.height = '120px';
  panel.style.background = 'var(--iswc-bg-elev, #eee)';
  document.body.appendChild(panel);
  const res = computePosition({
    anchor: elAncla,
    popupEl: panel,
    placement: 'bottom-start',
    flip: true,
    shift: true,
    strategy: 'fixed',
    boundary: 'viewport',
  });
  if (!res) return 'el motor no devuelve posicion';
  const margen = MARGEN_EM * (parseFloat(getComputedStyle(panel).fontSize) || 16);
  const anchoReal = panel.getBoundingClientRect().width;
  const fuera: string[] = [];
  // El motor tiene que MEDIR el ancho de verdad del panel: si al medir lo deja sin su ancho en
  // línea, lo mide como un bloque del ancho de la pagina y lo coloca como si fuera enorme.
  if (Math.abs(res.popupSize.width - anchoReal) > 1) fuera.push(`el motor midio ${res.popupSize.width.toFixed(1)} y el panel mide ${anchoReal.toFixed(1)}`);
  if (Math.abs(anchoReal - 320) > 1) fuera.push(`ancho ${anchoReal.toFixed(1)} != 320`);
  if (res.left < margen - 1) fuera.push(`left ${res.left.toFixed(1)} < ${margen}`);
  if (res.left + anchoReal > window.innerWidth - margen + 1) fuera.push(`right ${(res.left + anchoReal).toFixed(1)} > ${window.innerWidth - margen}`);
  panel.remove();
  if (fuera.length) return `el panel con ancho en línea no cabe: ${fuera.join('; ')}`;
  return true;
});

registrar('un panel más alto que la ventana se recorta y hace scroll interno', async () => {
  const idAncla = 'ancla-alto';
  ancla(idAncla, 'tl');
  const pop = popover(idAncla, 'pop-alto', 320, 2000);
  await abrir(pop);
  const cajaEl = caja(pop);
  const r = cajaEl.getBoundingClientRect();
  const margen = MARGEN_EM * (parseFloat(getComputedStyle(cajaEl).fontSize) || 16);
  const cuerpoEl = cuerpo(pop);
  const haceScroll = cuerpoEl.scrollHeight > cuerpoEl.clientHeight + 1;
  cerrar(pop);
  if (r.height > window.innerHeight - margen * 2 + 1) {
    return `el panel no se recorta: alto ${r.height.toFixed(1)} > ${(window.innerHeight - margen * 2).toFixed(1)}`;
  }
  if (!haceScroll) {
    return `el panel no hace scroll interno: scrollHeight ${cuerpoEl.scrollHeight} clientHeight ${cuerpoEl.clientHeight}`;
  }
  return true;
});

(globalThis as unknown as { __casos: Record<string, Caso> }).__casos = casos;
