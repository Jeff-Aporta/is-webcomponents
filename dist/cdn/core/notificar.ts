// @contexto INDICE.md · src/core/README.md
/**
 * notificar() — avisa al usuario con lo que el entorno tenga a la mano:
 *   1. Notificación del sistema (Notification API del navegador; en una app empaquetada, el puente nativo
 *      que registre `globalThis.iswcNotificarNativo`, p. ej. Android).
 *   2. Si no hay permiso o la página está a la vista y se pidió `soloOculta`, el toast del kit (iswc-toast).
 *
 *   import { notificar, pedirPermisoNotificaciones } from '…/core/notificar.min.mjs';
 *   await pedirPermisoNotificaciones();           // tras un gesto del usuario
 *   notificar('Pedidos pendientes', { body: '3 sin confirmar', tag: 'pendientes', tono: 'warning' });
 *
 * `tag` agrupa: una notificación nueva con el mismo tag reemplaza a la anterior (no se apilan recordatorios).
 */

/** Tono del aviso (mismo vocabulario que iswc-toast). */
export type TonoAviso = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
/** Opciones del aviso. */
export type OpcionesAviso = { body?: string; tag?: string; tono?: TonoAviso; icon?: string; soloOculta?: boolean; duracion?: number; alClic?: () => void };
/** Puente nativo opcional (apps empaquetadas). Devuelve true si mostró el aviso. */
export type NotificarNativo = (titulo: string, o: OpcionesAviso) => boolean | Promise<boolean>;

const soportada = () => typeof Notification !== 'undefined';

/** Estado del permiso: granted | denied | default | unsupported. */
export function permisoNotificaciones(): NotificationPermission | 'unsupported' {
  return soportada() ? Notification.permission : 'unsupported';
}

/** Pide permiso (debe llamarse desde un gesto del usuario). Devuelve true si quedó concedido. */
export async function pedirPermisoNotificaciones(): Promise<boolean> {
  if (!soportada()) return false;
  if (Notification.permission === 'default') await Notification.requestPermission();
  return Notification.permission === 'granted';
}

/** Toast del kit como respaldo (crea el anfitrión si no existe). */
async function toast(titulo: string, o: OpcionesAviso) {
  let host = document.querySelector('iswc-toast') as (HTMLElement & { create?: (m: string, x: object) => unknown }) | null;
  if (!host) { host = document.createElement('iswc-toast'); document.body.appendChild(host); }
  await customElements.whenDefined('iswc-toast').catch(() => {});
  host.create?.(o.body ? `${titulo}: ${o.body}` : titulo, { variant: o.tono ?? 'neutral', duration: o.duracion ?? 5000 });
}

/** Avisa por el mejor canal disponible. Devuelve el canal usado: nativo | sistema | toast. */
export async function notificar(titulo: string, o: OpcionesAviso = {}): Promise<'nativo' | 'sistema' | 'toast'> {
  const nativo = (globalThis as { iswcNotificarNativo?: NotificarNativo }).iswcNotificarNativo;
  if (nativo && await nativo(titulo, o)) return 'nativo';
  const visible = typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus();
  if (soportada() && Notification.permission === 'granted' && !(o.soloOculta && visible)) {
    const n = new Notification(titulo, { body: o.body, tag: o.tag, icon: o.icon });
    n.onclick = () => { globalThis.focus?.(); o.alClic?.(); n.close(); };
    return 'sistema';
  }
  await toast(titulo, o);
  return 'toast';
}
