// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * iswc-css-kit.ts — los estilos que el KIT se inyecta a si mismo (`iswc:css/host-base`, `iswc:css/scrollbars`).
 *
 * POR QUE EXISTE: al typecheckear y al probar, el kit se resuelve a su fuente `.ts` (la que tiene tipos), y esa
 * fuente importa su CSS con el alias `iswc:css/<subpath>`. En Deno ese alias solo resuelve con el import map de
 * `deno.json`, y el CSS del kit se publica como `.css` (no es un modulo). Aqui se deja el texto vacio: el typecheck
 * necesita el tipo (`string`), no el contenido.
 *
 * En el navegador no se usa: el kit se sirve por su bundle, que ya lleva el CSS dentro.
 */
const css: string = '';

export default css;
