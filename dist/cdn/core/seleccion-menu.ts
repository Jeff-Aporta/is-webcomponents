// @contexto INDICE.md · src/core/README.md
// seleccion-menu.ts — pinta con el menú del kit las acciones que da la utilidad común de selección al hacer clic derecho.
import { pedirTag } from './pedir-tag.js';
import type { MenuSeleccion } from './seleccion.schemas.ts';

type Menu = HTMLElement & { openAt(x: number, y: number): void };

/** El `menu` de `seleccion()` para una lista: un solo menú por lista, creado la primera vez que hace falta. */
export function menuSeleccion(raiz: ShadowRoot): (m: MenuSeleccion) => void {
  let menu: Menu | null = null;
  let ejecutar: MenuSeleccion['ejecutar'] = () => {};
  return ({ x, y, acciones, ejecutar: hacer }) => {
    if (!menu) {
      menu = document.createElement('iswc-context-menu') as Menu;
      menu.addEventListener('iswc-select', (e) => {
        e.stopPropagation();
        ejecutar((e as CustomEvent<{ value: string }>).detail.value);
      });
      raiz.append(menu);
    }
    ejecutar = hacer;
    menu.replaceChildren(...acciones.map(({ id, titulo, icono }) => {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'item';
      boton.dataset['value'] = id;
      const dibujo = document.createElement('iswc-icon');
      dibujo.setAttribute('icon', icono);
      const texto = document.createElement('span');
      texto.textContent = titulo;
      boton.append(dibujo, texto);
      return boton;
    }));
    const abrir = menu;
    void Promise.resolve(pedirTag('iswc-context-menu')).then(() => customElements.whenDefined('iswc-context-menu')).then(() => abrir.openAt(x, y));
  };
}
