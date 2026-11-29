// @contexto INDICE.md · tests/_shared/README.md
// velo-modal.ts — casos en página del velo de `<iswc-drawer>` y `<iswc-dialog>`: el backdrop está en TODAS
// las posiciones y modos, `no-backdrop` lo quita, el clic en el velo cierra y el scroll del fondo queda bloqueado.
// Lo corre tests/navegador/velo-modal.test.ts en Edge headless; cada caso devuelve `true` o el motivo del fallo.

await Promise.all([
  import('@jeff-aporta/iswc-base/components/actions/button.js'),
  import('@jeff-aporta/iswc-base/components/actions/opciones.js'),
  import('@jeff-aporta/iswc-base/components/layout/dialog.js'),
  import('@jeff-aporta/iswc-base/components/layout/drawer.js'),
]);

type Modal = HTMLElement & { open: boolean; show(): Promise<void>; hide(): Promise<void> };

const espera = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const fallo = (msg: string, ...vals: unknown[]) => `${msg} ${vals.map((v) => JSON.stringify(v)).join(' ')}`;

/** El velo del modal, dentro de su shadow. */
function velo(el: HTMLElement): HTMLElement {
  return el.shadowRoot!.querySelector<HTMLElement>('.backdrop')!;
}

/** ¿El velo está oculto? (atributo `hidden` o `display: none` por `no-backdrop`). */
function oculto(el: HTMLElement): boolean {
  return el.hidden || getComputedStyle(el).display === 'none';
}

/** ¿El scroll del documento está bloqueado? */
function scrollBloqueado(): boolean {
  return document.documentElement.style.overflow === 'hidden';
}

/** Monta el modal en <body> con un disparador delante (para el foco). */
function montar(el: HTMLElement): { disparador: HTMLButtonElement; quitar: () => void } {
  const disparador = document.createElement('button');
  disparador.textContent = 'abrir';
  document.body.append(disparador, el);
  disparador.focus();
  return { disparador, quitar: () => { disparador.remove(); el.remove(); } };
}

(globalThis as Record<string, unknown>).__casos = {
  async 'drawer: el velo está en todas las posiciones'() {
    for (const placement of ['start', 'end', 'top', 'bottom']) {
      const dr = document.createElement('iswc-drawer') as Modal;
      dr.setAttribute('placement', placement);
      dr.setAttribute('label', 'Menú');
      const { quitar } = montar(dr);
      await dr.show();
      await espera();
      const fondo = velo(dr);
      if (!fondo) return fallo('sin velo en', placement);
      if (oculto(fondo)) return fallo('velo oculto en', placement);
      if (!scrollBloqueado()) return fallo('el scroll no se bloqueó en', placement);
      await dr.hide();
      await espera();
      if (scrollBloqueado()) return fallo('el scroll no se liberó en', placement);
      quitar();
    }
    return true;
  },

  async 'drawer: no-backdrop quita el velo'() {
    const dr = document.createElement('iswc-drawer') as Modal;
    dr.setAttribute('no-backdrop', '');
    dr.setAttribute('label', 'Menú');
    const { quitar } = montar(dr);
    await dr.show();
    await espera();
    const fondo = velo(dr);
    if (!fondo) return 'no hay velo';
    if (!oculto(fondo)) return 'no-backdrop tiene que quitar el velo';
    await dr.hide();
    quitar();
    return true;
  },

  async 'drawer: el clic en el velo cierra'() {
    const dr = document.createElement('iswc-drawer') as Modal;
    dr.setAttribute('label', 'Menú');
    const { quitar } = montar(dr);
    await dr.show();
    await espera();
    velo(dr).click();
    await espera(30);
    if (dr.open) return 'el clic en el velo no cerró el drawer';
    quitar();
    return true;
  },

  async 'dialog: el velo está y el scroll del fondo se bloquea'() {
    const dlg = document.createElement('iswc-dialog') as Modal;
    dlg.setAttribute('label', 'Diálogo');
    const { quitar } = montar(dlg);
    await dlg.show();
    await espera();
    const fondo = velo(dlg);
    if (!fondo) return 'no hay velo';
    if (oculto(fondo)) return 'el velo está oculto';
    if (!scrollBloqueado()) return 'el scroll del fondo no se bloqueó';
    await dlg.hide();
    await espera();
    if (scrollBloqueado()) return 'el scroll no se liberó';
    quitar();
    return true;
  },

  async 'dialog: no-backdrop quita el velo'() {
    const dlg = document.createElement('iswc-dialog') as Modal;
    dlg.setAttribute('no-backdrop', '');
    dlg.setAttribute('label', 'Diálogo');
    const { quitar } = montar(dlg);
    await dlg.show();
    await espera();
    const fondo = velo(dlg);
    if (!fondo) return 'no hay velo';
    if (!oculto(fondo)) return 'no-backdrop tiene que quitar el velo';
    await dlg.hide();
    quitar();
    return true;
  },

  async 'dialog: con light-dismiss el clic en el velo cierra'() {
    const dlg = document.createElement('iswc-dialog') as Modal;
    dlg.setAttribute('label', 'Diálogo');
    dlg.setAttribute('light-dismiss', '');
    const { quitar } = montar(dlg);
    await dlg.show();
    await espera();
    velo(dlg).click();
    await espera(30);
    if (dlg.open) return 'el clic en el velo no cerró el dialog';
    quitar();
    return true;
  },

  async 'opciones modal: el velo está y el scroll del fondo se bloquea'() {
    const opts = document.createElement('iswc-opciones') as Modal;
    opts.setAttribute('modo', 'modal');
    opts.setAttribute('label', 'Opciones');
    opts.innerHTML = '<iswc-opcion value="a">Opción A</iswc-opcion><iswc-opcion value="b">Opción B</iswc-opcion>';
    const { quitar } = montar(opts);
    await opts.show();
    await espera();
    const fondo = velo(opts);
    if (!fondo) return 'no hay velo';
    if (oculto(fondo)) return 'el velo está oculto';
    if (!scrollBloqueado()) return 'el scroll del fondo no se bloqueó';
    await opts.hide();
    await espera();
    if (scrollBloqueado()) return 'el scroll no se liberó';
    quitar();
    return true;
  },

  async 'opciones drawer: el velo está y el scroll del fondo se bloquea'() {
    const opts = document.createElement('iswc-opciones') as Modal;
    opts.setAttribute('modo', 'drawer');
    opts.setAttribute('label', 'Opciones');
    opts.innerHTML = '<iswc-opcion value="a">Opción A</iswc-opcion><iswc-opcion value="b">Opción B</iswc-opcion>';
    const { quitar } = montar(opts);
    await opts.show();
    await espera();
    const fondo = velo(opts);
    if (!fondo) return 'no hay velo';
    if (oculto(fondo)) return 'el velo está oculto';
    if (!scrollBloqueado()) return 'el scroll del fondo no se bloqueó';
    await opts.hide();
    await espera();
    if (scrollBloqueado()) return 'el scroll no se liberó';
    quitar();
    return true;
  },

  async 'opciones modal: no-backdrop quita el velo'() {
    const opts = document.createElement('iswc-opciones') as Modal;
    opts.setAttribute('modo', 'modal');
    opts.setAttribute('no-backdrop', '');
    opts.setAttribute('label', 'Opciones');
    opts.innerHTML = '<iswc-opcion value="a">Opción A</iswc-opcion>';
    const { quitar } = montar(opts);
    await opts.show();
    await espera();
    const fondo = velo(opts);
    if (!fondo) return 'no hay velo';
    if (!oculto(fondo)) return 'no-backdrop tiene que quitar el velo';
    await opts.hide();
    quitar();
    return true;
  },
};
