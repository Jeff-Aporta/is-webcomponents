// @contexto INDICE.md · tests/_shared/README.md
// opciones-adaptativo.ts — casos en página de `<iswc-opciones>`: la superficie que elige según el
// ancho, el backdrop del drawer y del modal, `confirmar()` (true/false) y el teclado.
// Lo corre tests/navegador/opciones-adaptativo.test.ts en Edge headless; cada caso devuelve `true` o el motivo del fallo.

// Import dinámico a propósito (ver textos-f8.ts): un `import '…'` de efecto puro sobre `src/` podría descartarse.
await Promise.all([
  import('@jeff-aporta/iswc-base/components/actions/button.js'),
  import('@jeff-aporta/iswc-base/components/actions/opciones.js'),
  import('@jeff-aporta/iswc-base/components/media/icon.js'),
]);

const { confirmar } = await import('@jeff-aporta/iswc-base/components/actions/opciones.js');

type OpcionesEl = HTMLElement & {
  open: boolean;
  modo: string;
  modoEfectivo: string;
  value: string;
  show(): void;
  hide(): void;
};

const espera = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const fallo = (msg: string, ...vals: unknown[]) => `${msg} ${vals.map((v) => JSON.stringify(v)).join(' ')}`;

/** Elemento con el foco, atravesando shadow roots. */
function enfocado(): Element | null {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}

/** Pulsa `key` sobre el elemento con el foco (keydown compuesto y cancelable, como el del teclado). */
function tecla(key: string): void {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true });
  (enfocado() ?? document.body).dispatchEvent(e);
}

/** El ancho que ve el componente: se falsea `matchMedia` para poder probar las dos ramas. */
const matchMediaOriginal = window.matchMedia.bind(window);

function conAncho(estrecho: boolean): () => void {
  window.matchMedia = ((query: string) => {
    if (query.includes('max-width')) {
      return {
        matches: estrecho,
        media: query,
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false,
      } as unknown as MediaQueryList;
    }
    return matchMediaOriginal(query);
  }) as typeof window.matchMedia;
  return () => {
    window.matchMedia = matchMediaOriginal;
  };
}

/** Monta un disparador y un `<iswc-opciones>` con dos opciones. */
function montar(atributos: Record<string, string> = {}): {
  el: OpcionesEl;
  disparador: HTMLButtonElement;
  quitar: () => void;
} {
  const disparador = document.createElement('button');
  disparador.textContent = 'abrir';
  disparador.id = `disparador-${Math.random().toString(36).slice(2, 8)}`;
  const el = document.createElement('iswc-opciones') as OpcionesEl;
  el.setAttribute('for', disparador.id);
  el.setAttribute('label', 'Acciones');
  for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
  el.innerHTML =
    '<iswc-opcion value="editar" icon="mdi:pencil">Editar</iswc-opcion>' +
    '<iswc-opcion value="compartir" icon="mdi:share-variant">Compartir</iswc-opcion>' +
    '<iswc-opcion value="borrar" icon="mdi:delete" tono="peligro">Borrar</iswc-opcion>';
  document.body.append(disparador, el);
  return { el, disparador, quitar: () => { disparador.remove(); el.remove(); } };
}

/** El panel y el velo del componente. */
function piezas(el: OpcionesEl): { panel: HTMLElement; velo: HTMLElement; asa: HTMLElement; lista: HTMLElement } {
  const sombra = el.shadowRoot!;
  return {
    panel: sombra.querySelector<HTMLElement>('.panel')!,
    velo: sombra.querySelector<HTMLElement>('.backdrop')!,
    asa: sombra.querySelector<HTMLElement>('.handle')!,
    lista: sombra.querySelector<HTMLElement>('.lista')!,
  };
}

(globalThis as Record<string, unknown>).__casos = {
  async 'auto en ancho: desplegable anclado al disparador, sin velo'() {
    const restaurar = conAncho(false);
    try {
      const { el, disparador, quitar } = montar();
      disparador.click();
      await espera();
      if (!el.open) return 'no se abrió';
      if (el.dataset.modo !== 'dropdown') return fallo('modo', el.dataset.modo);
      const { velo, panel, lista } = piezas(el);
      if (!velo.hidden) return 'el desplegable no debe llevar velo';
      if (panel.hidden) return 'el panel sigue oculto';
      if (lista.getAttribute('role') !== 'menu') return 'la lista no es un menu';
      if (disparador.getAttribute('aria-haspopup') !== 'menu') return fallo('aria-haspopup', disparador.getAttribute('aria-haspopup'));
      if (disparador.getAttribute('aria-expanded') !== 'true') return 'aria-expanded no es true';
      quitar();
      return true;
    } finally {
      restaurar();
    }
  },

  async 'auto en estrecho: hoja inferior con asa y velo'() {
    const restaurar = conAncho(true);
    try {
      const { el, disparador, quitar } = montar();
      disparador.click();
      await espera();
      if (el.dataset.modo !== 'drawer') return fallo('modo', el.dataset.modo);
      const { velo, asa, panel } = piezas(el);
      if (velo.hidden) return 'la hoja inferior debe llevar velo';
      if (asa.hidden) return 'la hoja inferior debe llevar asa';
      if (panel.getAttribute('role') !== 'dialog') return fallo('role', panel.getAttribute('role'));
      if (panel.getAttribute('aria-modal') !== 'true') return 'falta aria-modal';
      if (!panel.getAttribute('aria-label')) return 'falta el nombre accesible';
      quitar();
      return true;
    } finally {
      restaurar();
    }
  },

  async 'modo="modal": panel centrado con velo'() {
    const { el, disparador, quitar } = montar({ modo: 'modal' });
    disparador.click();
    await espera();
    if (el.dataset.modo !== 'modal') return fallo('modo', el.dataset.modo);
    const { velo, panel } = piezas(el);
    if (velo.hidden) return 'el modal debe llevar velo';
    if (panel.getAttribute('role') !== 'dialog') return fallo('role', panel.getAttribute('role'));
    if (disparador.getAttribute('aria-haspopup') !== 'dialog') return fallo('aria-haspopup', disparador.getAttribute('aria-haspopup'));
    quitar();
    return true;
  },

  async 'no-backdrop: sin velo'() {
    const { el, disparador, quitar } = montar({ modo: 'modal', 'no-backdrop': '' });
    disparador.click();
    await espera();
    if (el.dataset.modo !== 'modal') return fallo('modo', el.dataset.modo);
    const { velo } = piezas(el);
    if (!velo.hidden) return 'no-backdrop tiene que quitar el velo';
    quitar();
    return true;
  },

  async 'iswc-elegir: detail.value con el valor de la opción elegida'() {
    const { el, disparador, quitar } = montar();
    let valor = '';
    el.addEventListener('iswc-elegir', (e) => { valor = (e as CustomEvent<{ value?: string }>).detail?.value ?? ''; });
    disparador.click();
    await espera();
    const opciones = el.shadowRoot!.querySelectorAll<HTMLElement>('button[data-opcion]');
    if (opciones.length !== 3) return fallo('numero de opciones', opciones.length);
    opciones[1]!.click();
    await espera();
    if (valor !== 'compartir') return fallo('valor', valor);
    if (el.value !== 'compartir') return fallo('value', el.value);
    if (el.open) return 'el panel no se cerró al elegir';
    quitar();
    return true;
  },

  async 'teclado: las flechas recorren las opciones y Escape cierra con el foco en el disparador'() {
    const { el, disparador, quitar } = montar();
    disparador.focus();
    disparador.click();
    await espera();
    const opciones = el.shadowRoot!.querySelectorAll<HTMLElement>('button[data-opcion]');
    if (opciones.length !== 3) return fallo('numero de opciones', opciones.length);
    if (enfocado() !== opciones[0]) return fallo('foco inicial', (enfocado() as HTMLElement | null)?.textContent);
    tecla('ArrowDown');
    if (enfocado() !== opciones[1]) return fallo('foco tras ArrowDown', (enfocado() as HTMLElement | null)?.textContent);
    tecla('End');
    if (enfocado() !== opciones[2]) return 'End no fue a la ultima opcion';
    tecla('Home');
    if (enfocado() !== opciones[0]) return 'Home no fue a la primera opcion';
    tecla('Escape');
    await espera();
    if (el.open) return 'Escape no cerró el panel';
    if (enfocado() !== disparador) return fallo('el foco no volvió al disparador', (enfocado() as HTMLElement | null)?.tagName);
    quitar();
    return true;
  },

  async 'confirmar(): el botón de aceptar resuelve true'() {
    const p = confirmar({ titulo: '¿Borrar?', mensaje: 'No se puede deshacer.', tono: 'peligro' });
    await espera();
    const panel = document.querySelector('iswc-opciones') as OpcionesEl | null;
    if (!panel) return 'no se creó el panel';
    if (panel.dataset.modo !== 'modal' && panel.dataset.modo !== 'drawer') return fallo('modo', panel.dataset.modo);
    const aceptar = panel.shadowRoot!.querySelector<HTMLElement>('.aceptar');
    if (!aceptar) return 'no hay boton de aceptar';
    if (!panel.shadowRoot!.querySelector<HTMLElement>('.cancelar')) return 'no hay boton de cancelar';
    aceptar.click();
    const ok = await p;
    if (!ok) return 'confirmar() no resolvio true';
    if (document.querySelector('iswc-opciones')) return 'el panel no se quito';
    return true;
  },

  async 'confirmar(): el botón de cancelar y Escape resuelven false'() {
    const p = confirmar({ titulo: '¿Borrar?', mensaje: 'No se puede deshacer.' });
    await espera();
    const panel = document.querySelector('iswc-opciones') as OpcionesEl | null;
    if (!panel) return 'no se creó el panel';
    panel.shadowRoot!.querySelector<HTMLElement>('.cancelar')!.click();
    if (await p) return 'confirmar() no resolvio false al cancelar';
    if (document.querySelector('iswc-opciones')) return 'el panel no se quito';
    const p2 = confirmar({ titulo: '¿Borrar?', mensaje: 'No se puede deshacer.' });
    await espera();
    const panel2 = document.querySelector('iswc-opciones') as OpcionesEl | null;
    if (!panel2) return 'no se creó el segundo panel';
    tecla('Escape');
    if (await p2) return 'confirmar() no resolvio false con Escape';
    return true;
  },
};
