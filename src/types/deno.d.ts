// @contexto INDICE.md · src/README.md
/**
 * deno.d.ts — la parte de la plataforma que `tsc` no conoce.
 *
 * `import.meta.main` es de Deno; la `lib` de `tsconfig.json` es la del navegador
 * (DOM), así que sin esta declaración el typecheck del repo fallaría en los CLI
 * que se ejecutan como programa principal. La declaración coincide con la de
 * Deno (`main: boolean`, sin `readonly` y sin opcional) para que los dos
 * typecheckers —el de Deno y el de `tsc`— vean lo mismo.
 *
 * No es un tipo de contrato: los contratos viven en los `*.schemas.ts`.
 */
interface ImportMeta {
  main: boolean;
}
