---
tag: iswc-main
tags:
  - iswc-main
category: layout
status: public
source: ./main.ts
style: ./main.scss
preview: ./main.json
---
# `<iswc-main>`

## Propósito

Contenedor scrollable equivalente a <main>.
La persistencia de scroll es opt-in estricta: requiere
remember-scroll y storage-key.

Este módulo registra `<iswc-main>`.

## Cuándo usarlo

Región principal desplazable de una página suelta.

## Cuándo no usarlo

Una app con barra fija: `iswc-app-shell`, que ya trae su vista desplazable.

## Importación

```js
import './main.js';
```

## Ejemplo mínimo

```html
<iswc-main class="main" remember-scroll storage-key="docs-mi-vista">
…
</iswc-main>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `remember-scroll` | boolean | Fuente define default/restricción. |
| `storage-key` | string/según contrato | Fuente define default/restricción. |
| `scroll-ttl` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `rememberScroll` | lectura/escritura | Declarada por clase. |
| `storageKey` | lectura/escritura | Declarada por clase. |
| `scrollTtl` | lectura/escritura | Declarada por clase. |

### Slots

No expone.

### Eventos


| Evento | Descripción |
| --- | --- |

No expone.


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-main');
el.addEventListener('click', (e) => {
  console.log('click', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `clearRememberedScroll()` | Método público declarado. |
| `saveScroll()` | Método público declarado. |
| `restoreScroll()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

No expone.

### Custom states

No expone.

### CSS custom properties

No expone.

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-main> — contenedor scrollable tipo <main>.
> Remember-scroll es OPT-IN estricto: hace falta
>   remember-scroll  +  storage-key="…"
> Sin ambos → no lee ni escribe localStorage.
> Attrs
>   remember-scroll   boolean — activa persistencia (default: off)
>   storage-key       string  — id único bajo is-components.iswc-main
>   scroll-ttl        number  — ms de validez (default: 3600000 = 1h)
> Methods: scrollToTop(), clearRememberedScroll(), saveScroll(), restoreScroll()
> Restore solo en reload / back_forward. Navegación fresca (p. ej. cambio
> de componente en la galería vía iframe.src) arranca en top.
> storage-key identifica el contenido: cambiarlo en caliente equivale a
> cambiar de vista, así que resetea a top en vez de restaurar.

Detalle de la restauración:

- El contenido suele pintarse después de que llega `storage-key`, así que la
  restauración reintenta durante 2,5 s hasta alcanzar el top guardado; un
  gesto del usuario (`wheel`, `touchstart`, `pointerdown`, `keydown`) la aborta.
- Cambiar `storage-key` en caliente resetea a top y limpia la lectura
  recordada de la vista entrante, de modo que un F5 inmediato se queda arriba.

## Dependencias y componentes relacionados

- [`../_shared/prefs.js`](../../core/prefs.js)

Tags del módulo: `<iswc-main>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-main class="main" remember-scroll storage-key="docs-mi-vista">
…
</iswc-main>
```

## Errores comunes

- Usar tag sin importar módulo primero.
- Inventar API por similitud con otro componente.
- Pasar objeto complejo por atributo cuando API exige propiedad/payload.
- Copiar preview contra fuente actual; JS/CSS prevalecen.
- Agregar un atributo `size`: el tamaño sale del `font-size` del contexto y de `em`.

## Reglas para LLM

- Reusar componente y dependencias antes de implementación paralela.
- Mantener nombres exactos de tags y API.
- Booleano se activa por presencia; no usar `attr="false"` salvo contrato explícito.
- Leer callers/shared antes de cambiar; corregir raíz común.
- No modificar API basándose solo en preview.

## Fuentes

- [JavaScript](./main.ts)
- [CSS](./main.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./main.json)
