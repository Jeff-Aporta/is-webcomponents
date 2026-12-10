// @contexto INDICE.md · src/README.md
/**
 * deno.d.ts — la parte de la plataforma que `tsc` no conoce.
 *
 * `import.meta.main` es de Deno; la `lib` de `tsconfig.json` es la del navegador
 * (DOM), así que sin esta declaración el typecheck del repo fallaría en los CLI
 * que se ejecutan como programa principal. Es una ampliación de la interfaz de la
 * plataforma, no un tipo de contrato: los contratos viven en los `*.schemas.ts`.
 */
interface ImportMeta {
  /** `true` cuando el módulo es el programa principal (Deno). */
  readonly main?: boolean;
}
