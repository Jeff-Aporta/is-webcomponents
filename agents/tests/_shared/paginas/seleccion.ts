// @contexto INDICE.md · agents/tests/README.md
// seleccion.ts — los casos S1 a S9 de `core/seleccion.ts` sobre DOM y shadow reales (Edge headless).
// Lo corre agents/tests/navegador/seleccion.test.ts.
import { seleccion } from '@jeff-aporta/iswc-base/core/seleccion.js';
import type { MenuSeleccion } from '@jeff-aporta/iswc-base/core/seleccion.schemas.js';

type Caso = () => Promise<true | string>;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
let soltarAnterior = () => {};

/** Una lista dentro de un shadow, como la de un componente: cinco filas con un botón y un enlace. */
function montar(extra: Record<string, unknown> = {}) {
  soltarAnterior();
  document.body.innerHTML = '<p id="fuera">fuera</p><iswc-batch-bar><button id="accion">x</button></iswc-batch-bar>';
  const host = document.createElement('div');
  const sombra = host.attachShadow({ mode: 'open' });
  const pintar = (ids: string[]) => {
    sombra.innerHTML = ids.map((id) => `<div class="fila" data-id="${id}" style="padding:1em">${id} <button>b</button> <a href="#x">ir</a></div>`).join('');
  };
  pintar(['a', 'b', 'c', 'd', 'e']);
  document.body.append(host);
  const sel = seleccion(host, { items: '.fila', idDe: (el) => (el as HTMLElement).dataset.id!, ...extra });
  soltarAnterior = () => sel.desconectar();
  const fila = (id: string) => sombra.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
  return { host, sombra, sel, fila, pintar };
}

const clic = (el: Element, o: MouseEventInit = {}) => {
  const e = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, button: 0, ...o });
  el.dispatchEvent(e);
  return e;
};
const puntero = (el: Element, tipo: string, o: PointerEventInit = {}) =>
  el.dispatchEvent(new PointerEvent(tipo, { bubbles: true, composed: true, cancelable: true, button: 0, pointerType: 'mouse', clientX: 10, clientY: 10, ...o }));
const tecla = (el: Element, key: string, o: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent('keydown', { bubbles: true, composed: true, cancelable: true, key, ...o });
  el.dispatchEvent(e);
  return e;
};
const menuDe = (el: Element) => {
  const e = new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true, clientX: 20, clientY: 20 });
  el.dispatchEvent(e);
  return e;
};
const es = (sel: { elegidos: string[] }, esperado: string, paso = ''): true | string =>
  sel.elegidos.join('') === esperado || `${paso} elegidos=${sel.elegidos.join('')} y se esperaba ${esperado}`;

const casos: Record<string, Caso> = {
  'S1 ctrl+clic suma o quita uno': async () => {
    const { sel, fila, host } = montar();
    if (clic(fila('a')).defaultPrevented) return 'un clic sin teclas debe seguir abriendo';
    clic(fila('c'), { ctrlKey: true });
    clic(fila('a'), { metaKey: true });
    if (fila('a').getAttribute('aria-selected') !== 'true' || !fila('a').hasAttribute('data-selected')) return 'la fila no quedó marcada';
    if (host.getAttribute('aria-multiselectable') !== 'true') return 'falta aria-multiselectable';
    clic(fila('c'), { ctrlKey: true });
    return es(sel, 'a');
  },
  'S2 mayús+clic elige el tramo': async () => {
    const { sel, fila } = montar();
    clic(fila('b'), { ctrlKey: true });
    clic(fila('d'), { shiftKey: true });
    return es(sel, 'bcd');
  },
  'S3 pulsación larga con ratón y con dedo': async () => {
    for (const pointerType of ['mouse', 'touch']) {
      const { sel, fila } = montar();
      puntero(fila('b'), 'pointerdown', { pointerType });
      await esperar(600);
      puntero(fila('b'), 'pointerup', { pointerType });
      clic(fila('b'));
      clic(fila('d'));
      const r = es(sel, 'bd', pointerType);
      if (r !== true) return r;
    }
    return true;
  },
  'S4 mover el dedo no elige': async () => {
    const { sel, fila } = montar();
    puntero(fila('a'), 'pointerdown', { pointerType: 'touch' });
    puntero(fila('a'), 'pointermove', { pointerType: 'touch', clientY: 30 });
    await esperar(600);
    return es(sel, '');
  },
  'S5 clic derecho da Seleccionar primero y respeta texto y enlaces': async () => {
    const menus: MenuSeleccion[] = [];
    const { sel, fila } = montar({ menu: (m: MenuSeleccion) => menus.push(m) });
    if (menuDe(fila('a').querySelector('a')!).defaultPrevented) return 'sobre un enlace manda el navegador';
    const rango = document.createRange();
    rango.selectNodeContents(document.querySelector('#fuera')!);
    getSelection()!.addRange(rango);
    if (menuDe(fila('a')).defaultPrevented) return 'con texto marcado manda el navegador';
    getSelection()!.removeAllRanges();
    if (!menuDe(fila('a')).defaultPrevented) return 'no tomó el clic derecho';
    if (menus[0]?.acciones[0]?.id !== 'seleccionar') return 'Seleccionar no es la primera';
    menus[0]!.ejecutar('seleccionar');
    return es(sel, 'a');
  },
  'S6 repintar en vivo conserva lo elegido': async () => {
    const { sel, fila, pintar } = montar();
    sel.elegir(['b', 'd']);
    pintar(['z', 'a', 'b', 'c']);
    await esperar(0);
    if (fila('b').getAttribute('aria-selected') !== 'true') return 'la fila repintada no quedó marcada';
    return es(sel, 'b');
  },
  'S7 teclado: espacio, mayús+flechas, ctrl+A y Escape': async () => {
    const { sel, fila, sombra } = montar();
    fila('b').focus();
    tecla(fila('b'), ' ');
    tecla(fila('b'), 'ArrowDown', { shiftKey: true });
    if (sombra.activeElement !== fila('c')) return 'el foco no siguió al tramo';
    let r = es(sel, 'bc', 'tramo');
    if (r !== true) return r;
    tecla(fila('c'), 'a', { ctrlKey: true });
    r = es(sel, 'abcde', 'ctrl+A');
    if (r !== true) return r;
    tecla(fila('c'), 'Escape');
    return es(sel, '', 'Escape');
  },
  'S8 el botón de dentro no elige': async () => {
    const { sel, fila } = montar();
    const boton = fila('a').querySelector('button')!;
    clic(boton, { ctrlKey: true });
    puntero(boton, 'pointerdown');
    await esperar(600);
    return es(sel, '');
  },
  'S9 Escape y clic fuera sueltan; la barra no': async () => {
    const { sel } = montar();
    sel.elegir(['a']);
    clic(document.querySelector('#accion')!);
    let r = es(sel, 'a', 'barra');
    if (r !== true) return r;
    clic(document.querySelector('#fuera')!);
    r = es(sel, '', 'fuera');
    if (r !== true) return r;
    sel.elegir('a');
    tecla(document.body, 'Escape');
    return es(sel, '', 'Escape');
  },
};

(globalThis as { __casos?: Record<string, Caso> }).__casos = casos;
