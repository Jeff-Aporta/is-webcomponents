// @contexto INDICE.md · src/core/README.md
/**
 * gamificacion.ts — efectos de celebración reutilizables del kit: confeti, brillo en diagonal y brillo en
 * sombrilla angular (barrido cónico). Sin dependencias; respeta `prefers-reduced-motion`.
 *
 *   import { confeti, brillo, activarGamificacion } from '@jeff-aporta/iswc-base/core/gamificacion.min.mjs';
 *   confeti(boton);                      // lluvia de confeti desde un elemento
 *   brillo(tarjeta, 'diagonal');         // devuelve la función que lo quita
 *   activarGamificacion();               // atributos declarativos: data-iswc-brillo="diagonal|sombrilla", data-iswc-confeti
 */
import type { OpcionesConfeti, TipoBrillo } from './schemas.ts';

const ID_ESTILO = 'iswc-gamificacion';
const COLORES = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#da77f2', '#ffa94d'];

const CSS = `
@property --iswc-giro { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
[data-iswc-brillo] { position: relative; overflow: hidden; isolation: isolate; }
[data-iswc-brillo]::after { content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 1; border-radius: inherit; }
[data-iswc-brillo~="diagonal"]::after {
  background: linear-gradient(115deg, transparent 38%, color-mix(in srgb, white 55%, transparent) 50%, transparent 62%) 160% 0 / 250% 100% no-repeat;
  animation: iswc-brillo-diagonal 2.8s ease-in-out infinite;
}
[data-iswc-brillo~="sombrilla"]::after {
  background: conic-gradient(from var(--iswc-giro), transparent 0deg 24deg, color-mix(in srgb, white 38%, transparent) 36deg, transparent 48deg 120deg, color-mix(in srgb, white 30%, transparent) 156deg, transparent 168deg 240deg, color-mix(in srgb, white 34%, transparent) 276deg, transparent 288deg 360deg);
  mix-blend-mode: soft-light;
  animation: iswc-brillo-giro 6s linear infinite;
}
[data-iswc-brillo~="al-pasar"]::after { animation-play-state: paused; opacity: 0; transition: opacity .25s; }
[data-iswc-brillo~="al-pasar"]:hover::after, [data-iswc-brillo~="al-pasar"]:focus-within::after { animation-play-state: running; opacity: 1; }
@keyframes iswc-brillo-diagonal { 0% { background-position: 160% 0; } 55%, 100% { background-position: -60% 0; } }
@keyframes iswc-brillo-giro { to { --iswc-giro: 360deg; } }
.iswc-confeti { position: fixed; inset: 0; inline-size: 100%; block-size: 100%; pointer-events: none; z-index: 2147483000; }
@media (prefers-reduced-motion: reduce) { [data-iswc-brillo]::after { animation: none; opacity: 0; } }
`;

/** Pone la hoja de los efectos una sola vez. */
function asegurarEstilo(): void {
  if (typeof document === 'undefined' || document.getElementById(ID_ESTILO)) return;
  const style = document.createElement('style');
  style.id = ID_ESTILO;
  style.textContent = CSS;
  document.head.append(style);
}

const reducido = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Aplica un brillo a un elemento; devuelve la función que lo quita. `alPasar` lo enciende solo con el puntero encima. */
export function brillo(el: HTMLElement, tipo: TipoBrillo = 'diagonal', alPasar = false): () => void {
  asegurarEstilo();
  el.dataset.iswcBrillo = alPasar ? `${tipo} al-pasar` : tipo;
  return () => { delete el.dataset.iswcBrillo; };
}

/** Lluvia de confeti desde un elemento (o un punto). Resuelve al terminar la animación. */
export function confeti(origen?: Element | { x: number; y: number }, opciones: OpcionesConfeti = {}): Promise<void> {
  if (typeof document === 'undefined' || reducido()) return Promise.resolve();
  const { piezas = 90, duracion = 1900, colores = COLORES } = opciones;
  const rect = origen instanceof Element ? origen.getBoundingClientRect() : null;
  const x0 = rect ? rect.left + rect.width / 2 : (origen as { x: number } | undefined)?.x ?? innerWidth / 2;
  const y0 = rect ? rect.top + rect.height / 2 : (origen as { y: number } | undefined)?.y ?? innerHeight / 3;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'iswc-confeti';
  asegurarEstilo();
  lienzo.width = innerWidth;
  lienzo.height = innerHeight;
  document.body.append(lienzo);
  const ctx = lienzo.getContext('2d')!;
  const lista = Array.from({ length: piezas }, (_, i) => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const v = 6 + Math.random() * 9;
    return { x: x0, y: y0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, giro: Math.random() * 6, vg: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: colores[i % colores.length] };
  });
  return new Promise((resolver) => {
    const t0 = performance.now();
    const cuadro = (t: number): void => {
      const k = (t - t0) / duracion;
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      for (const p of lista) {
        p.vy += 0.28; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.giro += p.vg;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * k); ctx.translate(p.x, p.y); ctx.rotate(p.giro); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
      if (k < 1) requestAnimationFrame(cuadro);
      else { lienzo.remove(); resolver(); }
    };
    requestAnimationFrame(cuadro);
  });
}

/** Celebra algo: confeti desde el elemento y brillo breve (diagonal) en él. */
export function celebrar(el: HTMLElement): Promise<void> {
  const quitar = brillo(el, 'diagonal');
  setTimeout(quitar, 2400);
  return confeti(el);
}

let activo = false;

/** Activa los atributos declarativos: `data-iswc-brillo="diagonal|sombrilla [al-pasar]"` y `data-iswc-confeti` (al hacer clic). */
export function activarGamificacion(): void {
  if (activo || typeof document === 'undefined') return;
  activo = true;
  asegurarEstilo();
  document.addEventListener('click', (e) => {
    const destino = (e.composedPath().find((n) => n instanceof Element && n.hasAttribute('data-iswc-confeti')) as Element | undefined);
    if (destino) void confeti(destino);
  });
}
