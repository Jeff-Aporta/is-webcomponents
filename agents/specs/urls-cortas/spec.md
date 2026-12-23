---
title: Spec — Enlaces cortos (#u-<código>)
tags: [iswc-base, specs]
aliases: [spec]
---

# Spec — Enlaces cortos (`#u-<código>`)

> Plantilla: [[spec.template|../plantillas/spec.template.md]]. Diario: [[lessons|../lessons.md]].

## Contexto

Las apps del ecosistema publican enlaces cortos con el acortador de su server (el plugin `url`
del DER): el enlace público es `sitio.com#u-<tipo>-<código>` (p. ej. el link de un pago o el
acceso de un login por WhatsApp). Ese enlace llega a la app **como fragmento**: el usuario abre
la URL y la app tiene que resolverlo (preguntar al server dónde está el destino) y llevar allí.
Sin eso, el usuario aterriza en la home y no pasa nada; y si el enlace ya no sirve (anulado
porque se generó otro para el mismo pago, consumido por ser de un solo uso, caducado) la app
redirige a un destino que ya no vale.

Cada app lo resolvía por su cuenta o no lo resolvía. Este dominio fija el comportamiento del
**kit** para que cualquier app lo tenga con una llamada y una URL.

## WHAT — comportamiento exigido

### S-UC1 Se detecta el enlace corto y solo él

Al cargar la app (y cada vez que cambie el fragmento), el kit mira el fragmento de la URL. Si es
un enlace corto —`#u-<código>` o `#u-<tipo>-<código>`, el tipo es opcional y va delante— lo
detecta y lo resuelve. Un fragmento que no sea un enlace corto (`#seccion`, `#u-`, `#u-abc-def-`)
no se toca: no se pide nada al server, no se cambia la URL y la app sigue su curso.

### S-UC2 El destino y el estado se piden al server de la app

El estado del enlace se pregunta al server que la app declara, no a un sitio fijo del kit. Del
server se obtiene: el **estado** del enlace (activo, anulado, usado o vencido), el **destino**
(cuando está activo) y si el enlace es de un solo uso. Un enlace que el server no conoce (no
existe), un server que no responde o una respuesta que no se entiende son, para quien abre el
enlace, tres formas de «no se puede seguir». El server debe permitir la consulta desde el origen
de la app (CORS) o estar en el mismo origen.

### S-UC3 Un enlace activo lleva a su destino

Con el enlace activo, el navegador va a su destino. Al terminar, el fragmento ya no está en la
barra de direcciones: recargar la página no vuelve a preguntar por el mismo enlace.

### S-UC4 Un enlace que no se puede seguir NO redirige

Un enlace anulado, ya usado, caducado, inexistente, o un server que no responde: **no** hay
redirección. Se muestra el estado con un componente del kit (`<iswc-empty-state>`), con un texto
que dice el motivo (anulado, usado, caducado, inexistente o «no se pudo comprobar»). Un enlace
de un solo uso, abierto dos veces, la segunda muestra el estado de «usado» en vez de redirigir.
Si el server no responde, el fragmento se queda en la barra: recargar la página vuelve a
intentarlo.

### S-UC5 Cada app declara su server

La app dice dónde está su server (la URL base con la que se resuelven los enlaces cortos): al
iniciar la utilidad o con el atributo `data-url-server` del `<html>`. Si no hay ninguna de las
dos, la utilidad avisa con un error claro al iniciar (no se queda callada resolviendo). Los textos
del estado se pueden cambiar por app.

### S-UC6 Un enlace se resuelve una sola vez

Con el mismo fragmento no se pregunta dos veces: ni por un `hashchange` repetido, ni al recargar
la página con el mismo enlace ya resuelto.

### S-UC7 Los textos salen en el idioma de la página

Los textos del estado (título y explicación) salen en el idioma de la página cuando el kit lo
tiene (español e inglés); si no, en español. La app puede sustituirlos.

## HOW — solo si es contrato

**HOW débil:** la utilidad vive en el núcleo del kit y se apoya en `iswc-empty-state` para
mostrar el estado; el server se pregunta por su API de enlaces cortos (`<server>/url/<código>`,
que devuelve el destino y el estado).

**HOW fuerte** (contrato estricto; cambiarlo exige ADR):

| Pieza | Contrato congelado | Por qué es contrato |
|---|---|---|
| Nombre del módulo en CDN | `core/url-corta.min.mjs` | Las apps lo importan por CDN con SHA |
| API pública | `initUrlCorta(opciones)`, `detectarUrlCorta(fragmento)`, `resolverUrlCorta(código, opciones)` | Las apps llaman la utilidad sin reescribirla |
| Forma del enlace corto | `#u-<código>` y `#u-<tipo>-<código>` | Es el formato que publica el acortador del server |
| Forma del resultado | `{ estado, codigo, destino, url, unSoloUso }` con `estado` ∈ `activo`, `anulado`, `usado`, `vencido`, `inexistente`, `error` | Las apps pueden ramificar por el estado |

## Aceptación

| Caso (WHAT) | Resultado observable | Guardián |
|---|---|---|
| S-UC1 | un fragmento `#u-…` se detecta; cualquier otro no se toca | `agents/tests/core/url-corta.test.ts` |
| S-UC2 | activo, anulado, usado, vencido, inexistente y error de red se distinguen | `agents/tests/core/url-corta.test.ts` |
| S-UC3 | con el enlace activo se navega al destino y el fragmento desaparece | `agents/tests/core/url-corta.test.ts` |
| S-UC4 | sin redirección, se pinta el estado con `<iswc-empty-state>` y su texto | `agents/tests/core/url-corta.test.ts` |
| S-UC5 | el server se toma de la opción o de `data-url-server`; sin ninguno, error claro | `agents/tests/core/url-corta.test.ts` |
| S-UC6 | el mismo enlace no se resuelve dos veces | `agents/tests/core/url-corta.test.ts` |
| S-UC7 | los textos salen traducidos (es/en) y la app puede cambiarlos | `agents/tests/core/url-corta.test.ts` |
| S-UC3, S-UC4 | la demo enseña el flujo entero: el estado se ve y el enlace activo lleva al destino | `demos/helpers/url-corta/_testing/url-corta.test.mjs` |
