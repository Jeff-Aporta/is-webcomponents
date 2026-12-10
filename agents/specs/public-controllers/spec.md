---
title: Spec — Public-controllers (los controllers de cliente los sirve el API)
tags: [iswc-base, specs, der, controllers]
aliases: [spec]
---

# Spec — Public-controllers (los controllers de cliente los sirve el API)

> Plantilla: [[spec.template|../plantillas/spec.template.md]]. Diario: [[lessons|../lessons.md]].

## Contexto

Una app ISWC que habla con un API DER necesita el **lado cliente** de sus controllers (el
`createClient` y sus entidades). Hoy cada front lo **vendoriza** (`src/vendor.ts`, `vendor/*.js` en
git, un import directo de `@Jeff-Aporta/DER`): una copia por app que envejece, que duplica el
`registry` y que obliga a tocar cada front cuando el API cambia.

DER resuelve esto con un endpoint: `GET {api}/public-controllers` sirve el **manifiesto** (la
versión del servidor, el núcleo y un módulo ESM por plugin) y los **módulos** llevan el hash de
su contenido en el nombre, así que la URL ES la versión. El diseño está en DER
([[270-Public-controllers|la hoja del DER]]): el manifiesto, los módulos con hash, los `.d.ts`
(`x-typescript-types`) y el detector `detectar-vendor-controllers`.

Este dominio fija lo que hace el **kit** con ese endpoint: una función para cargarlo, la caché
por versión y el aviso cuando la versión cambia en caliente. Y el detector, para que ningún
front vuelva a vendorizar.

El kit no implementa los controllers: los **consume**. El API es la fuente de verdad.

## WHAT — comportamiento exigido

### S-CC1 El manifiesto se lee y los módulos se importan por versión

`cargarControllers(api, opciones)` pide `GET {api}/public-controllers` y valida el manifiesto
(versión, núcleo y módulos). Cada módulo se importa por su URL **con el hash**: una URL con
hash es una versión, así que un módulo cacheado nunca se mezcla con rutas nuevas. El núcleo
(`core.<hash>.js`) se importa primero: es **una sola copia** y un solo `registry`.

### S-CC2 El cliente listo lista de verdad

Lo que devuelve `conectar(nombre, config)` es un cliente de controllers (lo mismo que
`createClient` de DER): `controllers` (uno por entidad), `call()`, `request()`, `token`,
`setToken()`, `headers()`, `state` y `cfg`. Sus peticiones salen por la red contra el API: un
`list()` de la entidad devuelve las filas que el API tiene.

El **token de sesión no lo lleva el módulo**: lo pone la app (`conectar(nombre, { token })`).

### S-CC3 La versión se cachea

Los módulos cargados se cachean **por versión**: en memoria (misma página) y en `sessionStorage`
(misma pestaña, recarga incluida), con la llave `iswc:controllers:<api>`. Con la versión
guardada, el manifiesto se revalida (ETag/`if-none-match`): si el API contesta 304, no se vuelve
a importar nada.

### S-CC4 Si la versión cambia en caliente, se avisa

Cuando el API despliega una versión nueva (cambia una definición, un módulo o el núcleo), el kit
lo nota al recargar o al vigilar el manifiesto: recarga los módulos y **avisa** con el evento
`iswc:controllers-version` en `window` (el detalle lleva `api`, `version`, `anterior` y
`modulos`) y con la opción `alCambiarVersion`.

### S-CC5 Sólo se cargan los módulos que se piden

Una app puede pedir sólo los módulos que usa (`{ modulos: [...] }`): los demás no se importan.
`conectar` de un módulo que no está cargado avisa con un error claro.

### S-CC6 Un API que no responde da un error claro

Si el API no responde, el manifiesto no valida o el módulo no exporta `crear`, el error dice qué
pasó (no un `undefined` silencioso).

### S-CC7 El módulo publicado funciona en el navegador

Lo que se publica (`dist/cdn/core/cargar-controllers.min.mjs`) funciona en un navegador de
verdad: carga el manifiesto, importa los módulos y hace un `list()` real contra el API.

### S-CC8 Ningún front vuelve a vendorizar los controllers

El detector `detectar-vendor-controllers` (en el kit, y vendorizado en las apps) falla si en el
front queda: `vendor/der/**`, un fichero bajo `vendor/` que use `createClient` o
`ClientController`, un import directo de `@Jeff-Aporta/DER` (o de su CDN) o un `*.schemas.ts` que
redeclare entidades del contrato. Está en el gate de las apps (la plantilla de `create-iswc-app`
lo trae y lo corre en `test:health`).

## Cómo se usa

```ts
import { cargarControllers } from '@jeff-aporta/iswc-base/core/cargar-controllers.js';

const control = await cargarControllers('https://api.miapp.com/api');
const catalogo = control.conectar('catalogo', { token });
const items = await catalogo.controllers['items'].list();

// si el API despliega una versión nueva:
control.vigilar(60_000);           // revalida el manifiesto cada minuto
window.addEventListener('iswc:controllers-version', () => recargarVista());
```

## Dónde vive

| Qué | Ruta |
|---|---|
| La función | `src/core/cargar-controllers.ts` (publicada en `dist/cdn/core/cargar-controllers.min.mjs`) |
| Los tipos | `src/core/schemas/cargar-controllers.schemas.ts` |
| El detector | `src/vendor-distributions/shared/tools/detectar-vendor-controllers.ts` |
| Las pruebas | `agents/tests/core/cargar-controllers.test.ts`, `agents/tests/navegador/controllers-navegador.test.ts`, `agents/tests/gobernanza/detectar-vendor-controllers.test.ts` |

## Lo que NO hace el kit

- No implementa controllers: los consume del API.
- No guarda el token: lo pone la app.
- No reescribe el código de los módulos: sólo los carga.
- No vigila por defecto: la vigilancia es opt-in (`vigilar(ms)` o `{ revalidarMs }`).
