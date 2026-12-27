---
title: Configuración única de paletas (paletas-cfg)
tags: [iswc-base, paletas, singleton]
aliases: [paletas-cfg, palette-registry]
---

# Configuración única de paletas

Una sola fuente de verdad para las paletas de la página: el **catálogo** (las 25 del kit, `palettes.json`, y las que
registra cada plugin declarado, con su origen), la **paleta por defecto**, la **elección del usuario** y su persistencia.
Sustituye a las listas fijas (`PALETAS` y el `esPaleta` fijo de `core/app-init`): `app-init`, el loader y
`<iswc-palette-selector>` **consumen** este módulo.

El estado vive en `globalThis` con `Symbol.for('iswc.palette-registry')`: bundles y SHA distintos del kit ven el MISMO
catálogo.

## Piezas (cada una con su prueba `W-CFG-*` en `agents/tests/gobernanza/paletas-cfg.test.ts`)

| Pieza | Responsabilidad |
|---|---|
| `paletas-catalogo.ts` | Qué paletas hay: kit + plugins, validación de colisiones y reservadas del kit, avisos de alta. Sin DOM ni almacenamiento. |
| `paletas-eleccion.ts` | Qué eligió el usuario y su persistencia (`iswc:app-cfg` → `palette`); restauración tardía. |
| `paletas-aplicar.ts` | Cómo se pinta: hoja de semillas de las paletas de plugins y `data-palette` del `<html>`. |
| `palette-registry.ts` | Orquesta las tres y es la API pública (los nombres de siempre: `registrarPaletas`, `paletasExternas`, `fijarPaletaDefecto`, `cambiarPaleta`, `escucharPaletas`, más `existePaleta` y `listarPaletas`). |

## API (`palette-registry`)

| Función | Qué hace |
|---|---|
| `registrarPaletas(origen, lista, reservados?)` | Alta de las paletas de un plugin (el mismo origen las reemplaza; otro origen con el mismo `value` falla; una del kit solo se republica con sus semillas). Restaura la elección guardada y avisa a los oyentes. |
| `listarPaletas()` / `existePaleta(value)` / `paletasExternas()` | El catálogo. `esPaleta` de `core/app-init` es «está registrada». |
| `cambiarPaleta(value, { guardar? })` | Cambio en caliente (`data-palette`); con `guardar` queda como elección del usuario. |
| `fijarPaletaDefecto(value?)` | Paleta inicial de la app: solo manda si el usuario no eligió otra; se puede fijar antes de que el plugin la registre. |
| `escucharPaletas(fn)` | Avisa de altas (el selector se redibuja). |
| `reiniciarPaletas()` | Solo pruebas. |

## Restauración tardía

Si la paleta guardada es de un plugin que todavía no registró (carga asíncrona), `initApp` aplica el defecto **sin borrar
ni pisar** la elección guardada; en cuanto el plugin la registra, `registrar` la restaura. Un nombre que nadie registra
nunca se aplica ni rompe nada. Si es la página la que declara una paleta propia (`<html data-palette>`) aún sin registrar, `initApp`
la deja puesta. `<iswc-prefs-clear>` borra la config y la app vuelve a su defecto.

## Perfil (`init`, `variante`)

`escribirHoja` añade a la hoja de cada paleta el CSS de `perfilCss` (vacío si no hay ajustes) y, en una variante, toma las
semillas de su base. Detalle de campos y reglas en `src/cdn/loader.md` ("Perfil de entidades").

Las **25 paletas del kit** (`palettes.json`) también traen `init` explícito, con los valores por defecto (`hue: 0`, `lum: 0`,
`sat: 100`, `angle: 180`): el mismo color que sin perfil, así que no cambian nada, pero el editor «Ajustar» y el selector
parten del JSON. `initDe(value)` lo lee cuando la paleta no es de ningún plugin (el `init` del plugin manda sobre el del kit).

## Ajuste del usuario (`paletas-perfil-usuario.ts`)

El panel «Ajustar» del selector guarda el perfil `bg`/`card`/`title` por paleta en `iswc:app-cfg` (`perfil-<value>`) con
`ajustarPerfil(value, perfil | null)` (`null` restablece). Se aplica con una `<style data-iswc-perfil-usuario>` al final del
<head>, se reaplica al cambiar de paleta (`cambiarPaleta`) y al registrarse un plugin. `perfilDePaleta(value)` devuelve el ajuste
o el `init` de la paleta y `hayAjuste(value)` dice si hay uno guardado.

## Reglas para LLM

- No crees listas de nombres de paletas en el código: pregunta al catálogo (`existePaleta`, `listarPaletas`).
- La elección del usuario solo la escribe `cambiarPaleta(value, { guardar: true })` (o el selector); el defecto nunca se guarda.
