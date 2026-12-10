---
title: Flujo SDD — ISWC
tags: [iswc-base, specs]
aliases: [flujo-sdd]
---

# Flujo SDD — ISWC

Spec-Driven Development. Tres etapas, en orden.

```
spec (qué) → tasks (cómo) → ejecución en src/ → gate (agents/tests/)
```

## 1. Spec

Antes de tocar código. Salida: `specs/<dominio>/spec.md` con contexto, requerimientos (`S-Xn`), contratos y tabla de aceptación.

- **Feature en dominio existente** → sección nueva en ese `spec.md`.
- **Dominio nuevo** → carpeta `specs/<dominio>/spec.md` + fila en [[transversales/iswc-full/base/is-webcomponents/agents/specs/README|README.md]].
- **Sesión fechada** → `docs/superpowers/specs/AAAA-MM-DD-<tema>.md`. Al cerrar, fusionar al spec del dominio o ADR.

Plantilla: [[spec.template|plantillas/spec.template.md]].

**Stop:** en esta etapa no se escribe código de producto.

### WHAT primero, HOW débil o fuerte

- **WHAT** (lo que se prioriza): comportamiento observable en presente, sin implementación. Es lo que
  los guardianes verifican.
- **HOW débil**: cómo se piensa hacer hoy. Orienta, pero puede cambiar sin tocar el WHAT ni pedir
  permiso; ningún guardián lo fija.
- **HOW fuerte**: solo para contratos estrictos (API pública, formato de un JSON, firma de un helper
  compartido, esquema SQL). Cambiarlo exige ADR y actualizar sus consumidores.

Para levantar contexto antes de escribir el spec: `/grilling` (preguntas hasta cerrar las dudas del
dominio). Para idear qué probar: `/deep-test-proposals`.

## 2. Task plan

Con el spec: `tasks.md` en `docs/superpowers/plans/` (o junto al spec si es micro-cambio). Cada tarea tiene un comando que falla o pasa.

Plantilla: [[tasks.template|plantillas/tasks.template.md]].

## 3. Ejecución

Por cada tarea:

1. **Rojo primero.** Escribir o extender el guardián (caja negra, ver [[testing|testing.md]] S-T6) antes de la implementación.
2. **Verde.** Diff mínimo en `src/` (o `src/manifest.ts` / `agents/scripts/` si aplica).
3. **Gate.** `deno task test:all` (y el guardián nuevo aislado: `deno test -A --no-check <archivo>`).
4. **Diario.** Si el error fue nuevo, entrada en `agents/specs/lessons.md`.

Push solo si el usuario lo pide. Autor **Jeff-Aporta**. Sin `Co-authored-by`.

## Al cerrar

| Artefacto | Cuándo |
|---|---|
| `specs/<dominio>/spec.md` | Cambió el comportamiento exigido |
| `agents/specs/constraints.md` | Error pagado que hay que prohibir |
| `specs/adr/README.md` | Debate cerrado |
| `agents/specs/lessons.md` | Lección con síntoma + verificación |
| `agents/specs/constraints.md` | Trampa operativa (PowerShell, paths, iconos…) |
| `agents/specs/lessons.md` | Fila índice a la lección |

El spec dice **qué debe pasar**. `lessons.md` dice **qué pasó**.
