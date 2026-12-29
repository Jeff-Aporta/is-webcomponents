// @contexto INDICE.md · agents/tests/README.md
// componente.ts — casos en página de `core/componente.ts`: la clase base con `props`, la plantilla `html` que devuelve
// un fragmento, `crearNodo` y los avisos de props y atributos que nadie declara.
// Lo corre agents/tests/navegador/componente.test.ts; cada caso devuelve `true` o el motivo del fallo.
import { define } from '@jeff-aporta/iswc-base/core/iswc-element.js';
import {
  Componente, html, instalarVigilanciaAtributos, raw, registrarClaves, revisarProps,
} from '@jeff-aporta/iswc-base/core/componente.js';
import { crearNodo } from '@jeff-aporta/iswc-base/core/dom.js';

type PropsUno = { titulo: string; lista: number[]; nota?: string };

const espera = () => new Promise((r) => setTimeout(r, 0));
const fallo = (msg: string, ...vals: unknown[]) => `${msg} ${vals.map((v) => JSON.stringify(v)).join(' ')}`;

class CmpUno extends Componente<PropsUno> {
  static override tag = 'cmpa-uno';
  static override css = ':host { display: block }';
  static override observed = ['color'];
  pintados = 0;
  parciales = 0;
  protected override inicial(): PropsUno { return { titulo: 'inicial', lista: [] }; }
  protected override pintar(root: ShadowRoot, props: PropsUno): void {
    this.pintados++;
    root.append(html`<p>${props.titulo}</p>`);
  }
  protected override parcial(props: PropsUno, previos: PropsUno): boolean {
    if (props.nota === previos.nota) return false;
    this.parciales++;
    return true;
  }
}

define(CmpUno);

/** Corre `accion` y devuelve lo que salió por `console.warn`. */
async function avisosDe(accion: () => void): Promise<string[]> {
  const avisos: string[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => void avisos.push(args.join(' '));
  try {
    accion();
    await espera();
  } finally {
    console.warn = original;
  }
  return avisos;
}

const enCaja = (contenido: Node): HTMLElement => {
  const caja = document.createElement('div');
  caja.append(contenido);
  return caja;
};

(globalThis as Record<string, unknown>).__casos = {
  'html: escapa los textos y deja pasar raw'() {
    const caja = enCaja(html`<p title="${'"a"'}">${'<b>x</b>'}</p>${raw('<i>y</i>')}`);
    if (caja.querySelector('b')) return 'un texto entró como HTML';
    if (caja.querySelector('p')!.title !== '"a"') return fallo('atributo', caja.innerHTML);
    return caja.querySelector('i')?.textContent === 'y' || 'raw no entró como HTML';
  },

  'html: monta nodos y arreglos, y omite null, false y true'() {
    const nodo = document.createElement('u');
    const caja = enCaja(html`${nodo}${['a', null, html`<s>b</s>`]}${null}${false}${true}${0}`);
    if (caja.firstElementChild !== nodo) return 'el nodo no es el mismo';
    return caja.innerHTML === '<u></u>a<s>b</s>0' || fallo('contenido', caja.innerHTML);
  },

  'html: on<evento>= escucha y ?attr= pone o quita'() {
    let clics = 0;
    const caja = enCaja(html`<button onclick=${() => clics++} oniswc-x=${() => clics++} ?disabled=${false} ?hidden=${true}></button>`);
    const boton = caja.querySelector('button')!;
    boton.click();
    boton.dispatchEvent(new CustomEvent('iswc-x'));
    if (clics !== 2) return fallo('eventos', clics);
    return caja.innerHTML === '<button hidden=""></button>' || fallo('atributos', caja.innerHTML);
  },

  'crearNodo: atributos, eventos e hijos'() {
    let clics = 0;
    const n = crearNodo('button', { type: 'button', disabled: false, hidden: true, title: null, onclick: () => clics++ }, 'a', null, crearNodo('b', {}, 'c'));
    n.click();
    if (clics !== 1) return 'no escuchó';
    return n.outerHTML === '<button type="button" hidden="">a<b>c</b></button>' || fallo('nodo', n.outerHTML);
  },

  'Componente: pinta al conectar, mezcla props y no repinta lo idéntico'() {
    const c = document.createElement('cmpa-uno') as CmpUno;
    c.props = { titulo: 'antes' };
    if (c.pintados !== 0) return 'pintó sin conectar';
    document.body.append(c);
    if (c.pintados !== 1 || c.shadowRoot!.textContent !== 'antes') return fallo('al conectar', c.pintados, c.shadowRoot!.textContent);
    c.props = { lista: [1, 2] };
    if (c.pintados !== 2 || c.props.titulo !== 'antes') return fallo('no mezcló', c.pintados, c.props);
    c.props = { titulo: 'antes', lista: [1, 2] };
    c.props = null;
    if (c.pintados !== 2) return fallo('repintó lo idéntico', c.pintados);
    if (c.shadowRoot!.querySelectorAll('p').length !== 1) return 'el repintado acumuló contenido';
    c.remove();
    return true;
  },

  'Componente: parcial evita el repintado completo'() {
    const c = document.createElement('cmpa-uno') as CmpUno;
    document.body.append(c);
    c.props = { nota: 'n' };
    const r = c.pintados === 1 && c.parciales === 1 && c.props.nota === 'n';
    c.remove();
    return r || fallo('pintados y parciales', c.pintados, c.parciales);
  },

  'Componente: rescata las props asignadas antes de definir el tag'() {
    const c = document.createElement('cmpa-tarde') as HTMLElement & { props: unknown };
    c.props = { titulo: 'temprana' };
    document.body.append(c);
    class CmpTarde extends CmpUno { static override tag = 'cmpa-tarde'; }
    define(CmpTarde);
    const texto = c.shadowRoot?.textContent;
    c.props = { titulo: 'después' };
    const luego = c.shadowRoot?.textContent;
    c.remove();
    return (texto === 'temprana' && luego === 'después') || fallo('textos', texto, luego);
  },

  async 'revisarProps: avisa la clave que el esquema no declara'() {
    registrarClaves('cmpa-uno', { shape: { titulo: 1, lista: 1, nota: 1 } });
    const c = document.createElement('cmpa-uno') as CmpUno;
    const avisos = await avisosDe(() => {
      c.props = { titulo: 'x', otra: 1 } as Partial<PropsUno>;
      revisarProps('cmpa-sin-registro', { otra: 1 });
      revisarProps('cmpa-uno', null);
    });
    return JSON.stringify(avisos) === JSON.stringify(['[cmpa-uno] prop no identificada: "otra"']) || fallo('avisos', avisos);
  },

  async 'vigilancia: cada prefijo avisa, aunque lo instalen plugins distintos'() {
    class CmpOtro extends Componente { static override tag = 'cmpb-dos'; }
    define(CmpOtro);
    instalarVigilanciaAtributos('cmpa');
    instalarVigilanciaAtributos('cmpb');
    instalarVigilanciaAtributos('cmpa');
    const caja = document.createElement('div');
    const avisos = await avisosDe(() => {
      document.body.append(caja);
      caja.innerHTML = '<cmpa-uno color="x" class="y" data-z="1" aria-label="w" raro="1"></cmpa-uno><cmpb-dos raro="2"></cmpb-dos><p raro="3"></p>';
    });
    caja.remove();
    const esperados = ['[cmpa-uno] atributo no identificado: "raro"', '[cmpb-dos] atributo no identificado: "raro"'];
    return JSON.stringify(avisos) === JSON.stringify(esperados) || fallo('avisos', avisos);
  },
};
