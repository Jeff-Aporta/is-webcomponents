---
title: Auditoría del selector de paletas, teclado y táctil (pal-07)
description: Resultado de verificar las fases 4 y 5 del plan de paletas declarativas contra lo publicado, con evidencia por punto.
tags: [auditoria, paletas, selector, teclado]
---
# Auditoría del selector de paletas (fase 6, `pal-07-auditoria-teclado`)

Fecha: 23-dic-2026. Verificado contra `iswc-ui-kit@6e5dd1896c618376b2a30b41a396719d3cd29178` (main) y `ameh-electronics` main (`5faddfe`).
Plan: [PLAN-paletas-declarativas.md](PLAN-paletas-declarativas.md#fase-6--auditoría-pal-07-auditoria-teclado-depende-de-la-fase-5-solo-lectura).

| Punto | Estado | Evidencia |
| --- | --- | --- |
| A. Móvil: el buscador no toma el foco al abrir tocando | ✅ | e2e `W-PSK-01` (hasTouch/isMobile): foco en una opción (`role=option`), ↓ mueve la opción activa |
| A. Escritorio: el buscador sí tiene el foco al abrir con clic | ✅ | e2e `W-PSK-02` |
| A. Abierto con teclado (Enter sobre el trigger) en móvil: el buscador sí | ✅ | e2e `W-PSK-03` |
| A. Paleta de comandos con la misma regla (`foco-buscador.ts`) | ✅ | e2e `W-PSK-07` (móvil no, escritorio sí, con atajo en móvil sí) |
| A. Otros paneles con buscador (`combobox`, `btn-ref`, `branch-selector`, `segment-picker`, `coupon-list`, `catalog-grid`) | ✅ (no aplica) | `grep -rn "\.focus()" src/js/components`: ninguno enfoca un buscador al abrir; los `focus()` de `combobox` y `btn-ref` devuelven el foco al cerrar o elegir y el campo de `combobox` es el propio campo que se toca |
| B. ArrowDown/ArrowUp con el panel cerrado eligen la siguiente/anterior, aplican `data-palette` y emiten `iswc-palette-change` | ✅ | e2e `W-PSK-04` |
| B. En los extremos no da la vuelta; Home/End; anuncio `aria-live` | ✅ | e2e `W-PSK-05` |
| B. Con el panel abierto las flechas navegan la lista | ✅ | e2e `W-PSK-06` |
| Fichas `.md` con la regla | ✅ | `palette-selector.md` y `command-palette.md` (regla y `open(conTeclado?)`) |
| AMEH: pines al kit `6fa80252` y ui-kit `6e5dd18`, bloque declarativo con 25 paletas explícitas | ✅ | `index.html` de AMEH; 21 tests de `python -m unittest discover -s tests` |
| AMEH: foco en móvil y escritorio, consola limpia | ✅ | Playwright (vista contacto): móvil con foco en una opción, escritorio en el buscador, 25 paletas, 1 selector, sin errores |
| AMEH publicado en GitHub Pages | ✅ | despliegue por push a main |
| AMEH: checkout del VPS (`/root/work/transversales/ameh-electronics`) | ✅ | sincronizado el 2026-12-23 por fast-forward a `5faddfe` (árbol limpio, sin cambios locales ajenos) |

## Apps con el selector y pin del ui-kit sin la fase 4

El selector con teclado y táctil vive en `iswc-ui-kit@6e5dd18…` o posterior. Las páginas que usan `iswc-palette-selector` en el VPS
(`/root/work`) y deben moverse a ese pin (o al vigente de main):

- `projs/crm/front-crm/index.html` y `projs/crm-base/front-crm/index.html`
- `projs/cocontable/api-cocontable/docs/index.html`
- `transversales/muestralo-full/docs/index.html` y `base/muestralo-api/docs/index.html`
- `transversales/iswc-full/base/iswc-docs-kit/index.html` (y sus páginas `docs/pages/*.html`)
- `transversales/iswc-full/base/iswc-data-kit/src/partials/pie-tema.html`

Los pines vigentes en el árbol son mayoritariamente `dc361a07…` y `2257d878…`, anteriores a la fase 4.

## Reparaciones (2026-12-23)

1. AMEH en el VPS: hecho (fast-forward a `5faddfe`).
2. Pines del ui-kit al vigente `e6675216` (gate bajo `flock`):
   - `iswc-docs-kit` main `60271f6` (test:all verde), `iswc-data-kit` main `359314c3` (test:all verde), `DER` main `b9495386` (test:all verde antes de integrar un commit ajeno de docs, sin repetir el gate tras ese merge).
   - `muestralo-crm` (`front-crm` de `projs/crm`): rama `dsh/pal-pines-uikit` (sin push a main). `deno task health` verde; `deno task check` rojo por 5 tipos fuera de `schemas.ts` en `api-crm/src/channels/bot-inbox.ts`, ya rojo en main y ajeno al pin.
   - `muestralo-crm`: la rama `dsh/pal-pines-uikit` (`497d3d38`, sin push a main) arregla además el rojo de `check` (los 5 tipos de `api-crm/src/channels/bot-inbox.ts` pasan a `schemas.ts`). `check` y `health` en verde, y `api-crm` `test:all` en verde. `front-crm` `test:all` sigue con W-E2E-10 y W-E2E-12 rojos: salen idénticos en `origin/main` sin el pin (el arranque de la app no llega a `data-app-ready` en el VPS), así que no son del pin. `projs/crm-base/front-crm` es otro checkout del mismo repo `muestralo-crm`, ya cubierto por esa rama.
   - `muestralo-full` main `f35af2f` y `muestralo-api` main `baa1397` (`test:all` verde). En `muestralo-full`, `npm test` queda con 2 rojos (censo del estándar y unidades de servicios) que salen igual en `origin/main`.
   - `DER` main y ui-kit main: `test:all` completo repetido en verde tras los merges.
   - Aparcado: `api-cocontable/docs` (fuera de foco).
