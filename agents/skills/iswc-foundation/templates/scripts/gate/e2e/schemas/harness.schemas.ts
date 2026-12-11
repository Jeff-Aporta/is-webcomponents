// @contexto INDICE.md · agents/skills/iswc-foundation/templates/scripts/gate/e2e/README.md
/**
 * harness.schemas.ts — los tipos de `harness.ts` (Zod + `z.infer`).
 */

export type Pagina = {
  goto(url: string, o?: { waitUntil?: string }): Promise<unknown>;
  evaluate<T, A>(fn: (a: A) => T, arg: A): Promise<T>;
};

/**
 * ¿El evento de consola es un error?
 *
 * Playwright entrega `ConsoleMessage` (`type()`, `text()`), pero según la
 * versión del driver el evento puede llegar en crudo (`method`, `params`).
 * Se mira por duck typing: si trae `type()` y dice `error`, es un error.
 */
export function esErrorDeConsola(ev: unknown): boolean {
  if (typeof ev !== 'object' || ev === null) return false;
  const tipo = Reflect.get(ev, 'type');
  if (typeof tipo !== 'function') return false;
  const valor: unknown = Reflect.apply(tipo, ev, []);
  return valor === 'error';
}

/** El texto del evento de consola (vacío si el driver no lo trae). */
export function textoDeConsola(ev: unknown): string {
  if (typeof ev !== 'object' || ev === null) return '';
  const texto = Reflect.get(ev, 'text');
  if (typeof texto !== 'function') return '';
  const valor: unknown = Reflect.apply(texto, ev, []);
  return typeof valor === 'string' ? valor : '';
}
