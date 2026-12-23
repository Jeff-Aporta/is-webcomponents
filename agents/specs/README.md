---
title: Specs ISWC (SDD)
tags: [iswc-base, specs]
aliases: [README, readme]
---

# Specs ISWC (SDD)

Contrato vigente del kit. **No sustituye** [[constraints|constraints.md]] / [[lessons|lessons.md]]: el spec dice qué debe pasar; el diario dice qué pasó y por qué.

Cómo se trabaja: [[flujo-sdd|flujo-sdd.md]] — spec → tasks → ejecución → gate.

Planes fechados de una sesión viven en `docs/superpowers/` (si existen). Al cerrarse: fusionar aquí o añadir un ADR.

## Mapa

| Capa | Ruta | Pregunta |
|------|------|----------|
| Proceso | [[flujo-sdd|flujo-sdd.md]] | ¿Cómo se aborda un cambio? |
| Constitution | [[constitution|constitution.md]] | ¿Qué no se negocia? |
| Constraints | [[constraints|constraints.md]] | ¿Qué está prohibido? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/galeria/spec|galeria/spec.md]] | ¿Cómo funciona la galería y los previews? ¿Cómo se arma la demo compartida de una app? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/cdn|cdn.md]] | ¿Cómo se publica por CDN? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/ecosistema/spec|ecosistema/spec.md]] | ¿Cómo se reparte el ecosistema ISWC (LIBs y APPs), cómo se distribuye por loader plugin, cómo son las demos y qué md cubre cada skill? |
| Spec | [[diseno|diseno.md]] | ¿Qué reglas visuales cumple todo (color derivado, texto por superficie, Panda, movimiento reducido, imágenes, 375 px, OG)? |
| Spec | [[componentes|componentes.md]] | ¿Qué forma tiene un `is-*`? |
| Reporte | [[catalogo-variants|catalogo-variants.md]] | Auditoría del catálogo común de variants (10-dic-2026): qué componentes aceptan superficie propia |
| Spec | [[iconos|iconos.md]] | ¿Cómo se resuelven los iconos? |
| Spec | [[documentacion|documentacion.md]] | ¿Cómo se documenta para agentes? |
| Spec | [[testing|testing.md]] | ¿Qué hace verde el gate? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/repo/spec|repo/spec.md]] | ¿Cómo es el repo (estructura, comandos, convenciones, bases compartidas)? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/typescript/spec|typescript/spec.md]] | ¿Cómo se tipa el kit? |
| Spec | [[playground|playground.md]] (doc del componente) | ¿Cómo es el playground único (stage+knobs CDN)? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/diagramas/spec|diagramas/spec.md]] | ¿Qué gramática comparten los diagramas (rieles, flujo, curvas, general vs restringidos)? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/herramientas/spec|herramientas/spec.md]] | ¿Cómo corren las herramientas online (render-lote sin checkout) y qué vigila el inventario de pines (cabeceras `@vendor`)? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/app-shell/spec|app-shell/spec.md]] | ¿Qué garantizan el armazón de app, sus pestañas y el acceso/sesión de la barra? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/public-controllers/spec|public-controllers/spec.md]] | ¿Cómo carga una app los controllers de cliente que sirve su API (`GET {api}/public-controllers`), cómo se cachean por versión y cómo se avisa cuando la versión cambia? |
| Spec | [posicion-flotante/spec.md](posicion-flotante/spec.md) | ¿Cómo se coloca un panel flotante para que quepa ENTERO en la ventana (flip, shift, margen en em, recorte con scroll interno)? |
| Spec | [[transversales/iswc-full/base/is-webcomponents/agents/specs/urls-cortas/spec|urls-cortas/spec.md]] | ¿Qué pasa cuando una app se abre con un enlace corto (`#u-<código>`): a dónde lleva y qué se ve si ya no sirve? |
| Spec | [[paridad-webawesome|paridad-webawesome.md]] | ¿Qué le falta al molde frente a Web Awesome (reactividad, form-associated, i18n, overlays, eventos, a11y) y cómo se migra (F8)? |
| Reporte | [[catalogo-variants|catalogo-variants.md]] | Auditoría del catálogo común de variants (10-dic-2026): todo componente con superficie propia acepta el mismo catálogo |
| Plan | [[iswc-refactor-plan|iswc-refactor-plan.md]] | Refactor ISWC 2026-09-08 (H1-H10 + S-PUERTO) |
| Plan | [[PLAN-paletas-declarativas|PLAN-paletas-declarativas.md]] | Paletas declarativas: contrato en el loader, reparto por fases y estado real |
| Reporte | [[AUDITORIA-paletas-declarativas|AUDITORIA-paletas-declarativas.md]] | Auditoría de las paletas declarativas (fase 3): qué quedó cumplido y qué no |
| Reporte | [[AUDITORIA-selector-teclado|AUDITORIA-selector-teclado.md]] | Auditoría del selector de paletas, teclado y táctil (fase 6) |
| Reporte | [[AUDITORIA-perfil-paletas|AUDITORIA-perfil-paletas.md]] | Auditoría del perfil de paletas y las 30 paletas nuevas (fases 7 a 10) |
| Plan | [[plan-editors|plan-editors.md]] | Los 16 `<is-X-editor>` del dominio de diagramas: las 13 decisiones ya cerradas, el contrato canónico, los gates por nivel y el reparto de ficheros (pendiente de la luz verde del autor) |
| Plan | [[plan-ecosistema-plugins|plan-ecosistema-plugins.md]] | El ecosistema como plugins de `iswc-base`: auditoría de redundancia, catálogo aglomerado y gateway (2026-12-11) |
| Plan | [[transversales/iswc-full/base/is-webcomponents/agents/specs/cdn|cdn.md]] (F3/F7, el plan vive aqui) | Carga modular perezosa del kit, alias `@jeff-aporta/iswc-base`, loader en capas y retiro de `iswc-graficas` (2026-11-04) |
| Reporte | [[iswc-refactor-f6|iswc-refactor-f6.md]] | F6 del refactor ISWC 2026-09-08 (gates verdes) |
| Plantillas | [[whatsapp-bot/tests/plantillas.test.ts|plantillas/]] | `spec.template.md`, `tasks.template.md` |
| ADR | [[adr|adr.md]] | Decisiones cerradas |
| Lesson | [[lessons|lessons.md]] | Índice del diario |

## Cómo leer

1. [[constitution|constitution.md]] y [[constraints|constraints.md]].
2. `specs/<dominio>/spec.md` del área que tocas.
3. Entrada en [[lessons|lessons.md]] si el síntoma ya ocurrió.

## Dominios

Un cambio nuevo = sección en el spec del dominio, o carpeta nueva bajo `specs/` si el dominio no existe. **Prohibido** `spec-foo.md` suelto en la raíz de `specs/`.

Cada regla irreversible debe tener verificación en `agents/tests/*.test.mjs` o comando documentado en el spec. Un spec sin guardián citado es una intención, no una regla.
