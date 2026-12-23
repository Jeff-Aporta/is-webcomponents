// @contexto INDICE.md · src/styles/README.md
/**
 * paletas-perfil-usuario.ts — el AJUSTE del usuario sobre una paleta (perfil `bg`/`card`/`title`) y su persistencia.
 *
 * Se guarda por paleta en `iswc:app-cfg` bajo `perfil-<value>` (JSON del `init`) y se aplica con una hoja propia
 * (`<style data-iswc-perfil-usuario>`) que va al final del <head>, así gana a la hoja de la paleta. Restablecer borra el
 * ajuste y la paleta vuelve a su `init` original. Solo toca la paleta vigente: al cambiar de paleta se reaplica el ajuste
 * de la nueva.
 */
import { guardarAppCfg, leerAppCfg } from '@jeff-aporta/iswc-base/core/app-init.js';
import { initDe, semillasDe } from './paletas-catalogo.ts';
import { perfilCss } from './palette-perfil.ts';
import { PerfilInitSchema } from './schemas.ts';
import type { PerfilInit } from './schemas.ts';

const llave = (value: string): string => `perfil-${value}`;

/** Ajuste guardado del usuario para `value` (`undefined` si no hay o no es válido). */
export function perfilGuardado(value: string): PerfilInit | undefined {
  try {
    const raw = leerAppCfg()[llave(value)];
    if (typeof raw !== 'string' || !raw) return undefined;
    const r = PerfilInitSchema.safeParse(JSON.parse(raw));
    return r.success ? r.data : undefined;
  } catch {
    return undefined;
  }
}

/** Perfil vigente de `value`: el ajuste del usuario o, sin él, el `init` de la paleta. */
export function perfilVigente(value: string): PerfilInit | undefined {
  return perfilGuardado(value) ?? initDe(value);
}

/** Reescribe la hoja del ajuste con el perfil de `value` (vacía si no hay ajuste). */
export function aplicarAjuste(value: string): void {
  if (typeof document === 'undefined') return;
  let st = (document.head.querySelector?.('style[data-iswc-perfil-usuario]') ?? null) as HTMLStyleElement | null;
  const ajuste = perfilGuardado(value);
  const sem = semillasDe(value);
  const css = ajuste && sem ? perfilCss(value, sem, ajuste) : '';
  if (!css) {
    st?.remove();
    return;
  }
  if (!st) {
    st = document.createElement('style');
    st.dataset.iswcPerfilUsuario = '';
  }
  st.textContent = css;
  document.head.appendChild(st);
}

/** Guarda (o, con `null`, borra) el ajuste de `value` y lo aplica. */
export function ajustarPerfil(value: string, perfil: PerfilInit | null): void {
  if (perfil === null) {
    guardarAppCfg({ [llave(value)]: undefined });
  } else {
    guardarAppCfg({ [llave(value)]: JSON.stringify(PerfilInitSchema.parse(perfil)) });
  }
  aplicarAjuste(value);
}
