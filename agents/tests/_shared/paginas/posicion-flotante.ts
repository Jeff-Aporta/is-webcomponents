// @contexto INDICE.md · agents/tests/README.md
// posicion-flotante.ts — casos del motor de posición en un navegador real (Edge headless).
//
// Lo corre agents/tests/navegador/posicion-flotante.test.ts a 390 px y a 1280 px de ancho.
//
// Qué afirma (filosofía del autor, 13-dic-2026): un panel flotante que se sale del viewport se voltea
// o se desplaza para quedar COMPLETO dentro de la ventana, con un margen; y si es más alto que la
// ventana, se recorta a la altura disponible y hace scroll interno.
import '@jeff-aporta/iswc-base/components/helpers/popover.js';

type Caso = () => Promise<true | string>;

const casos: Record<string, Caso> = {};
const registrar = (nombre: string, caso: Caso): void => { casos[nombre] = caso; };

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
  if (esquina.includes('t')) estilo.top = '0px'; else estilo.bottom = '0px';
  if (esquina.includes('l')) estilo.left = '0px'; else estilo.right = '0px';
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
