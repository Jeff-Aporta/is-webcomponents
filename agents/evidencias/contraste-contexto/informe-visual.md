# Auditoría visual: esquinas, divisor, saturación, parecido entre paletas y HTML

Encargo `ctx-09-auditoria-visual` del plan de contraste por contexto. Medido el 26 de diciembre de 2026 en un navegador
real (Chromium) con las páginas de los propios repos. Cubre las reglas R3 (divisor), R4 (esquinas), R5 (saturación),
R6 (distancia entre paletas) y R8 (HTML sin comentarios) en el núcleo, ui-kit, data-kit, docs-kit y DER.

## Resultado

| Regla | Esperado | Medido | Estado |
|---|---|---|---|
| R3 divisor en reposo | 1 px | 1 px, vertical y horizontal | cumple |
| R3 divisor con puntero y al arrastrar | 3 px | 3 px, vertical y horizontal; zona de agarre de 12 px | cumple |
| R4 radio en el navegador | tokens `--iswc-radius` (.25em) y `--iswc-radius-sm` (.125em) | tabla siguiente | cumple |
| R4 radios escritos a mano | 0 | 11, ya corregidos | cumple tras corregir |
| R5 saturación | 42 % como máximo | 42 % | cumple |
| R6 pares por debajo de ΔE2000 12 | 0 | 0 en las 46 paletas (12,25 de mínimo) | cumple, con reserva en oscuro |
| R8 comentarios en HTML fuente | 0 | 0 en los cuatro kits y en `docs` de DER | cumple |

## R4: radio calculado por componente

| Pieza | Radio |
|---|---|
| tarjeta, código, menú desplegado, diálogo, callout | .25em |
| campo, select, botón | .125em |
| visor de Markdown: caja / botón de copiar | .25em / .125em |

Las barras de progreso, píldoras y avatares usan radio completo a propósito.

### Radios a mano encontrados

| Archivo | Había | Ahora |
|---|---|---|
| núcleo `home-cdn.ts`, `ui.preview.ts` | valores fijos | tokens |
| núcleo `slots-pg` (`--pg-radius`) | valor fijo | token |
| data-kit `iswd/editores/iswd-er-editor.ts:874` | .3333em | `--iswc-radius-sm` |
| data-kit `diagrams/utils/diagram-edit.ts:160` | .5em | `--iswc-radius` |
| data-kit `diagrams/utils/diagram-edit.ts:178`, `:190`, `:243` | .3333em y .2857em | `--iswc-radius-sm` |
| data-kit `diagrams/utils/diagram-ficha.ts:89` y su botón de cerrar | .8em y .5em | `--iswc-radius` |
| docs-kit `core/runtime/dialog-host.ts:20` | 0.5rem | `--iswc-radius` |

## R5 y R6: paletas

Medido sobre el catálogo publicado (25 del núcleo y 21 de ui-kit) con `distancia-paletas`: un par se confunde si la marca
queda por debajo de ΔE2000 12 y además el fondo claro y el oscuro por debajo de 8. Hoy no hay ninguno. Desaturar todavía
más dejaría 29 pares confundibles, así que la saturación actual es el límite útil.

Hojas de contacto: `agents/evidencias/paletas/contacto-claro.jpg` y `contacto-oscuro.jpg`, en iswc-ui-kit.

- En claro las 46 se distinguen.
- En oscuro, las de marca casi negra (`iswu-abismo`, `iswu-berenjena`, `iswu-petroleo`, `iswu-musgo`, `iswu-brasa`,
  `iswu-selva-profunda`, `iswu-bosque-nocturno`, `iswu-medianoche-violeta`) se parecen entre sí a simple vista: su relleno
  de marca apenas se separa del fondo. El texto se lee; lo que se pierde es la identidad. Queda abierto: aclarar la marca
  en oscuro o retirarlas es una decisión de diseño.

## SHA de los encargos anteriores

Todos están en `origin/main`: `9b7f6c98` (ctx-01 y ctx-03), `35e024ba` (ctx-02 y ctx-04), `8a6007ab` (ctx-05),
`1688ffe0` (ctx-06) y `64846da1` (ctx-07). El dist que sirve jsDelivr coincide byte a byte con el del repo, en la última versión publicada, en los archivos
comparados: el cargador del núcleo, cuatro componentes de ui-kit, tres archivos de data-kit y el paquete de docs-kit.

## Hallado de paso

En `iswd-gantt` los nombres de las tareas se pintaban encima de las barras: la columna se colocaba a la derecha de su
borde. Corregido en data-kit y vigilado por `W-E2E-CTX-04`.
