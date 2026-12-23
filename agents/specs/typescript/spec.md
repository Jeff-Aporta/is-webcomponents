---
title: Spec — TypeScript
tags: [iswc-base, specs]
aliases: [spec]
---

# Spec — TypeScript

Todo el fuente del kit es TypeScript en modo estricto. Esta spec fija las
decisiones que se repiten en cada fichero, para que no haya que volver a
tomarlas componente a componente.

Guardianes: [`agents/tests/governance/components/src-layout.test.ts`](../../tests/gobernanza/src-layout.test.ts) ·
[`agents/tests/components/attributes/attr-enums.test.ts`](../../tests/componentes/attr-enums.test.ts) ·
[`agents/tests/governance/components/helpers-homogeneity.test.ts`](../../tests/gobernanza/helpers-homogeneity.test.ts)

## Contexto

Hasta el 31-ago-2026 el kit era ESM vanilla con JSDoc. La migración pasó los
388 ficheros de `src/` a `.ts`, más los 120 `.mjs` de `agents/tests/` y `agents/scripts/`.
No hay paso de compilación para desarrollar ni para probar: Deno carga el
TypeScript directo (`--no-check` en las tareas; el typecheck estricto es
`deno task typecheck`) y esbuild borra los tipos al construir.

## S-TS1 Extensión en disco

- `src/`, `agents/tests/` y `agents/scripts/` son **`.ts`**. No quedan `.js` ni `.mjs`
  salvo `agents/scripts/build/build.mjs` y `agents/scripts/dev/serve.mjs`.
- `dist/cdn/` publica **solo `.js` minificado**, uno por componente. El `.ts`
  nunca se publica; lo único que viaja como fuente es `core/`.

## S-TS2 Extensión en los `import`

Los especificadores llevan **`.js`, siempre**, aunque en disco el fichero sea
`.ts`:

```ts
import { adoptCss } from '@jeff-aporta/iswc-base/core/base/iswc-element.js';   // el fichero es src/core/base/iswc-element.ts
```

Es lo que exige `allowImportingTsExtensions: false`, y es la convención de
TypeScript para ESM: el especificador nombra lo que se ejecuta, no lo que se
edita. La traducción `.js` → `.ts` ocurre en **tres sitios y solo tres**:

| Entorno | Quién traduce |
|---|---|
| Deno (tests, selfchecks, scripts) | `unstable: ["sloppy-imports"]` en `deno.json` |
| Navegador en desarrollo | `agents/scripts/dev/serve.mjs` (transpila al vuelo) |
| Build | esbuild |

Esto vale también para los datos que se importan en runtime —
`previews/catalog.ts`, `_shell.html`— y para las URL de `dist/cdn/`, que
apuntan a artefactos publicados y por tanto son `.js` de verdad.

## S-TS2b Alias `@jeff-aporta/iswc-base/<ruta>` entre carpetas

**WHAT.** En `src/**` todo import que sale de la carpeta del archivo hacia otra carpeta del kit va por el alias, con
la ruta desde `src/` y la extensión `.js` de S-TS2: `'@jeff-aporta/iswc-base/core/base/iswc-element.js'`, nunca
`'../../core/iswc-element.js'`. Los imports de la misma carpeta o de sus subcarpetas siguen relativos (`./x.js`,
`./schemas.ts`, `./utils/x.js`).

**Excepciones.** `src/vendor-distributions/**` no usa relativos ni alias (viaja a otros repos). Un `../` que sale de
`src/` (p. ej. `../../dist/cdn/core/loader.min.mjs`) no lo cubre el alias.

**HOW.** `deno.json` (`"@jeff-aporta/iswc-base/": "./src/"`), `tsconfig.json` (`paths`), el plugin esbuild `aliasKit()`
(`src/cdn/build/alias.ts`, incluido en `bundleMinJs`) y la reescritura de `agents/scripts/dev/serve.mjs`. El `dist/cdn/` publicado
va con rutas relativas (agents/specs/cdn.md §Alias). Migración mecánica: `deno run -A agents/scripts/codemods/alias-imports.mjs
[--dry-run]`. Guardián: `agents/tests/governance/cdn/alias-imports.test.ts`.

## S-TS3 `strict: true`, sin excepciones

No se relaja el modo estricto ni por fichero ni por directorio, y no se usa
`@ts-ignore`, `@ts-expect-error` ni `any` para cerrar un error. Si el tipo
cuesta, el tipo cuesta: casi siempre significa que el dato de origen no estaba
tipado y hay que tiparlo ahí, no en el punto donde molesta.

`unknown` sí es una respuesta válida cuando el valor viene de fuera (atributos,
JSON, `postMessage`): obliga a estrechar antes de usarlo, que es justo lo que
se quiere.

## S-TS4 Campos privados que apuntan al shadow propio

Se declaran **no nulos**, y la afirmación se hace una sola vez, en el origen:

```ts
#labelEl!: HTMLElement;

constructor() {
  …
  this.#labelEl = shadow.getElementById('label')!;
}
```

`getElementById` devuelve `HTMLElement | null`, pero el elemento sale de la
plantilla que el propio componente acaba de clonar en su shadow root: si
faltara, el componente estaría roto de raíz. Sembrar `?.` en los cuarenta usos
posteriores mentiría cuarenta veces sobre el mismo hecho y escondería el fallo
lejos de su causa.

La regla **no** aplica cuando el elemento viene del documento del usuario
(`document.querySelector`, un slot que puede estar vacío, un argumento): ahí el
`null` es real y se trata como tal.

Automatizado en `scripts/ts-campos-dom.ts`.

## S-TS5 Listas de valores válidos

El vocabulario cerrado se declara una vez y el tipo se deriva de él, para que
no puedan separarse:

```ts
export const INTENT = ['info', 'success', 'warning', 'danger'] as const;
export type Intent = (typeof INTENT)[number];
```

Para estrechar un `string | null` contra una de esas listas se usa el guardia
compartido en vez de un `as`:

```ts
const esUno = <L extends readonly string[]>(lista: L, v: string | null | undefined): v is L[number] =>
  v != null && (lista as readonly string[]).includes(v);
```

## S-TS6 Componentes hermanos

Un componente **nunca importa la clase de otro** para tiparlo: la mayoría de
esas parejas se usan mutuamente y el import cierra un ciclo. Se declara en
local la forma mínima que se necesita:

```ts
type DropdownLike = HTMLElement & { open: boolean; hide(): void };
```

## S-TS6b Preferir `type` sobre `interface`

No se declaran `interface` top-level nuevas: se escribe `type X = { … };`.
Los alias caben en una línea (1 type × 1 línea cuando no hay doc interna por
campo); las interfaces presionan saltos. Si la forma necesita doc por campo,
se mantiene multilínea como `type`. `extends` interno se expresa con
intersección (`type Hijo = Base & { … };`). La conversión de `interface`
existentes es mecánica y no cambia consumidores (verificación: `tsc`).

## S-TS7 Decoradores

Decoradores TC39 (stage 3) con campos `accessor`. El criterio de `decors.ts`:
**decorador si el valor no lo necesita el cuerpo y hay más de un adoptante**.
Un decorador cuesta ~1,5 KB de runtime por bundle y no se comparte entre
salidas de esbuild, así que no se pone uno donde basta una función.

## S-TS8 Herramientas de migración

En `agents/scripts/`. Todas son idempotentes y todas vuelven a parsear lo que
escribirían antes de escribirlo: si la reescritura rompiese la sintaxis, el
fichero se deja intacto y se avisa. Se invocan con Deno,
porque entre ellas se importan con `.js` según S-TS2:

```bash
deno run -A --no-check agents/scripts/<script>.ts src/components
```

| Script | Qué hace |
|---|---|
| `ts-jsdoc-a-tipos.ts` | `@param {T} x` existente → anotación real |
| `ts-codemod.ts` | patrones mecánicos (`querySelector<T>`, `this.shadowRoot!`) |
| `ts-campos-dom.ts` | S-TS4: campos del shadow propio no nulos |
| `ts-tipo-por-selector.ts` | `querySelector<HTMLElement>('input')` → `HTMLInputElement` |
| `ts-tipo-arrays.ts` | campos `= []`: deduce el elemento de sus `push` (usa el verificador) |
| `ts-inferir-params.ts` | deduce el tipo de un parámetro por cómo se usa |
| `ts-revertir-inferencia.ts` | retira las anotaciones que `tsc` desmiente |

`ts-inferir-params.ts` solo anota con evidencia inequívoca y dos señales
contradictorias le hacen abstenerse: un tipo mal deducido hace pasar el
typecheck mintiendo, que es peor que no tener tipo.

Aun así se equivoca, y por eso existe su pareja. El orden es **inferir, mirar
qué dice `tsc`, revertir lo desmentido**:

```bash
deno task typecheck > /tmp/err.txt
deno run -A --no-check scripts/ts-revertir-inferencia.ts /tmp/err.txt
```

Los dos comparten `scripts/ts-descartes.json`, donde la reversión apunta qué
parámetros resultaron mal deducidos y el inferidor los respeta. **Ese fichero se
versiona**: sin él los dos scripts se deshacían el trabajo en bucle —uno ponía
en cada pasada justo lo que el otro acababa de quitar— y además señala dónde
falla la heurística, que es información que merece conservarse.

## S-TS9 Importar del archivo de origen (sin re-exports ni barriles)

**WHAT.** Todo símbolo se importa del archivo que lo declara. En el código del kit (`src/`, `skills/` y
`agents/scripts/`) no hay barriles (`index.ts` que reúnen exports), ni re-exports (`export … from`), ni
re-exportación de un nombre importado (`export { a }`, `export default a`, `export const b = a`). Lo que
el kit publica en `dist/cdn/` resuelve sus imports relativos sin barriles: lo que un consumidor importa o
vendoriza no apunta a un archivo inexistente.

Única excepción declarada (y verificada): los módulos de copia única de Zod —
`src/vendor-distributions/shared/lib/zod.ts` (entrada CDN `dist/cdn/lib/zod.min.mjs`) y `base/zod.ts` de
la plantilla de apps—. Una excepción cuyo archivo ya no existe es un error.

**HOW débil.** El guardián lee los fuentes sin comentarios ni templates de texto y busca las formas
prohibidas; al publicar, `agents/scripts/build/build.mjs` reescribe en los `.ts` de `dist/cdn/core/` la ruta
`../cdn/build/` a `../build/` (el layout publicado).

Guardián: [`agents/tests/governance/structure/no-reexports.test.ts`](../../tests/gobernanza/no-reexports.test.ts) (X1-X7).

### Lluvia de casos (2026-10-13)

| Caso propuesto | Estado | Motivo / guardián |
|---|---|---|
| Cada forma prohibida (`export *`, `export * as`, `export {…} from`, `export type {…} from`, multilínea) se reporta | Implementado | X4 (casos en JSON) |
| Re-export de un import con alias, de un tipo, de un namespace, `export default` de un import | Implementado | X4 |
| Alias `export const b = a` (con y sin tipo anotado) | Implementado | X4 |
| Formas legítimas no se reportan: declaración local, valor derivado (`z.object`), expresión, ejemplos en comentarios y templates | Implementado | X4 |
| La regla cubre `skills/` y `agents/scripts/`, no solo `src/` | Implementado | X5 (encontró `agents/scripts/dev/highlight-pre.js`, corregido) |
| La excepción declarada existe y publica su entrada CDN | Implementado | X6 |
| `dist/cdn/` sin imports relativos rotos | Implementado | X7 (encontró `dist/cdn/core/iswc-element.ts → ../cdn/build/`, corregido en el build) |
| Ninguna página o demo cita un barril retirado (`core/index.min.js`) | Descartado | lo cubre X7 para módulos; las páginas se regeneran en el build y el gate e2e las abre |
| ISS/ISW no importan barriles del kit | Descartado | fuera de este repo: lo verifica el re-vendor de cada app al nuevo pin |
| `export =`/CommonJS (`module.exports = require(…)`) | Descartado | el kit es ESM; no hay CommonJS que vigilar |

## Fuera de alcance

- El pipeline de `dist/cdn/` (ver [[transversales/iswc-full/base/is-webcomponents/agents/specs/cdn|cdn/spec.md]]).
- Migrar `agents/scripts/build/build.mjs` y `agents/scripts/dev/serve.mjs`.
