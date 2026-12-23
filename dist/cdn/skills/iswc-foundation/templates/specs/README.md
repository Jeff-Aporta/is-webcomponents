<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/specs/README.md -->
# specs/ — __TITULO__

**Normativo**: [`FOUNDATION.md`](FOUNDATION.md), [`W2H.md`](W2H.md) y [`foundation/`](foundation/README.md).
Si algo en otra parte contradice a `foundation/`, gana `foundation/`.

| Ruta | Para qué |
| --- | --- |
| [`FOUNDATION.md`](FOUNDATION.md) | Cómo reconstruir la app SOLO desde las specs (prompt para agentes) |
| [`W2H.md`](W2H.md) | Cómo mantener las specs al día en cada cambio (What → How) |
| [`especificar-what.md`](especificar-what.md) | Cómo se escriben specs y pruebas WHAT en esta app (estándar ISWC) |
| [`TRIAJE-REFACTOR.md`](TRIAJE-REFACTOR.md) | El paso 0 del agente que arregla tests rojos: cómo se decide si los rojos son de un refactor masivo y qué se hace en cada caso |
| [`foundation/`](foundation/README.md) | Specs fundación numeradas (`NN-tema.md`), con requisitos `[W-]`, `[HW-]`, `[HS-]` |
| [`iswc/`](iswc/README.md) | Skills operativas del kit iswc-base (componente, demo, vista, pin) y, en `iswc/kit/`, la skill general con el índice de todos los componentes |

Orden de lectura para un agente: este README → `especificar-what.md` → `iswc/kit/catalog.md`
(qué componentes del kit existen) → la spec fundación del área → la skill de `iswc/` de la tarea.
