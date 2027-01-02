---
title: Inventario de componentes ISWC
tags: [iswc-base, skills]
aliases: [inventario]
---

# Inventario de componentes ISWC

Antes de crear una pieza, búscala aquí: kit base y plugins, 565 en total. Se genera con
`node agents/scripts/inventario.mjs [carpeta de los repos]`; no lo edites a mano. Cómo se usa cada una está en su ficha.

## Jeff-Aporta/is-webcomponents (22)

| Pieza | Para qué | Ficha |
| --- | --- | --- |
| `iswc-demo-section` | Phase W32: homogeneiza TODAS las secciones de un demo. El titulo y el lede quedan flotantes (full-width); el resto del contenido va dentro de una card. El renderer lo aplica automaticamente; rara vez se declara a mano. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/preview/demo-section.md) |
| `iswc-examples-carousel` | Helper W19: carrusel de ejemplos predefinidos para playgrounds. Cada card contiene una instancia real del componente target escalada. Al hacer click, los props del ejemplo se aplican al host target. W19 reusa iswc-card, iswc-button, iswc-icon y iswc-tab-group. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/preview/examples-carousel.md) |
| `iswc-floating` | Building block interno. En producto usa iswc-popover o iswc-tooltip. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/floating.md) |
| `iswc-format` | Formatea un valor según su tipo (fecha, número, bytes o tiempo relativo) con la configuración regional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format.md) |
| `iswc-format-bytes` | Muestra un tamaño en bytes en la unidad legible más adecuada (KB, MB, GB…; alias de iswc-format type="bytes"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-bytes.md) |
| `iswc-format-date` | Muestra una fecha con el formato y la configuración regional indicados (alias de iswc-format type="date"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-date.md) |
| `iswc-format-number` | Muestra un número con separadores, decimales, moneda o porcentaje según la configuración regional (alias de iswc-format type="number"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-number.md) |
| `iswc-icon` | Ícono por nombre (colecciones de Iconify o propias) que hereda el color del texto. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/media/icon.md) |
| `iswc-icon-explorer` | Explorador de familias e iconos de Iconify (catálogo y SVG por lotes desde su API, cacheados en el navegador). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/media/icon-explorer.md) |
| `iswc-intersection-observer` | Emite eventos cuando su contenido entra o sale de la vista (alias de iswc-observer type="intersection"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/intersection-observer.md) |
| `iswc-lightbox` | Visor a pantalla completa para imágenes u otro contenido, con navegación entre elementos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/lightbox.md) |
| `iswc-md-render` | Muestra markdown o HTML en línea con variables {{var}} como chips y edición en el sitio opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/md-render.md) |
| `iswc-mutation-observer` | Emite eventos cuando cambia el DOM de su contenido (alias de iswc-observer type="mutation"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/mutation-observer.md) |
| `iswc-observer` | Observa su contenido (intersección, cambios de tamaño o mutaciones del DOM) y emite eventos al detectarlos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/observer.md) |
| `iswc-offscreen-canvas` | Lienzo que transfiere el control a OffscreenCanvas (y opcionalmente a un Worker). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/offscreen-canvas.md) |
| `iswc-playground` | Escenario de pruebas de un componente con controles para cambiar sus atributos en vivo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/preview/playground.md) |
| `iswc-popover` | Panel flotante con contenido interactivo anclado a un elemento. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/popover.md) |
| `iswc-relative-time` | Muestra cuánto tiempo pasó o falta respecto a ahora («hace 5 minutos») y se actualiza solo (alias de iswc-format type="relative"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/relative-time.md) |
| `iswc-resize-observer` | Emite eventos cuando cambia el tamaño de su contenido (alias de iswc-observer type="resize"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/resize-observer.md) |
| `iswc-slots-pg` | Helper para playgrounds de componentes con slots. Estandar W11: dos tabs (Simple + Slots) con editor por slot y boton Restart. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/preview/slots-pg.md) |
| `iswc-ui` | Utilidad IswcUi: html, adoptCss y define para apps consumidoras del kit. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/ui.md) |
| `iswc-wake-lock` | Mantiene la pantalla encendida con Screen Wake Lock mientras `active` está puesto. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/wake-lock.md) |

## Jeff-Aporta/muestralo-crm (105)

Repo privado: solo los nombres.

- `crm-acceso-telefono`
- `crm-agenda`
- `crm-ai-field`
- `crm-app`
- `crm-app-brand`
- `crm-assistant-rules`
- `crm-assistants`
- `crm-booking-settings`
- `crm-bot-profile`
- `crm-cart-view`
- `crm-charge-settings`
- `crm-chat`
- `crm-chat-adjuntos`
- `crm-chat-attachments`
- `crm-chat-bandeja`
- `crm-chat-borrador`
- `crm-chat-buscar`
- `crm-chat-carrito`
- `crm-chat-charge`
- `crm-chat-composer`
- `crm-chat-compositor`
- `crm-chat-contact`
- `crm-chat-contacto`
- `crm-chat-conversacion`
- `crm-chat-conversation`
- `crm-chat-cost`
- `crm-chat-draft`
- `crm-chat-emojis`
- `crm-chat-inbox`
- `crm-chat-map`
- `crm-chat-mensaje`
- `crm-chat-menu`
- `crm-chat-message`
- `crm-chat-mode`
- `crm-chat-modo`
- `crm-chat-notes`
- `crm-chat-observaciones`
- `crm-chat-observations`
- `crm-chat-pedir-ia`
- `crm-chat-presentador`
- `crm-chat-presenter`
- `crm-chat-recomendaciones`
- `crm-chat-variaciones`
- `crm-client-avatar`
- `crm-companies`
- `crm-company`
- `crm-company-accounts`
- `crm-company-catalog`
- `crm-company-channels`
- `crm-company-data`
- `crm-company-filter`
- `crm-company-look`
- `crm-company-modules`
- `crm-company-new`
- `crm-company-notifications`
- `crm-company-orders`
- `crm-company-profiles`
- `crm-company-retention`
- `crm-company-settings`
- `crm-company-team`
- `crm-contactos`
- `crm-contacts`
- `crm-creator`
- `crm-dashboard`
- `crm-demo`
- `crm-effects`
- `crm-empresa`
- `crm-errores`
- `crm-errors`
- `crm-guides`
- `crm-health`
- `crm-infinity`
- `crm-inline-image`
- `crm-legal`
- `crm-list-query`
- `crm-notificaciones`
- `crm-notifications`
- `crm-order-pad`
- `crm-pagos`
- `crm-pagos-cobros`
- `crm-pagos-resumen`
- `crm-pagos-saldo`
- `crm-pagos-transacciones`
- `crm-pagos-wompi`
- `crm-payment-gateways`
- `crm-payment-split`
- `crm-payment-totals`
- `crm-payment-view`
- `crm-payments-transactions`
- `crm-payments-wompi`
- `crm-phone-access`
- `crm-prep-groups`
- `crm-profile-advice`
- `crm-queue`
- `crm-rates`
- `crm-resources`
- `crm-salud`
- `crm-split-editor`
- `crm-spot-grid`
- `crm-texture-editor`
- `crm-ticket-history`
- `crm-ticket-sheet`
- `crm-tickets`
- `crm-tiquetes`
- `crm-transfer-accounts`

## Jeff-Aporta/muestralo-cli (43)

Sin descripción propia (piezas internas o de una app):

- `m2-app`
- `m2-booking`
- `m2-booking-view`
- `m2-boton-whatsapp`
- `m2-calificar`
- `m2-carrito`
- `m2-cart`
- `m2-cart-view`
- `m2-catalog`
- `m2-catalog-view`
- `m2-catalogo`
- `m2-chat`
- `m2-checkout`
- `m2-checkout-view`
- `m2-collection-view`
- `m2-estado-pedido`
- `m2-fuera-servicio`
- `m2-hero`
- `m2-item-card`
- `m2-item-detail`
- `m2-item-detalle`
- `m2-order-status`
- `m2-order-view`
- `m2-out-of-service`
- `m2-pago`
- `m2-payment`
- `m2-payment-view`
- `m2-perfil`
- `m2-profile`
- `m2-rating`
- `m2-recomendados`
- `m2-recommended`
- `m2-reserva`
- `m2-seccion`
- `m2-section`
- `m2-vista-carrito`
- `m2-vista-catalogo`
- `m2-vista-checkout`
- `m2-vista-cobro`
- `m2-vista-pago`
- `m2-vista-pedido`
- `m2-vista-reserva`
- `m2-whatsapp-button`

## Jeff-Aporta/iswc-ui-kit (197)

| Pieza | Para qué | Ficha |
| --- | --- | --- |
| `iswc-ai-chat-panel` | El panel de pregunta y respuesta sobre los datos del negocio: la persona pregunta en lenguaje natural y la respuesta trae el dato y el gráfico que lo respalda. Es de solo lectura: no escribe en la base de datos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/ai-chat-panel.md) |
| `iswc-ai-tool` | Una herramienta de IA que corre en el navegador: OCR, voz a texto, traducción, quitar fondo y diez más, elegida por props. Con panel, es el botón de IA: abre la conversación y cada respuesta trae su gráfico. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/ai-tool.md) |
| `iswc-api-credentials` | La credencial de una integración: la guarda en la base de datos del navegador, la enmascara y avisa si la copia falla. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/api-credentials.md) |
| `iswc-app-nav` | Filas de pestañas para la barra de una app: primaria + secundarias dependientes, APG y repintado sin recrear iconos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/app-nav.md) |
| `iswc-app-shell` | Armazón de app: barra fija (marca, pestañas, sesión) y vista con scroll propio. Layout completo con iswc-app-nav e iswc-session-menu. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/app-shell.md) |
| `iswc-avatar` | Avatar de usuario con imagen, iniciales o ícono, y estado opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/avatar.md) |
| `iswc-badge` | Insignia pequeña para contadores o estados, sola o superpuesta sobre otro elemento. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/badge.md) |
| `iswc-barcode` | Genera un código de barras en SVG a partir de un texto. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/barcode.md) |
| `iswc-barcode-scanner` | Decodifica QR/EAN con `BarcodeDetector` sobre la cámara. No genera códigos: eso es `iswc-barcode` / `iswc-qrcode`. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/barcode-scanner.md) |
| `iswc-block-layout` | Puente del nombre viejo: el layout en bloque es el modo bloque de iswc-flex-layout (display="block"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/block-layout.md) |
| `iswc-branch-selector` | El selector de local de una cadena: la jerarquía (cadena, zona y local) y el aviso del alcance de los datos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/locales/branch-selector.md) |
| `iswc-breadcrumb` | Ruta de migas de pan que muestra dónde está el usuario y permite volver a niveles anteriores. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/breadcrumb.md) |
| `iswc-breadcrumb-item` | Paso individual de una ruta de migas de pan, con enlace o como posición actual. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/breadcrumb-item.md) |
| `iswc-button` | Botón de acción con variantes, colores, tamaños, íconos al inicio o al final, estado de carga y modo enlace. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/button.md) |
| `iswc-button-group` | Agrupa botones relacionados en una barra (unidos, segmentados o separados), con orientación horizontal o vertical y una etiqueta accesible para el grupo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/button-group.md) |
| `iswc-callout` | Recuadro destacado para avisos dentro del contenido (marca, neutro, éxito, advertencia o peligro), con ícono, título y cuerpo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/callout.md) |
| `iswc-card` | Tarjeta contenedora con encabezado, cuerpo, pie e imagen opcionales para agrupar información relacionada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/card.md) |
| `iswc-carousel` | Carrusel de diapositivas con flechas, indicadores y avance automático opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/carousel.md) |
| `iswc-carousel-item` | Diapositiva individual de un iswc-carousel. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/carousel-item.md) |
| `iswc-cart` | El carrito: las líneas del pedido, la cantidad de cada una, la nota por ítem y los totales (subtotal, descuento y total). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/cart/cart.md) |
| `iswc-cash-count` | El conteo de efectivo por denominación: cuenta el dinero de la caja, muestra la diferencia con lo esperado y cierra el conteo solo si la diferencia está justificada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/cash/cash-count.md) |
| `iswc-cash-session` | El turno y la caja: abre el turno con el efectivo inicial, muestra los movimientos y lo cierra con el cierre X y el Z. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/cash/cash-session.md) |
| `iswc-catalog-grid` | Grilla del catálogo: productos por categoría, con precio y disponibilidad, filtro por texto y la marca del agotado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/catalog/catalog-grid.md) |
| `iswc-cdn-snippet` | Panel con el fragmento mínimo para usar un componente desde el CDN, listo para copiar. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/cdn-snippet.md) |
| `iswc-check-icon-button` | Botón de ícono que alterna entre marcado y desmarcado (como un interruptor compacto), con estado accesible y evento de cambio. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/check-icon-button.md) |
| `iswc-checkbox` | Casilla de verificación que participa en formularios (FormData y validación) con estado indeterminado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/checkbox.md) |
| `iswc-checkout-sheet` | La hoja de cobro: la forma de pago, el descuento, la propina y el resumen (el consumo, el descuento, la propina y el total). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/checkout/checkout-sheet.md) |
| `iswc-code` | Editor de código con resaltado nativo, temas, formateo y marcas, con API para pasar de código a JSON y viceversa. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/code/code.md) |
| `iswc-color-picker` | Selector de color que participa en formularios, con paleta, entrada hexadecimal y vista previa. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/color-picker.md) |
| `iswc-combobox` | Campo de texto con lista de opciones filtrable mientras se escribe. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/combobox.md) |
| `iswc-command-palette` | Paleta de comandos que se abre con Ctrl+K o Cmd+K para buscar y ejecutar acciones. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/overlays/command-palette.md) |
| `iswc-confirm-modal` | Alias de iswc-dialog en modo confirmación: el mensaje, los botones de aceptar y cancelar y la verificación de texto los pone el diálogo (grupo 9 del plan del ecosistema, 11-dic-2026). Puente hasta el 11-dic-2027. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/confirm-modal.md) |
| `iswc-context-menu` | Menú emergente que se abre con clic derecho sobre un elemento objetivo (o sobre el propio componente) y lista acciones. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/context-menu.md) |
| `iswc-copy-button` | Botón que copia un texto al portapapeles y confirma el resultado con su propio mensaje de éxito o error. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/copy-button.md) |
| `iswc-coupon-list` | La lista de cupones: la vigencia, el estado, los usos y el historial de canje de cada uno. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/crm/coupon-list.md) |
| `iswc-courier-list` | La lista de repartidores: cada uno con su estado (libre, ocupado, en descanso o fuera de línea), la carga que tiene asignada y el último punto al que llegó. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/delivery/courier-list.md) |
| `iswc-csv-edit` | Editor de archivos CSV en forma de tabla: editar celdas, agregar o quitar filas y columnas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/csv-edit.md) |
| `iswc-csv-view` | Hoja interna de iswc-file-view e iswc-file-edit: la vista de CSV que monta el despachador. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/csv-view.md) |
| `iswc-customer-profile` | La ficha del cliente: sus datos, el historial de compra, los canjes y el valor acumulado (las compras anuladas no suman). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/crm/customer-profile.md) |
| `iswc-date-field` | Editor por secciones (pieza interna de iswc-date-input): el mismo campo con type=date o type=datetime. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-field.md) |
| `iswc-date-input` | Campo de fecha que abre un calendario en un panel para elegir el día. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-input.md) |
| `iswc-date-picker` | Pieza interna de iswc-date-input: el calendario que se abre en el panel. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-picker.md) |
| `iswc-date-range-input` | Dos campos de fecha (inicio y fin) con un calendario de rango en un panel. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-range-input.md) |
| `iswc-date-range-picker` | Pieza interna de iswc-date-range-input: el calendario de rango (un scroll continuo con los meses del rango). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-range-picker.md) |
| `iswc-date-time-field` | Alias de iswc-date-field: el mismo editor por secciones con type=datetime (fecha y hora). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-time-field.md) |
| `iswc-date-time-input` | Alias de iswc-date-input: el mismo campo con type=datetime (fecha y hora). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/date-time-input.md) |
| `iswc-delivery-board` | La bandeja de delivery: una columna por estado (recibido, en preparación, en camino y entregado), con el canal de cada pedido y la aceptación automática de los que llegan. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/delivery/delivery-board.md) |
| `iswc-delivery-zone-map` | El mapa de las zonas de despacho: los polígonos de las zonas, la tarifa de cada una y la zona que queda dibujada (la elegida). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/delivery/delivery-zone-map.md) |
| `iswc-demo` | Puente del nombre viejo: la caja de ejemplo es parte del shell iswc-doc-demo (la demo de una app tiene UNA pieza). Se retira del registro el 12-dic-2027. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/demo.md) |
| `iswc-details` | Bloque plegable con un resumen siempre visible que muestra u oculta su contenido, con animación y control por teclado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/details.md) |
| `iswc-dialog` | Ventana modal con foco atrapado, cierre por Escape o clic fuera (opcional), y ranuras para título, contenido y acciones. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/dialog.md) |
| `iswc-digital-clock` | Alias de iswc-time-clock: el mismo reloj con mode=digital (la lista de horas o las columnas). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/digital-clock.md) |
| `iswc-discount-control` | Los descuentos y las promociones que aplican a un importe: los lista, deja aplicar uno y calcula el importe del descuento y el total que queda. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/discount-control.md) |
| `iswc-divider` | Línea divisoria horizontal o vertical, con texto opcional en el centro. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/divider.md) |
| `iswc-doc-demo` | Shell homogéneo de documentación/demo reutilizable (barra, nav, preview). La propia galería es el ejemplo vivo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/doc-demo.md) |
| `iswc-doc-editor` | EL editor de documentos: por bloques (Notion) o en markdown, con su modo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/doc-editor.md) |
| `iswc-dock` | Barra de íconos al estilo del Dock de macOS que agranda los elementos cercanos al puntero. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/dock.md) |
| `iswc-dock-item` | Elemento de un iswc-dock con ícono y etiqueta que crece al acercar el puntero. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/dock-item.md) |
| `iswc-docx-view` | Hoja interna de iswc-file-view e iswc-file-edit: la vista de DOCX que monta el despachador. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/docx-view.md) |
| `iswc-drawer` | Panel lateral deslizable (izquierda, derecha, arriba o abajo) para navegación o formularios sin salir de la vista. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/drawer.md) |
| `iswc-dropdown` | Menú desplegable anclado a un botón disparador, con navegación por teclado y cierre al hacer clic fuera. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/dropdown.md) |
| `iswc-dropdown-item` | Opción de un menú desplegable: texto, ícono y estado deshabilitado; al elegirla emite su selección al menú. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/dropdown-item.md) |
| `iswc-dropzone` | Zona para arrastrar y soltar archivos, con vista previa, cola y progreso por archivo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/dropzone.md) |
| `iswc-duration-picker` | Selector de duración en horas, minutos y segundos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/duration-picker.md) |
| `iswc-empty-state` | Estado vacío, cargando o error de una lista o un panel, con acción opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/empty-state.md) |
| `iswc-fab` | Botón de acción flotante (FAB) fijo en una esquina de la pantalla para la acción principal de la vista. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/fab.md) |
| `iswc-figure` | Figura de contenido: imagen + pie + enlace «abrir en una pestaña nueva». | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/figure.md) |
| `iswc-file-edit` | Editor de archivos que elige el editor adecuado según el tipo (texto, CSV…). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/file-edit.md) |
| `iswc-file-input` | Campo para elegir archivos desde el equipo que participa en formularios, con lista de seleccionados. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/file-input.md) |
| `iswc-file-view` | Visor de archivos que elige el visor adecuado según el tipo (texto, CSV, Word, PowerPoint…). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/file-view.md) |
| `iswc-fiscal-document-list` | El historial de documentos fiscales: la lista de lo emitido, con el filtro por fecha, por tipo y por estado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/fiscal/fiscal-document-list.md) |
| `iswc-fiscal-document-view` | El documento fiscal: el QR, el folio, el CUFE y los datos del emisor, listo para imprimir y para reimprimir. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/fiscal/fiscal-document-view.md) |
| `iswc-flex-layout` | Contenedor flexible con una pieza por función: fila o columna, y su modo bloque (`display="block"`). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/flex-layout.md) |
| `iswc-floor-plan` | El plano del salón: las mesas se arrastran, cada una tiene su estado y su sector, y el plano filtra por sector. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/floor-plan.md) |
| `iswc-full-calendar` | Calendario completo con vistas de día, semana y mes para ver y gestionar eventos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/full-calendar.md) |
| `iswc-grid-layout` | Contenedor de rejilla con una pieza por función: celdas de igual ancho o con lista de tracks propia. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/grid-layout.md) |
| `iswc-heading` | Título de sección (h1 a h6) con la tipografía y los tamaños del sistema de diseño. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/heading.md) |
| `iswc-image-editor` | Editor de imagen para recortar, hacer zoom y rotar antes de guardar. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/image-editor.md) |
| `iswc-inline-edit` | Texto que se convierte en campo editable al hacer clic y guarda o cancela el cambio en el sitio. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/inline-edit.md) |
| `iswc-input` | Campo de texto que participa en formularios, con etiqueta, ayuda, error, prefijos y sufijos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/input.md) |
| `iswc-integration-catalog` | El catálogo de integraciones: filtrable por país, por categoría y por estado, con la ficha de cada una. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/integraciones/integration-catalog.md) |
| `iswc-json-dialog` | Diálogo para ver o editar un documento JSON, con validación mientras se escribe. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/overlays/json-dialog.md) |
| `iswc-kds-board` | El tablero de la cocina: una columna por estación, con el cronómetro de cada comanda, la alerta de retraso, el timbre del pedido nuevo y el marcado de «listo». | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/kds/kds-board.md) |
| `iswc-loading` | Alias de iswc-spinner: el mismo anillo con la etiqueta (el texto). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/loading.md) |
| `iswc-login` | Puerta de acceso single o multi-cuenta con cambio de contraseña, cierre global y auditoría de sesiones; emite eventos y deja la validación al servidor. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/login.md) |
| `iswc-login-dropdown` | Alias de iswc-session-menu: el acceso compacto en un desplegable (usuario/contraseña o token y elección entre opciones). Emite iswc-login-submit; no hace fetch. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/login-dropdown.md) |
| `iswc-login-gate` | Cortina de acceso: contenido público + login antes de revelar la parte protegida. Reusa iswc-login. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/login-gate.md) |
| `iswc-main` | Contenedor principal desplazable de la página, equivalente a la etiqueta main. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/main.md) |
| `iswc-masked-input` | Campo con formato aplicado mientras se escribe (tarjeta, fecha, teléfono…) a partir de un patrón. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/masked-input.md) |
| `iswc-md-editor` | Alias de iswc-doc-editor: el mismo editor con el modo markdown fijado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/md-editor.md) |
| `iswc-media-assign` | La imagen de cada producto (o de cada nodo de la jerarquía): la galería, la vista previa y el guardado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/media-assign.md) |
| `iswc-media-recorder` | Graba cámara, micrófono o pantalla (`getDisplayMedia`) con `MediaRecorder` y entrega un Blob. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/media-recorder.md) |
| `iswc-mega-menu` | Menú amplio de varias columnas con encabezados y enlaces, para portales con mucho contenido. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/mega-menu.md) |
| `iswc-mention` | Campo de texto que sugiere usuarios o etiquetas al escribir @ o #. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/mention.md) |
| `iswc-modifier-picker` | Los extras de un producto: los lista con su precio, deja elegir entre un mínimo y un máximo, admite una nota por ítem y suma el precio de los extras al del producto. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/modifier-picker.md) |
| `iswc-money-input` | Campo de importe con su moneda y sus decimales: normaliza lo que se escribe y avisa del valor normalizado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/money-input.md) |
| `iswc-month-calendar` | Pieza interna de iswc-date-picker: la rejilla de los doce meses. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/month-calendar.md) |
| `iswc-offline-indicator` | El estado de conexión (en línea, caída o forzado) y el aviso del riesgo de perder información. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/offline/offline-indicator.md) |
| `iswc-opcion` | Declaración de una opción de iswc-opciones: valor, etiqueta, icono, tono y estado deshabilitado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/opcion.md) |
| `iswc-opciones` | Panel de opciones o de confirmación que elige superficie según el ancho: hoja inferior en móvil, desplegable anclado al disparador o modal centrado en escritorio. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/opciones.md) |
| `iswc-option` | Opción de una lista de iswc-select o iswc-combobox, con valor y etiqueta. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/option.md) |
| `iswc-order-void` | Anula una orden cerrada y reinicia sus pagos, con motivo obligatorio y aviso. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/ventas/order-void.md) |
| `iswc-page-header` | Cabecera de una vista: ícono, título, subtítulo, acciones e ilustración opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/page-header.md) |
| `iswc-pager` | Alias de iswc-pagination con el modo prev-next ya fijado (puente con fecha: se retira del registro el 12-dic-2027). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/pager.md) |
| `iswc-pagination` | LA pieza de la paginación: pista de números (mode="numbers"), pie de tabla (mode="range") y anterior/siguiente con título (mode="prev-next"). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/pagination.md) |
| `iswc-palette-selector` | Selector de las 25 paletas del kit (agrupadas por familia, con buscador y muestras de identidad) y del modificador Panda; recuerda la elección. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/palette-selector.md) |
| `iswc-parallax-collage` | Collage por capas con parallax opcional: desplazar, rotar o separar en profundidad. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/parallax-collage.md) |
| `iswc-pdf-viewer` | Visor de PDF con el visor nativo del navegador y modo avanzado opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/overlays/pdf-viewer.md) |
| `iswc-person` | Una persona en línea: avatar con iniciales, nombre y detalle. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/person.md) |
| `iswc-pin-input` | Campo de código PIN u OTP con una casilla por dígito y avance automático. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/pin-input.md) |
| `iswc-popconfirm` | Alias de iswc-dialog en modo confirmación: el mensaje, los botones de aceptar y cancelar y la verificación de texto los pone el diálogo (grupo 9 del plan del ecosistema, 11-dic-2026). Desde el 11-dic-2026 la confirmación es un diálogo, no un globo anclado. Puente hasta el 11-dic-2027. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/popconfirm.md) |
| `iswc-pptx-view` | Hoja interna de iswc-file-view e iswc-file-edit: la vista de PPTX que monta el despachador. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/pptx-view.md) |
| `iswc-prefs-clear` | Botón que deja la app como en su primera carga: borra todo lo que el kit guarda (llaves iswc:) y sus cachés en memoria. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/prefs-clear.md) |
| `iswc-prep-checklist` | El checklist de preparación de un plato: los puntos de su receta, con los que ya están hechos marcados. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/kds/prep-checklist.md) |
| `iswc-preview-component` | Shell que monta una definición JSON de la galería. La propia galería es el ejemplo vivo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/preview-component.md) |
| `iswc-preview-controls` | Panel de knobs del playground. La galería le pasa spec y escucha iswc-controls-change. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/preview-controls.md) |
| `iswc-progress-bar` | Alias de iswc-progress-ring: la misma pieza con shape=bar (la barra de progreso, determinada o indeterminada). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/progress-bar.md) |
| `iswc-progress-ring` | El progreso es una pieza con dos formas: el anillo (por defecto) y la barra (shape=bar). La medida va de min a max. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/progress-ring.md) |
| `iswc-promotion-builder` | El asistente de creación de una promoción: tres pasos (beneficio, audiencia y especificaciones) con el resumen lateral y el guardado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/crm/promotion-builder.md) |
| `iswc-proof-of-delivery` | La prueba de una entrega: pide el código de cuatro dígitos, admite una foto de evidencia y cierra la entrega solo si el código coincide. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/delivery/proof-of-delivery.md) |
| `iswc-qrcode` | Genera un código QR en SVG a partir de un texto o enlace, con su caducidad y su revocación (el QR de una mesa o de una caja). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/qrcode.md) |
| `iswc-radio` | Opción de radio dentro de un iswc-radio-group, que es quien publica el valor al formulario. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/radio.md) |
| `iswc-radio-group` | Grupo de opciones de radio que participa en formularios: guarda el valor de la opción elegida. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/radio-group.md) |
| `iswc-rating` | Valoración con estrellas u otros íconos que participa en formularios. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/rating.md) |
| `iswc-reservation-board` | La agenda de reservas por día: la lista del día, el estado de cada reserva, el filtro por estado y por turno y la ficha de la reserva elegida. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/reservas/reservation-board.md) |
| `iswc-reservation-form` | El alta y la edición de una reserva: la fecha, la hora, la mesa, el turno y el cliente. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/reservas/reservation-form.md) |
| `iswc-rte` | Editor de texto enriquecido con barra de formato (negrita, listas, enlaces…). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/rte.md) |
| `iswc-scroller` | Contenedor desplazable con flechas y sombras que indican que hay más contenido a los lados. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/scroller.md) |
| `iswc-scrollspy` | Resalta en un índice la sección que está visible mientras se desplaza la página. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/scrollspy.md) |
| `iswc-seat-panel` | El panel de una mesa: la abre y la cierra, le asigna el garzón y lista los comensales con su cuenta. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/seat-panel.md) |
| `iswc-segment-picker` | Elige la audiencia de una promoción: un grupo de clientes, un segmento (con su criterio a la vista) o nadie. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/crm/segment-picker.md) |
| `iswc-select` | Lista desplegable de opciones que participa en formularios y nunca queda recortada por el contenedor. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/select.md) |
| `iswc-semantic-search` | Botón de búsqueda global que abre la paleta de comandos con orden por significado inyectado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/overlays/semantic-search.md) |
| `iswc-session-menu` | La sesión en la barra: una pieza con dos modos (login = el acceso; session = avatar, perfil, items propios y Cerrar sesión con iswc-logout). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/session-menu.md) |
| `iswc-share-button` | Comparte título, texto y URL con las apps nativas (Web Share). Si no hay share, copia al portapapeles. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/share-button.md) |
| `iswc-shift-prices` | Las reglas de precio por turno o franja: la lista, la que se aplica (con el total que queda) y el aviso de las que se solapan. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/cash/shift-prices.md) |
| `iswc-signature` | Pad para firmar a mano con el dedo o el ratón que exporta la firma a PNG o SVG. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/signature.md) |
| `iswc-skeleton` | Bloque de carga (esqueleto) que ocupa el lugar del contenido mientras llega. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/skeleton.md) |
| `iswc-slider` | Control deslizante para elegir un valor o un rango numérico que participa en formularios. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/slider.md) |
| `iswc-speech` | Dictado (`SpeechRecognition`) y lectura (`SpeechSynthesis`) con `lang` del documento. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/speech.md) |
| `iswc-speed-dial` | Botón flotante que al activarse despliega en abanico un grupo de acciones secundarias. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/speed-dial.md) |
| `iswc-speed-dial-action` | Acción individual del abanico de un iswc-speed-dial, con ícono y etiqueta. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/actions/speed-dial-action.md) |
| `iswc-spinner` | Indicador giratorio de carga: el anillo, su etiqueta y su modo capa. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/spinner.md) |
| `iswc-split-bill` | La división de la cuenta: en partes iguales o por monto, y el reparto del total entre las personas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/checkout/split-bill.md) |
| `iswc-split-panel` | Divide el espacio en dos paneles redimensionables con un separador arrastrable, horizontal o vertical. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/split-panel.md) |
| `iswc-status-pill` | Pastilla de una línea para un paso de un proceso: pendiente, hecho o error. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/status-pill.md) |
| `iswc-stepper` | Indicador de pasos de un proceso (asistente) que marca el paso actual y los completados. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/stepper.md) |
| `iswc-stepper-step` | Paso individual de un iswc-stepper con número, título y estado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/stepper-step.md) |
| `iswc-stream-bubble` | Burbuja de una respuesta que llega por partes, con estado, pasos previos y markdown ligero. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/stream-bubble.md) |
| `iswc-switch` | Interruptor de encendido y apagado que participa en formularios. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/switch.md) |
| `iswc-sync-queue` | La cola de lo pendiente de sincronizar: lo que falta por salir, en orden de salida y con reintento. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/sincronizacion/sync-queue.md) |
| `iswc-tab` | Pestaña de un iswc-tab-group que activa su panel al seleccionarla. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/tab.md) |
| `iswc-tab-group` | Grupo de pestañas que muestra un panel a la vez, con navegación por teclado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/tab-group.md) |
| `iswc-tab-panel` | Panel de contenido asociado a una pestaña de un iswc-tab-group. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/tab-panel.md) |
| `iswc-table-chip` | La pastilla de una mesa: su número, su capacidad, su sector y su estado, con la «R» de la reservada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/layout/table-chip.md) |
| `iswc-tag` | Etiqueta compacta para categorías o filtros, con color y opción de quitarla. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/tag.md) |
| `iswc-tenant-selector` | Selector del cliente activo: elige el cliente y dice su jerarquía y qué datos cambian. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/tenant-selector.md) |
| `iswc-textarea` | Área de texto de varias líneas que participa en formularios, con contador y auto-alto. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/textarea.md) |
| `iswc-theme-img` | Imagen que cambia de versión según el tema claro u oscuro activo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/theme-img.md) |
| `iswc-theme-toggle` | Interruptor entre tema claro y oscuro que aplica el tema a la página y lo recuerda. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/theme-toggle.md) |
| `iswc-ticket-item-row` | La línea de comanda: el plato, la cantidad, la nota de cocción (en rojo) y el estado de preparación. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/kds/ticket-item-row.md) |
| `iswc-ticket-preview` | La vista imprimible de la comanda o la precuenta: los ítems, las notas y los totales, con la forma de un papel. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/ticket/ticket-preview.md) |
| `iswc-time-clock` | El reloj de la hora: el disco (mode=analog) o la lista y las columnas (mode=digital). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/time-clock.md) |
| `iswc-time-field` | Pieza interna de iswc-time-input: el editor de hora por secciones con el teclado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/time-field.md) |
| `iswc-time-input` | Campo de hora que abre un panel para elegir horas y minutos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/time-input.md) |
| `iswc-time-range-dial` | Selector de una franja horaria (inicio → fin) sobre un reloj circular de 24 h, con la duración de la franja en el centro. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/time-range-dial.md) |
| `iswc-tips-input` | La propina de un cobro: por porcentaje sobre el consumo o por importe escrito, con la sugerencia y el cálculo sobre el consumo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/tips-input.md) |
| `iswc-toast` | Contenedor de notificaciones emergentes temporales apiladas en una esquina de la pantalla. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/toast.md) |
| `iswc-toast-item` | Notificación emergente individual con color, mensaje, acción opcional y cierre automático. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/toast-item.md) |
| `iswc-tooltip` | Globo de ayuda contextual que aparece al pasar el puntero o enfocar el elemento al que está anclado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/feedback/tooltip.md) |
| `iswc-tree` | Árbol jerárquico de elementos que se expanden y contraen, con selección. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/tree.md) |
| `iswc-tree-item` | Nodo de un iswc-tree que puede contener hijos, expandirse y seleccionarse. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/tree-item.md) |
| `iswc-tree-view` | Jerarquía con arrastre entre ramas y estado por nodo: la mesa se mueve de sector y conserva su estado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/navigation/tree-view.md) |
| `iswc-txt-edit` | Editor de archivos de texto plano. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/txt-edit.md) |
| `iswc-txt-view` | Hoja interna de iswc-file-view e iswc-file-edit: la vista de texto plano que monta el despachador. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/files/txt-view.md) |
| `iswc-video` | Nucleo interno de iswc-video-playlist: el video con chrome propio (play, progreso con buffer, volumen, velocidad, pantalla completa y picture-in-picture). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/video.md) |
| `iswc-video-playlist` | El video es UNA pieza: el reproductor con lista (el nucleo iswc-video pinta el chrome). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/media/video-playlist.md) |
| `iswc-window` | Ventana flotante de estilo escritorio que se puede mover, redimensionar, minimizar y cerrar. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/overlays/window.md) |
| `iswc-year-calendar` | Pieza interna de iswc-date-picker: la rejilla de anos. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswu/forms/year-calendar.md) |
| `iswm-estudio-medios` | El shell de la vista «estudio»: los componentes de medios del plugin, juntos en una página. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-ui-kit/main/src/js/components/iswm/estudio/iswm-estudio-medios.md) |

Sin descripción propia (piezas internas o de una app):

- `iswc-adaptive-menu`
- `iswc-angle-dial`
- `iswc-balance-bars`
- `iswc-batch-bar`
- `iswc-btn-ref`
- `iswc-color-range`
- `iswc-file-explorer`
- `iswc-list-query`
- `iswc-motion-toggle`
- `iswc-node-card`
- `iswc-palette-adjust`
- `iswc-price`
- `iswc-shortcut-bar`
- `iswc-shortcut-editor`
- `iswc-split-button`
- `iswc-sticky-board`
- `iswc-sticky-note`

## Jeff-Aporta/iswc-data-kit (64)

| Pieza | Para qué | Ficha |
| --- | --- | --- |
| `iswc-ag-grid` | Rejilla de datos avanzada: ordenar, filtrar, agrupar, redimensionar columnas y editar celdas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/ag-grid.md) |
| `iswc-audit-trail` | La trazabilidad de los movimientos: quién los hizo, cuándo, qué cambió y desde qué local, con los filtros por local, por usuario y por acción. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/audit-trail.md) |
| `iswc-bar-chart` | Gráfica de barras verticales u horizontales, agrupadas o apiladas, en SVG. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/bar-chart.md) |
| `iswc-bubble-chart` | Gráfica de burbujas: puntos en dos ejes cuyo tamaño representa una tercera magnitud. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/bubble-chart.md) |
| `iswc-bulk-clone-progress` | El progreso de la clonacion masiva entre locales con su historial y su estado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/bulk-clone-progress.md) |
| `iswc-chart` | Motor de gráficas en SVG sin dependencias (barras, líneas, áreas…) a partir de series de datos declarativas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/chart.md) |
| `iswc-data-grid` | Tabla de datos con columnas configurables, orden, filtro, paginación y selección de filas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/data-grid.md) |
| `iswc-doughnut-chart` | Gráfica de dona que muestra la proporción de cada parte respecto al total, con hueco central. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/doughnut-chart.md) |
| `iswc-export-bar` | Exporta el conjunto filtrado a CSV y a Excel y avisa del estado de la descarga. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/export-bar.md) |
| `iswc-funnel-chart` | Gráfica de embudo para etapas sucesivas de un proceso y su caída entre una y otra. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/funnel-chart.md) |
| `iswc-gauge` | Medidor circular que muestra un porcentaje o un valor dentro de un rango. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/gauge.md) |
| `iswc-heatmap` | Mapa de calor: matriz de celdas coloreadas según su valor numérico. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/data-viz/heatmap.md) |
| `iswc-kanban` | Tablero kanban con columnas y tarjetas que se arrastran entre columnas para cambiar su estado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/kanban.md) |
| `iswc-kanban-card` | Tarjeta de un tablero kanban que representa una tarea y se arrastra entre columnas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/kanban-card.md) |
| `iswc-kanban-column` | Columna de un tablero kanban: título, contador y la lista de tarjetas que contiene. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/kanban-column.md) |
| `iswc-kpi-dashboard` | Tablero de indicadores: la variación contra el periodo anterior y un gráfico por indicador. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/kpi-dashboard.md) |
| `iswc-line-chart` | Gráfica de líneas para series a lo largo de un eje continuo, con puntos y área opcional. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/line-chart.md) |
| `iswc-map-marker` | Marcador posicionado por coordenadas dentro de un iswc-maps, con contenido emergente. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/data-viz/map-marker.md) |
| `iswc-maps` | Visualizador geográfico de mapas con marcadores, zoom y desplazamiento. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/data-viz/maps.md) |
| `iswc-meta-list` | Lista de metadatos clave → valor agrupada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/meta-list.md) |
| `iswc-permission-matrix` | Matriz de roles por permiso: cada fila es un rol y cada columna un permiso; la celda se cambia y queda avisada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/permission-matrix.md) |
| `iswc-pie-chart` | Gráfica circular de torta que reparte un total en porciones proporcionales. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/pie-chart.md) |
| `iswc-pivot-table` | Puente (11-dic-2026): alias de iswc-data-grid, la tabla dinamica por filas y columnas con una medida agregada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/pivot-table.md) |
| `iswc-polar-area-chart` | Gráfica de área polar: sectores de igual ángulo cuyo radio indica el valor. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/polar-area-chart.md) |
| `iswc-purchase-order` | Orden de compra con lineas, cantidades, proveedor, total y la lista de las ordenes guardadas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/purchase-order.md) |
| `iswc-radar-chart` | Gráfica de radar para comparar varias magnitudes de una o más series sobre ejes radiales. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/radar-chart.md) |
| `iswc-receiving-sheet` | El ingreso de una factura o de la mercadería: reparte las líneas entre bodegas y calcula el stock que queda en cada una. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/receiving-sheet.md) |
| `iswc-recipe-editor` | El escandallo de una receta: los insumos, el rendimiento, el costo y el margen del plato. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/recipe-editor.md) |
| `iswc-report-filters` | Barra de filtros de los reportes: rango de fechas, local, canal, usuario y turno. Emite el conjunto de filtros aplicados. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/report-filters.md) |
| `iswc-scatter-chart` | Gráfica de dispersión de puntos en dos ejes para ver correlaciones. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/scatter-chart.md) |
| `iswc-sparkline` | Mini gráfica de tendencia sin ejes, para incrustar junto a un número o en una tabla. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/sparkline.md) |
| `iswc-spreadsheet` | Hoja de cálculo completa: varias hojas, más de 380 funciones con alias en español, formato, gráficos, macros, CSV y XLSX. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/spreadsheet.md) |
| `iswc-stat` | Tarjeta de indicador (KPI) con valor, etiqueta, variación y tendencia. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/stat.md) |
| `iswc-stat-group` | Fila de indicadores que se acomoda al ancho, con esqueletos mientras carga, comparación contra el periodo anterior y filtro activo. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/stat-group.md) |
| `iswc-stock-count` | Toma de inventario: se cuenta por insumo, se ve la diferencia y se genera el ajuste. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/stock-count.md) |
| `iswc-stock-level` | El nivel de stock de un insumo: la cantidad, el mínimo, el aviso y la unidad de medida. Calcula el estado y avisa del cambio. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/stock-level.md) |
| `iswc-trace-log` | Log plegable de un proceso: tiempo, nivel, etapa, mensaje, duración y datos de cada paso; los webhooks añaden su carga útil y su resultado. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/trace-log.md) |
| `iswc-transfer` | Doble lista para pasar elementos de una lista disponible a una seleccionada y viceversa, con filtros por cualquier atributo del item (turno, tipo de movimiento…) y traspaso entre locales (origen y destino en locales distintos). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/transfer.md) |
| `iswc-transfer-item` | Elemento de una lista de iswc-transfer que se puede seleccionar y mover. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/transfer-item.md) |
| `iswc-treemap` | Mapa de árbol en SVG: rectángulos anidados cuyo área representa el peso de cada elemento de una jerarquía. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/treemap.md) |
| `iswc-unit-converter` | Convierte una cantidad entre las unidades de un mismo insumo y aplica el rendimiento de la receta (cuántas unidades rinde). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/unit-converter.md) |
| `iswc-warehouse-tree` | Bodegas con jerarquia, existencias por bodega y traspaso entre bodegas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/data/warehouse-tree.md) |
| `iswc-waterfall-chart` | Gráfica de cascada que muestra cómo aumentos y disminuciones llevan de un valor inicial a uno final. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/charts/waterfall-chart.md) |
| `iswd-block-diagram` | Diagrama de bloques en SVG generado desde datos declarativos, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-block-diagram.md) |
| `iswd-class-diagram` | Diagrama de clases UML en SVG con paquetes, atributos, métodos y relaciones, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-class-diagram.md) |
| `iswd-component-diagram` | Diagrama de componentes UML en SVG con paquetes y conexiones ruteadas, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-component-diagram.md) |
| `iswd-diagram-lightbox` | Visor ampliado para diagramas: abre un diagrama a pantalla completa con zoom y desplazamiento. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-diagram-lightbox.md) |
| `iswd-er-diagram` | Diagrama entidad-relación en SVG con tablas, columnas y cardinalidades, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-er-diagram.md) |
| `iswd-er-editor` | Editor visual de entidad-relación. Compartir el resultado se hace con la app de edición, sin reescribir el enlace de entrada. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/editores/iswd-er-editor.md) |
| `iswd-flowchart` | Diagrama de flujo en SVG con carriles, decisiones y rutas ortogonales, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-flowchart.md) |
| `iswd-gantt` | Diagrama de Gantt en SVG con tareas, fechas, dependencias e hitos, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-gantt.md) |
| `iswd-journey-map` | Mapa de recorrido de usuario en SVG: etapas, acciones y nivel de satisfacción, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-journey-map.md) |
| `iswd-mindmap` | Mapa mental en SVG que parte de una idea central y se ramifica en subtemas, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-mindmap.md) |
| `iswd-org-chart` | Organigrama jerárquico de arriba hacia abajo a partir de un árbol de personas o áreas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-org-chart.md) |
| `iswd-quadrant-chart` | Matriz de cuatro cuadrantes en SVG para clasificar elementos según dos ejes, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-quadrant-chart.md) |
| `iswd-sankey-diagram` | Diagrama de Sankey en SVG que muestra flujos entre nodos con grosor proporcional al valor, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-sankey-diagram.md) |
| `iswd-sequence-diagram` | Diagrama de secuencia en SVG con participantes, mensajes numerados y fragmentos alt, loop y par, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-sequence-diagram.md) |
| `iswd-state-diagram` | Diagrama de estados en SVG con transiciones etiquetadas entre estados, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-state-diagram.md) |
| `iswd-swimlane-diagram` | Diagrama de carriles en SVG que reparte los pasos de un proceso por responsable, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-swimlane-diagram.md) |
| `iswd-timeline` | Línea de tiempo de hitos en SVG, ordenados por fecha, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-timeline.md) |
| `iswd-use-case-diagram` | Diagrama de casos de uso UML en SVG con actores, casos y relaciones, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-use-case-diagram.md) |
| `iswd-venn-diagram` | Diagrama de Venn de dos o tres conjuntos en SVG con sus intersecciones, sin Mermaid. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswd/vistas/iswd-venn-diagram.md) |
| `iswdt-panel` | Shell de la vista `panel`: indicadores, tabla y metadatos con los componentes de la LIB. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-data-kit/main/src/js/components/iswdt/panel/iswdt-panel.md) |

Sin descripción propia (piezas internas o de una app):

- `iswc-db-explorer`

## Jeff-Aporta/iswc-docs-kit (26)

| Pieza | Para qué | Ficha |
| --- | --- | --- |
| `docs-app` | Shell del visor en modo acordeón: tags, operaciones desplegables y pruebas. Se presenta con la vista completa. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-app.md) |
| `docs-auth` | Sesión JWT: chip de estado, diálogo de login y pegado de token. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/session/docs-auth.md) |
| `docs-body` | Editor del cuerpo JSON de la petición. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-body.md) |
| `docs-book` | El visor de documentación en markdown: índice de hojas, hoja e índice de la hoja. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/document/docs-book.md) |
| `docs-doc` | Prosa Markdown vía iswc-md-render (con HTML embebido del kit). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/document/docs-doc.md) |
| `docs-doc-actions` | Pastilla de la cabecera: descarga + recarga. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/document/docs-doc-actions.md) |
| `docs-doc-reload` | Actualiza el JSON del documento desde la API. Solo icono; invalida el caché local de 24 h. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/document/docs-doc-reload.md) |
| `docs-driver-switch` | Selector de presentación (app / minidoc). No monta nada: emite docs-driver-change. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-driver-switch.md) |
| `docs-export` | Descargas: documento JSON, Postman y colección IS. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/document/docs-export.md) |
| `docs-home` | Home del visor: info.description completa vía docs-doc. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-home.md) |
| `docs-info` | Cabecera del documento en docs-app: título, versión y info.description. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-info.md) |
| `docs-json` | Bloque JSON con resaltado y botón de copiar. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/document/docs-json.md) |
| `docs-layout` | Armazón de tres zonas: splits arrastrables y colapso a cajón. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-layout.md) |
| `docs-method` | Chip del verbo HTTP. El ancho es fijo para que las rutas de una lista queden alineadas. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-method.md) |
| `docs-minidoc` | Driver 2: shell de vistas (índice, operación, código). Se presenta con la vista completa. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/minidoc/docs-minidoc.md) |
| `docs-minidoc-code` | La petición y la respuesta, como bloques copiables. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/minidoc/docs-minidoc-code.md) |
| `docs-minidoc-view` | La operación entera como página de manual. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/minidoc/docs-minidoc-view.md) |
| `docs-nav` | Marca, secciones, búsqueda y acciones de la barra del visor. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-nav.md) |
| `docs-operation` | Tarjeta desplegable de una operación. El cuerpo se monta al abrir, no al pintar la lista. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-operation.md) |
| `docs-params` | Campos de parámetros. Es controlado: no guarda los valores, los emite en docs-param-change. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-params.md) |
| `docs-path` | Ruta con los {parámetros} resaltados. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-path.md) |
| `docs-responses` | Respuestas DECLARADAS (documentación, no el resultado de una llamada). | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-responses.md) |
| `docs-server` | Selector del host contra el que se prueba. El campo es libre. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/session/docs-server.md) |
| `docs-tag-group` | Un tag con sus operaciones. Si declara x-isa-subgroups se reparten en subcarpetas con su orden. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-tag-group.md) |
| `docs-try` | Arma la petición, la ejecuta y enseña la respuesta. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/operation/docs-try.md) |
| `docs-viewer` | Envoltura que monta el driver elegido (app o minidoc) y escucha docs-driver-change. | [ficha](https://raw.githubusercontent.com/Jeff-Aporta/iswc-docs-kit/main/src/js/components/docs/shell/docs-viewer.md) |

## Jeff-Aporta/cola-agentes (1)

Sin descripción propia (piezas internas o de una app):

- `cola-panel`

## Jeff-Aporta/frontend-avatar (94)

Sin descripción propia (piezas internas o de una app):

- `av-abierto`
- `av-acceso`
- `av-admin`
- `av-almacenamiento`
- `av-app`
- `av-asistencia-dia`
- `av-asistente`
- `av-avo-mensaje`
- `av-boton-enlace`
- `av-campana`
- `av-canal-form`
- `av-canales`
- `av-caracteristicas`
- `av-chat`
- `av-chat-adjunto`
- `av-chat-audio`
- `av-chat-burbuja`
- `av-chat-busqueda`
- `av-chat-cabecera`
- `av-chat-compositor`
- `av-chat-demo`
- `av-chat-emojis`
- `av-chat-grupo-form`
- `av-chat-info`
- `av-chat-item`
- `av-chat-lista`
- `av-chat-llamada`
- `av-chat-mensajes`
- `av-chat-nuevo`
- `av-chat-reacciones`
- `av-chat-reenviar`
- `av-chat-tema`
- `av-chat-visor`
- `av-cliente-form`
- `av-comunidad`
- `av-conversor`
- `av-correo-carpetas`
- `av-correo-lector`
- `av-correo-lista`
- `av-correo-redactar`
- `av-correos`
- `av-crm`
- `av-embudo`
- `av-embudo-grafica`
- `av-empleado-form`
- `av-empresa-form`
- `av-equipos`
- `av-escena`
- `av-factura-form`
- `av-finanzas`
- `av-finanzas-grafica`
- `av-finanzas-hoja`
- `av-grafica`
- `av-hero`
- `av-inicio`
- `av-inventario`
- `av-invitar-form`
- `av-kpis`
- `av-link`
- `av-logo`
- `av-menu-lateral`
- `av-miembros`
- `av-migas`
- `av-movimiento-form`
- `av-notificaciones`
- `av-organizacion`
- `av-outlet`
- `av-panel`
- `av-pedido-form`
- `av-perfil-selector`
- `av-perfiles-lista`
- `av-perfiles-tabla`
- `av-pestanas`
- `av-precios`
- `av-producto-form`
- `av-proveedor-form`
- `av-proyecto-form`
- `av-proyectos`
- `av-reporte`
- `av-roles`
- `av-rrhh`
- `av-rrhh-grafica`
- `av-solicitud-form`
- `av-solicitudes`
- `av-spa-redirect`
- `av-stock-alertas`
- `av-tabla`
- `av-tablero`
- `av-tarea-detalle`
- `av-tarea-form`
- `av-tareas-grafica`
- `av-transaccion-form`
- `av-usuario-form`
- `av-usuarios`

## Jeff-Aporta/front-cocontable (13)

Sin descripción propia (piezas internas o de una app):

- `coco-acceso`
- `coco-ajustes`
- `coco-app`
- `coco-caja`
- `coco-cartera`
- `coco-catalogo`
- `coco-comprobantes`
- `coco-documentos`
- `coco-factura`
- `coco-ficha`
- `coco-galeria`
- `coco-informes`
- `coco-inicio`
