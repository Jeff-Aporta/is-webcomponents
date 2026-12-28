// @contexto INDICE.md · agents/tests/README.md
// fx-shadow.ts — los efectos `iswc-fx-*` DENTRO de un shadow (Edge headless), con `useFx` y la hoja compartida.
// Lo corre agents/tests/navegador/fx-shadow.test.ts. También publica `__montarEsqueleto(modo, panda)` para medir píxeles.
import { fxSheet, useFx } from '@jeff-aporta/iswc-base/core/fx.js';

type Caso = () => Promise<true | string>;

/** Un componente de mentira con shadow: dentro lleva una caja con el efecto pedido. */
function montar(clases: string, estilo = ''): { host: HTMLElement; caja: HTMLElement } {
  const host = document.createElement('div');
  const sombra = host.attachShadow({ mode: 'open' });
  sombra.innerHTML = `<div class="${clases}" style="width:8em;height:3em;${estilo}">Texto que no debe leerse</div>`;
  document.body.append(host);
  useFx(sombra);
  return { host, caja: sombra.firstElementChild as HTMLElement };
}

/** Pone el modo (claro u oscuro, con o sin panda) y deja UN esqueleto quieto, con fondo, texto y borde del tema. */
function montarEsqueleto(modo: string, panda: boolean): void {
  const html = document.documentElement;
  html.dataset.theme = modo;
  html.toggleAttribute('data-panda', panda);
  document.body.style.cssText = 'margin:0;background:var(--iswc-bg-page)';
  document.body.innerHTML = '';
  const { host, caja } = montar('iswc-fx-skeleton', 'animation:none;background:var(--iswc-bg);color:var(--iswc-text);border:0.25em solid var(--iswc-text);box-sizing:border-box');
  host.id = 'sk';
  host.style.cssText = 'position:absolute;left:20px;top:20px;display:block';
  void caja;
}

const casos: Record<string, Caso> = {
  'la hoja compartida se adopta una sola vez y useFx es idempotente': async () => {
    document.body.innerHTML = '';
    const a = montar('iswc-fx-pulse iswc-fx-danger');
    const b = montar('iswc-fx-radar');
    const sa = a.host.shadowRoot!.adoptedStyleSheets;
    const sb = b.host.shadowRoot!.adoptedStyleSheets;
    if (sa.length !== 1 || sa[0] !== sb[0]) return 'no comparten la misma hoja';
    if (useFx(a.host.shadowRoot!)) return 'useFx repetido debería devolver false';
    if (a.host.shadowRoot!.adoptedStyleSheets.length !== 1) return 'se duplicó la hoja';
    if (![...fxSheet()!.cssRules].some((r) => r.cssText.includes('iswc-fx-skeleton'))) return 'la hoja sin esqueleto';
    return true;
  },
  'cada efecto anima dentro del shadow': async () => {
    document.body.innerHTML = '';
    const mal: string[] = [];
    for (const efecto of ['pulse', 'radar', 'breathe', 'shimmer', 'flash', 'pop', 'skeleton']) {
      const { caja } = montar(`iswc-fx-${efecto} iswc-fx-info`);
      const nombre = getComputedStyle(caja).animationName;
      if (nombre !== `iswc-fx-${efecto}`) mal.push(`${efecto}: animationName=${nombre}`);
    }
    return mal.length ? mal.join(' | ') : true;
  },
  'run anima el giro del borde': async () => {
    document.body.innerHTML = '';
    const { caja } = montar('iswc-fx-run iswc-fx-brand');
    const nombre = getComputedStyle(caja, '::after').animationName;
    return nombre === 'iswc-fx-run' ? true : `animationName=${nombre}`;
  },
  'los cinco tonos salen de la paleta y son distintos': async () => {
    document.body.innerHTML = '';
    const colores = ['danger', 'warning', 'success', 'info', 'brand'].map((t) => {
      const { caja } = montar(`iswc-fx-radar iswc-fx-${t}`);
      return getComputedStyle(caja).getPropertyValue('--_fx-color').trim();
    });
    return new Set(colores).size === 5 && colores.every(Boolean) ? true : `tonos: ${colores.join(' / ')}`;
  },
  'el esqueleto lleva el filtro del contrato y no recibe el puntero': async () => {
    document.body.innerHTML = '';
    const { caja } = montar('iswc-fx-skeleton');
    const cs = getComputedStyle(caja);
    if (cs.filter !== 'invert(0.5)') return `filter=${cs.filter}`;
    return cs.pointerEvents === 'none' ? true : 'recibe el puntero';
  },
};

Object.assign(globalThis, { __casos: casos, __montarEsqueleto: montarEsqueleto, __useFx: useFx });
