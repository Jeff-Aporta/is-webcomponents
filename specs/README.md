# Specs ISWC (SDD)

Contrato vigente del kit. **No sustituye** [`constraints.md`](constraints.md) / [`lessons.md`](lessons.md): el spec dice qué debe pasar; el diario dice qué pasó y por qué.

Cómo se trabaja: [flujo-sdd.md](flujo-sdd.md) — spec → tasks → ejecución → gate.

Planes fechados de una sesión viven en `docs/superpowers/` (si existen). Al cerrarse: fusionar aquí o añadir un ADR.

## Mapa

| Capa | Ruta | Pregunta |
|------|------|----------|
| Proceso | [flujo-sdd.md](flujo-sdd.md) | ¿Cómo se aborda un cambio? |
| Constitution | [constitution.md](constitution.md) | ¿Qué no se negocia? |
| Constraints | [constraints.md](constraints.md) | ¿Qué está prohibido? |
| Spec | [galeria/spec.md](galeria/spec.md) | ¿Cómo funciona la galería y los previews? ¿Cómo se arma la demo compartida de una app? |
| Spec | [cdn.md](cdn.md) | ¿Cómo se publica por CDN? |
| Spec | [componentes.md](componentes.md) | ¿Qué forma tiene un `is-*`? |
| Spec | [iconos.md](iconos.md) | ¿Cómo se resuelven los iconos? |
| Spec | [documentacion.md](documentacion.md) | ¿Cómo se documenta para agentes? |
| Spec | [testing.md](testing.md) | ¿Qué hace verde el gate? |
| Spec | [repo/spec.md](repo/spec.md) | ¿Cómo es el repo (estructura, comandos, convenciones, bases compartidas)? |
| Spec | [typescript/spec.md](typescript/spec.md) | ¿Cómo se tipa el kit? |
| Spec | [playground.md](../src/components/preview/playground.md) (doc del componente) | ¿Cómo es el playground único (stage+knobs CDN)? |
| Spec | [diagramas/spec.md](diagramas/spec.md) | ¿Qué gramática comparten los diagramas (rieles, flujo, curvas, general vs restringidos)? |
| Spec | [herramientas/spec.md](herramientas/spec.md) | ¿Cómo corren las herramientas online (render-lote sin checkout) y qué vigila el inventario de pines (cabeceras `@vendor`)? |
| Spec | [app-shell/spec.md](app-shell/spec.md) | ¿Qué garantizan el armazón de app, sus pestañas y el acceso/sesión de la barra? |
| Spec | [urls-cortas/spec.md](urls-cortas/spec.md) | ¿Qué pasa cuando una app se abre con un enlace corto (`#u-<código>`): a dónde lleva y qué se ve si ya no sirve? |
| Spec | [paridad-webawesome.md](paridad-webawesome.md) | ¿Qué le falta al molde frente a Web Awesome (reactividad, form-associated, i18n, overlays, eventos, a11y) y cómo se migra (F8)? |
| Plan | [iswc-refactor-plan.md](iswc-refactor-plan.md) | Refactor ISWC 2026-09-08 (H1-H10 + S-PUERTO) |
| Plan | [cdn.md](cdn.md) (F3/F7, el plan vive aqui) | Carga modular perezosa del kit, alias `@jeff-aporta/iswc-base`, loader en capas y retiro de `iswc-graficas` (2026-11-04) |
| Reporte | [iswc-refactor-f6.md](iswc-refactor-f6.md) | F6 del refactor ISWC 2026-09-08 (gates verdes) |
| Plantillas | [plantillas/](plantillas) | `spec.template.md`, `tasks.template.md` |
| ADR | [adr.md](adr.md) | Decisiones cerradas |
| Lesson | [lessons.md](lessons.md) | Índice del diario |

## Cómo leer

1. [constitution.md](constitution.md) y [constraints.md](constraints.md).
2. `specs/<dominio>/spec.md` del área que tocas.
3. Entrada en [`lessons.md`](lessons.md) si el síntoma ya ocurrió.

## Dominios

Un cambio nuevo = sección en el spec del dominio, o carpeta nueva bajo `specs/` si el dominio no existe. **Prohibido** `spec-foo.md` suelto en la raíz de `specs/`.

Cada regla irreversible debe tener verificación en `tests/*.test.mjs` o comando documentado en el spec. Un spec sin guardián citado es una intención, no una regla.
