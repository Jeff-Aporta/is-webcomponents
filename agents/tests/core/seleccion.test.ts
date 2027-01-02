// @contexto INDICE.md · agents/tests/README.md
// seleccion.test.ts — la utilidad común de selección (core/seleccion.ts), casos S1 a S9 del plan de selección común,
// con un DOM de mentira (solo atributos, árbol y eventos): no necesita navegador. Los mismos casos con gestos reales
// están en agents/tests/navegador/seleccion.test.ts.
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { accionesPara, idPorNodo, seleccion } from '../../../src/core/seleccion.ts';
import { AccionSeleccionSchema, OpcionesSeleccionSchema, type MenuSeleccion } from '../../../src/core/seleccion.schemas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

type Oyente = { tipo: string; hacer: (e: Falso) => void; captura: boolean; señal?: AbortSignal };
type Falso = Record<string, unknown> & { defaultPrevented: boolean; parado: boolean };

/** Un elemento de mentira: árbol, atributos y oyentes. `matches` entiende tag, .clase y [atributo="valor"]. */
class Nodo {
  attrs = new Map<string, string>();
  hijos: Nodo[] = [];
  parentNode: Nodo | null = null;
  oyentes: Oyente[] = [];
  foco = false;
  constructor(readonly tag: string, attrs: Record<string, string> = {}) {
    for (const [k, v] of Object.entries(attrs)) this.attrs.set(k, v);
  }
  agregar<T extends Nodo>(hijo: T): T { hijo.parentNode = this; this.hijos.push(hijo); return hijo; }
  getAttribute(n: string) { return this.attrs.get(n) ?? null; }
  hasAttribute(n: string) { return this.attrs.has(n); }
  setAttribute(n: string, v: string) { this.attrs.set(n, v); }
  removeAttribute(n: string) { this.attrs.delete(n); }
  toggleAttribute(n: string, si: boolean) { if (si) this.attrs.set(n, ''); else this.attrs.delete(n); }
  focus() { this.foco = true; }
  matches(selector: string): boolean {
    return selector.split(',').some((uno) => {
      const m = uno.replace(/:not\([^)]*\)/g, '').match(/^([a-z0-9-]*)(\.[a-z0-9-]+)?(\[([a-z-]+)(="([^"]*)")?\])?$/i);
      if (!m) return false;
      const [, tag, clase, , attr, , valor] = m;
      if (tag && tag !== this.tag) return false;
      if (clase && !(this.attrs.get('class') ?? '').split(' ').includes(clase.slice(1))) return false;
      return !attr || (this.attrs.has(attr) && (valor === undefined || this.attrs.get(attr) === valor));
    });
  }
  querySelectorAll(selector: string): Nodo[] {
    return this.hijos.flatMap((h) => [...(h.matches(selector) ? [h] : []), ...h.querySelectorAll(selector)]);
  }
  addEventListener(tipo: string, hacer: (e: Falso) => void, o: { capture?: boolean; signal?: AbortSignal } = {}) {
    this.oyentes.push({ tipo, hacer, captura: !!o.capture, señal: o.signal });
  }
  dispatchEvent(e: Event) {
    emitir(this, e.type, { detail: (e as CustomEvent).detail });
    return true;
  }
}

/** Reparte un evento como el navegador: captura de arriba abajo y burbuja de abajo arriba. */
function emitir(blanco: Nodo, tipo: string, datos: Record<string, unknown> = {}): Falso {
  const camino: Nodo[] = [];
  for (let n: Nodo | null = blanco; n; n = n.parentNode) camino.push(n);
  const e = {
    type: tipo, button: 0, clientX: 10, clientY: 10, pointerType: 'mouse', ctrlKey: false, metaKey: false, shiftKey: false, key: '',
    defaultPrevented: false, parado: false, ...datos,
    composedPath: () => camino,
    preventDefault() { e.defaultPrevented = true; },
    stopPropagation() { e.parado = true; },
  } as Falso;
  const pasar = (n: Nodo, captura: boolean) => {
    if (e.parado) return;
    for (const o of n.oyentes) if (o.tipo === tipo && o.captura === captura && !o.señal?.aborted) o.hacer(e);
  };
  for (const n of [...camino].reverse()) pasar(n, true);
  for (const n of camino) pasar(n, false);
  return e;
}

const pagina = new Nodo('html') as Nodo & { body: Nodo; documentElement: Nodo };
pagina.body = pagina.agregar(new Nodo('body'));
pagina.documentElement = pagina;
Object.assign(globalThis, { document: pagina, Element: Nodo, ShadowRoot: class {} });

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Una lista de cinco filas, cada una con un botón dentro, y la selección puesta encima. */
function montar(extra: Record<string, unknown> = {}) {
  pagina.body.hijos = [];
  pagina.oyentes = [];
  const host = pagina.body.agregar(new Nodo('div'));
  const fuera = pagina.body.agregar(new Nodo('p'));
  const filas = ['a', 'b', 'c', 'd', 'e'].map((id) => host.agregar(new Nodo('div', { class: 'fila', 'data-id': id })));
  const botones = filas.map((f) => f.agregar(new Nodo('button')));
  const avisos: string[][] = [];
  const acciones: unknown[] = [];
  host.addEventListener('iswc-seleccion-accion', (e) => acciones.push(e.detail));
  const sel = seleccion(host as unknown as HTMLElement, {
    items: '.fila',
    idDe: (el) => el.getAttribute('data-id')!,
    alCambiar: (ids) => avisos.push(ids),
    ...extra,
  });
  const marcadas = () => filas.filter((f) => f.getAttribute('aria-selected') === 'true').map((f) => f.getAttribute('data-id'));
  return { host, fuera, filas, botones, sel, avisos, acciones, marcadas };
}

test('seleccion S1: ctrl/cmd + clic suma o quita uno', () => {
  const { filas, sel, marcadas, host, avisos } = montar();
  assert.equal(emitir(filas[0]!, 'click').defaultPrevented, false, 'un clic sin teclas hace lo de siempre');
  assert.deepEqual(sel.elegidos, []);
  emitir(filas[2]!, 'click', { ctrlKey: true });
  emitir(filas[0]!, 'click', { metaKey: true });
  assert.deepEqual(sel.elegidos, ['a', 'c'], 'en el orden de la lista');
  assert.deepEqual(marcadas(), ['a', 'c']);
  assert.equal(filas[0]!.hasAttribute('data-selected'), true);
  assert.equal(host.getAttribute('aria-multiselectable'), 'true');
  emitir(filas[2]!, 'click', { ctrlKey: true });
  assert.deepEqual(sel.elegidos, ['a']);
  assert.deepEqual(avisos.at(-1), ['a']);
  const e = emitir(filas[3]!, 'click');
  assert.equal(e.defaultPrevented, true, 'con algo elegido el clic ya no abre');
  assert.deepEqual(sel.elegidos, ['a', 'd']);
});

test('seleccion S2: mayús + clic elige el tramo desde el último', () => {
  const { filas, sel } = montar();
  emitir(filas[1]!, 'click', { ctrlKey: true });
  emitir(filas[3]!, 'click', { shiftKey: true });
  assert.deepEqual(sel.elegidos, ['b', 'c', 'd']);
  emitir(filas[0]!, 'click', { shiftKey: true });
  assert.deepEqual(sel.elegidos, ['a', 'b', 'c', 'd']);
});

test('seleccion S3: mantener pulsado elige, con el dedo y con el ratón, y desde ahí cada toque suma', async () => {
  for (const pointerType of ['mouse', 'touch']) {
    const { filas, sel } = montar();
    emitir(filas[1]!, 'pointerdown', { pointerType });
    await esperar(200);
    assert.deepEqual(sel.elegidos, [], 'antes de tiempo no');
    await esperar(350);
    assert.deepEqual(sel.elegidos, ['b'], pointerType);
    emitir(filas[1]!, 'pointerup', { pointerType });
    assert.equal(emitir(filas[1]!, 'click').defaultPrevented, true, 'el clic que cierra el gesto no hace nada más');
    assert.deepEqual(sel.elegidos, ['b']);
    emitir(filas[3]!, 'pointerdown', { pointerType });
    emitir(filas[3]!, 'pointerup', { pointerType });
    emitir(filas[3]!, 'click');
    assert.deepEqual(sel.elegidos, ['b', 'd']);
  }
});

test('seleccion S4: mover más de 8 px, arrastrar o desplazar no elige', async () => {
  const { filas, sel } = montar();
  emitir(filas[0]!, 'pointerdown', { pointerType: 'touch' });
  emitir(filas[0]!, 'pointermove', { clientY: 19 });
  emitir(filas[1]!, 'pointerdown');
  emitir(filas[1]!, 'dragstart');
  await esperar(550);
  assert.deepEqual(sel.elegidos, []);
  emitir(filas[2]!, 'pointerdown');
  emitir(filas[2]!, 'scroll');
  await esperar(550);
  assert.deepEqual(sel.elegidos, []);
  emitir(filas[3]!, 'pointerdown', { pointerType: 'touch' });
  emitir(filas[3]!, 'pointermove', { clientY: 17 });
  await esperar(550);
  assert.deepEqual(sel.elegidos, ['d'], 'dentro de la holgura sí cuenta');
});

test('seleccion S5: clic derecho da el menú con «Seleccionar» primero y las acciones que aplican', () => {
  const menus: MenuSeleccion[] = [];
  const { filas, sel, acciones } = montar({
    menu: (m: MenuSeleccion) => menus.push(m),
    acciones: [
      { id: 'abrir', titulo: 'Abrir', icono: 'mdi:open-in-new', maximo: 1 },
      { id: 'unir', titulo: 'Unir', icono: 'mdi:merge', minimo: 2 },
    ],
  });
  assert.equal(emitir(filas[0]!, 'contextmenu').defaultPrevented, true);
  assert.deepEqual(menus[0]!.acciones.map((a) => a.id), ['seleccionar', 'abrir']);
  assert.equal(menus[0]!.acciones[0]!.titulo, 'Seleccionar');
  menus[0]!.ejecutar('seleccionar');
  assert.deepEqual(sel.elegidos, ['a']);
  sel.elegir('b');
  emitir(filas[1]!, 'contextmenu');
  assert.deepEqual(menus[1]!.acciones.map((a) => a.id), ['quitar', 'unir']);
  menus[1]!.ejecutar('unir');
  assert.deepEqual(acciones, [{ accion: 'unir', ids: ['a', 'b'] }]);
  menus[1]!.ejecutar('quitar');
  assert.deepEqual(sel.elegidos, ['a']);
});

test('seleccion S5b: con texto marcado, sobre un enlace o sin menú propio, manda el navegador', () => {
  const menus: MenuSeleccion[] = [];
  const { filas } = montar({ menu: (m: MenuSeleccion) => menus.push(m) });
  const enlace = filas[0]!.agregar(new Nodo('a', { href: '#x' }));
  assert.equal(emitir(enlace, 'contextmenu').defaultPrevented, false);
  Object.assign(globalThis, { getSelection: () => 'texto marcado' });
  try {
    assert.equal(emitir(filas[1]!, 'contextmenu').defaultPrevented, false);
  } finally {
    Object.assign(globalThis, { getSelection: () => '' });
  }
  assert.equal(emitir(filas[1]!, 'contextmenu').defaultPrevented, true);
  assert.equal(menus.length, 1);
  const sinMenu = montar();
  assert.equal(emitir(sinMenu.filas[0]!, 'contextmenu').defaultPrevented, false);
  emitir(sinMenu.filas[0]!, 'click', { ctrlKey: true });
  assert.deepEqual(sinMenu.sel.elegidos, ['a']);
});

test('seleccion S6: repintar conserva lo elegido por id y suelta lo que ya no existe', () => {
  const { host, filas, sel, avisos } = montar();
  sel.elegir(['b', 'd']);
  host.hijos = [];
  const nuevas = ['z', 'a', 'b', 'c'].map((id) => host.agregar(new Nodo('div', { class: 'fila', 'data-id': id })));
  sel.actualizar();
  assert.deepEqual(sel.elegidos, ['b']);
  assert.deepEqual(avisos.at(-1), ['b']);
  assert.equal(nuevas[2]!.getAttribute('aria-selected'), 'true');
  assert.equal(nuevas[0]!.getAttribute('aria-selected'), 'false');
  assert.equal(filas.length, 5);
});

test('seleccion S6b: en una lista virtual manda `ids`, no lo que está pintado', () => {
  const { sel, host } = montar({ ids: () => ['a', 'b', 'c', 'd', 'e', 'f', 'g'] });
  sel.elegir(['g', 'a']);
  host.hijos = [];
  sel.actualizar();
  assert.deepEqual(sel.elegidos, ['a', 'g']);
});

test('seleccion S7: espacio, mayús+flechas, ctrl+A y Escape hacen lo mismo con teclado', () => {
  const { filas, sel } = montar();
  assert.equal(filas[0]!.getAttribute('tabindex'), '0', 'cada fila puede recibir el foco');
  assert.equal(emitir(filas[1]!, 'keydown', { key: ' ' }).defaultPrevented, true);
  assert.deepEqual(sel.elegidos, ['b']);
  emitir(filas[1]!, 'keydown', { key: 'ArrowDown', shiftKey: true });
  emitir(filas[2]!, 'keydown', { key: 'ArrowDown', shiftKey: true });
  assert.deepEqual(sel.elegidos, ['b', 'c', 'd']);
  assert.equal(filas[3]!.foco, true, 'el foco sigue al tramo');
  emitir(filas[3]!, 'keydown', { key: 'ArrowUp', shiftKey: true });
  assert.deepEqual(sel.elegidos, ['b', 'c'], 'el tramo se encoge');
  assert.equal(emitir(filas[2]!, 'keydown', { key: 'a', ctrlKey: true }).defaultPrevented, true);
  assert.deepEqual(sel.elegidos, ['a', 'b', 'c', 'd', 'e']);
  assert.equal(emitir(filas[2]!, 'keydown', { key: 'Escape' }).defaultPrevented, true);
  assert.deepEqual(sel.elegidos, []);
  assert.equal(emitir(filas[2]!, 'keydown', { key: 'Escape' }).defaultPrevented, false, 'sin nada elegido, Escape es de otro');
});

test('seleccion S8: el botón de dentro no elige y conserva su uso', async () => {
  const { filas, botones, sel } = montar();
  assert.equal(emitir(botones[0]!, 'click', { ctrlKey: true }).defaultPrevented, false);
  emitir(botones[0]!, 'pointerdown');
  await esperar(550);
  assert.deepEqual(sel.elegidos, []);
  emitir(filas[0]!, 'click', { ctrlKey: true });
  assert.equal(emitir(botones[1]!, 'click').defaultPrevented, false);
  assert.equal(emitir(botones[1]!, 'keydown', { key: ' ' }).defaultPrevented, false);
  assert.deepEqual(sel.elegidos, ['a']);
});

test('seleccion S9: Escape y el clic fuera sueltan; la barra y los diálogos no', () => {
  const { host, fuera, sel } = montar();
  const barra = pagina.body.agregar(new Nodo('iswc-batch-bar'));
  sel.elegir(['a', 'b']);
  emitir(barra, 'click');
  assert.deepEqual(sel.elegidos, ['a', 'b']);
  emitir(barra, 'keydown', { key: 'Escape' });
  assert.deepEqual(sel.elegidos, [], 'Escape desde la barra');
  sel.elegir('a');
  emitir(fuera, 'click');
  assert.deepEqual(sel.elegidos, [], 'clic fuera');
  sel.elegir('a');
  emitir(host, 'click');
  assert.deepEqual(sel.elegidos, [], 'clic en el fondo de la lista');
  sel.elegir('a');
  emitir(pagina.body, 'keydown', { key: 'Escape' });
  assert.deepEqual(sel.elegidos, [], 'Escape con el foco en la página');
});

test('seleccion: donde el clic elige, deja solo ese; con ctrl, mayús o tras mantener pulsado, suma', async () => {
  const { filas, sel, avisos } = montar({ clic: 'elige' });
  assert.equal(emitir(filas[0]!, 'click').defaultPrevented, false, 'la lista recibe su clic');
  emitir(filas[2]!, 'click');
  assert.deepEqual(sel.elegidos, ['c'], 'el segundo sustituye al primero');
  assert.deepEqual(avisos, [['a'], ['c']], 'un aviso por clic');
  const conCtrl = emitir(filas[3]!, 'click', { ctrlKey: true });
  assert.equal(conCtrl.parado, false, 'con ctrl también la recibe');
  assert.deepEqual(sel.elegidos, ['c', 'd']);
  emitir(filas[0]!, 'click');
  assert.deepEqual(sel.elegidos, ['a']);
  emitir(filas[1]!, 'pointerdown', { pointerType: 'touch' });
  await esperar(500);
  emitir(filas[1]!, 'pointerup', { pointerType: 'touch' });
  emitir(filas[1]!, 'click');
  emitir(filas[4]!, 'click');
  assert.deepEqual(sel.elegidos, ['a', 'b', 'e'], 'tras mantener pulsado, cada toque suma');
  sel.soltar();
  emitir(filas[4]!, 'click');
  emitir(filas[0]!, 'click');
  assert.deepEqual(sel.elegidos, ['a'], 'al soltar vuelve a sustituir');
});

test('seleccion: donde el clic es libre, ni elige ni suma', () => {
  const { filas, sel } = montar({ clic: 'libre' });
  emitir(filas[0]!, 'click');
  assert.deepEqual(sel.elegidos, []);
  emitir(filas[1]!, 'click', { ctrlKey: true });
  assert.equal(emitir(filas[0]!, 'click').defaultPrevented, false);
  assert.deepEqual(sel.elegidos, ['b']);
});

test('seleccion: una lista controlada pone su pintura, su teclado y cuándo suelta', () => {
  const { host, fuera, filas, sel, avisos, marcadas } = montar({ controlada: true, clic: 'libre', ids: () => ['a', 'b', 'c', 'd', 'e', 'f'] });
  sel.fijar(['b', 'f']);
  assert.deepEqual(avisos, [], '`fijar` no avisa');
  emitir(filas[2]!, 'click', { ctrlKey: true });
  assert.deepEqual(avisos, [['b', 'c', 'f']], 'parte de lo que fijó la lista');
  emitir(fuera, 'click');
  emitir(host, 'click');
  emitir(filas[2]!, 'keydown', { key: 'Escape' });
  emitir(filas[2]!, 'keydown', { key: ' ' });
  assert.deepEqual(sel.elegidos, ['b', 'c', 'f']);
  const conTeclado = montar({ controlada: true, teclado: true });
  emitir(conTeclado.filas[1]!, 'keydown', { key: ' ' });
  assert.equal(emitir(conTeclado.filas[1]!, 'keydown', { key: 'Escape' }).defaultPrevented, false, 'Escape sigue siendo de quien contiene la lista');
  assert.deepEqual(conTeclado.sel.elegidos, ['b']);
  assert.deepEqual(marcadas(), []);
  assert.equal(filas[0]!.hasAttribute('tabindex') || host.hasAttribute('aria-multiselectable'), false);
});

test('seleccion: el tramo solo pasa por el recorrido, y la tecla de «todos» se puede cambiar', () => {
  const { filas, sel } = montar({ recorrido: () => ['a', 'b', 'e'], teclaTodos: 'e' });
  emitir(filas[0]!, 'click', { ctrlKey: true });
  emitir(filas[4]!, 'click', { shiftKey: true });
  assert.deepEqual(sel.elegidos, ['a', 'b', 'e'], 'lo plegado no entra');
  sel.soltar();
  emitir(filas[0]!, 'keydown', { key: 'a', ctrlKey: true });
  assert.deepEqual(sel.elegidos, []);
  emitir(filas[0]!, 'keydown', { key: 'E', ctrlKey: true });
  assert.deepEqual(sel.elegidos, ['a', 'b', 'c', 'd', 'e']);
});

test('seleccion: un elemento sin id propio recibe uno estable', () => {
  const idDe = idPorNodo();
  const [uno, otro] = [new Nodo('p'), new Nodo('p')] as unknown as Element[];
  assert.equal(idDe(uno!), idDe(uno!));
  assert.notEqual(idDe(uno!), idDe(otro!));
});

test('seleccion: los modos «uno» y «ninguno», y desconectar limpia', () => {
  const uno = montar({ modo: 'uno' });
  emitir(uno.filas[0]!, 'click', { ctrlKey: true });
  emitir(uno.filas[2]!, 'click', { shiftKey: true });
  assert.deepEqual(uno.sel.elegidos, ['c']);
  uno.sel.todos();
  assert.deepEqual(uno.sel.elegidos, ['c']);
  const ninguno = montar({ modo: 'ninguno' });
  emitir(ninguno.filas[0]!, 'click', { ctrlKey: true });
  ninguno.sel.elegir('a');
  assert.deepEqual(ninguno.sel.elegidos, []);
  assert.equal(ninguno.filas[0]!.hasAttribute('aria-selected'), false);
  const { sel, filas, host } = montar();
  sel.elegir('a');
  sel.desconectar();
  assert.equal(filas[0]!.hasAttribute('aria-selected'), false);
  assert.equal(host.hasAttribute('aria-multiselectable'), false);
  emitir(filas[1]!, 'click', { ctrlKey: true });
  assert.deepEqual(sel.elegidos, []);
});

test('seleccion: el esquema rechaza opciones y acciones mal formadas', () => {
  assert.equal(OpcionesSeleccionSchema.safeParse({ items: '.fila' }).success, false, 'falta idDe');
  assert.equal(AccionSeleccionSchema.safeParse({ id: 'x', titulo: 'X', icono: '', minimo: 3, maximo: 2 }).success, false);
  const acciones = [{ id: 'x', titulo: 'X', icono: '', minimo: 2, maximo: 3 }];
  assert.deepEqual([1, 2, 3, 4].map((n) => accionesPara(acciones, n).length), [0, 1, 1, 0]);
});

export default lista();
