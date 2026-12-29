---
title: runbooks — tareas aprendidas de este repo
tags: [iswc-base, runbooks]
aliases: [README, readme]
---

# runbooks — tareas aprendidas de este repo

Encargos repetibles ya resueltos: pasos numerados con su comprobación y qué hacer si fallan, rutas del PC y del VPS, e informe fijo.

| Runbook | Cuándo usarlo |
| --- | --- |
| [gate-verde-iswc-base](gate-verde-iswc-base.md) | El gate del kit sale rojo, o el repo avanzó durante el encargo. |
| [catalogo-ecosistema](catalogo-ecosistema.md) | Verificar el catálogo, subir los pines o revisar el vigilante. |
| [coherencia-paleta-y-modo](coherencia-paleta-y-modo.md) | Comprobar una app en las 25 paletas, en claro y en oscuro. |
| [crear-lib-iswc](crear-lib-iswc.md) | Crear una LIB (plugin) y moverle componentes del núcleo. |
| [e2e-de-la-paleta-de-plugin](e2e-de-la-paleta-de-plugin.md) | Montar o reparar la prueba de navegador de la paleta de un plugin. |
| [estandar-color](estandar-color.md) | El SCSS tiene colores quemados o texto gris sobre la marca. |
| [indices-ecosistema-iswc](indices-ecosistema-iswc.md) | Poner al día `INDICE.md` y los bloques de las skills. |
| [inventario-tags-plugin](inventario-tags-plugin.md) | Un plugin publica tags que el kit no conoce. |
| [modulo-compartido-deno-utils](modulo-compartido-deno-utils.md) | Subir el SHA de `deno-utils` o quitar una copia. |
| [preparar-nucleo-para-plugins](preparar-nucleo-para-plugins.md) | Sacar un dominio del núcleo o registrar un plugin. |
| [sembrar-salud-api](sembrar-salud-api.md) | Vigilar una API en marcha. |
| [tour-deploy](tour-deploy.md) | Antes y después de publicar el kit. |
| [usar-efectos-fx](usar-efectos-fx.md) | Usar los efectos y el esqueleto desde una app. |

## Guiones

Están en `scripts/<runbook>/`. Cada uno hace una acción, responde en JSON y sale con 0 (bien), 1 (hay fallos) o 2 (datos inválidos).
