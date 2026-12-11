---
name: nueva-vista
description: Crear una vista view/<v>/ en una app ISWC (shell, página aislada en demo/, componentes en src/js/components/ y registro). Úsala cuando nace un dominio nuevo de la app.
---
<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/specs/iswc/nueva-vista.md -->

# Nueva vista `view/<v>/`

Referencia viva: `view/hola/`. Cada vista es un mini-proyecto autocontenido.

> **Regla dura (autor, 10-dic-2026)**: `view/` contiene **solo vistas**. Ni componentes ni lógica.
> Los componentes de la vista van a `src/js/components/<prefijo>/<v>/` y su lógica sin DOM a `src/js/`
> (`core/` o `dominio/`). El playground de la app vive en `demo/`, en la **raíz** del repo.

```
view/<v>/
├── index.html        ← la vista sola (QA aislado): mismo pin, carga KIT_TAGS + VIEW_TAGS.<v>
└── README.md         ← alcance (dentro/fuera), shell, contrato, qué no hacer

src/js/components/<prefijo>/<v>/
├── <tag>.ts/.scss/.md/.json   ← los cuatro archivos de cada pieza (hijos antes que el shell)
└── all.ts                      ← barril de la vista

demo/<v>/index.html   ← la vista aislada con datos de muestra (en el playground, en la raíz)
```

## Pasos

1. Spec: `specs/foundation/NN-<v>.md` con su WHAT (7 secciones, `especificar-what.md`).
2. Copia `view/hola/` (el esqueleto) y `src/js/components/<prefijo>/hola/` (las piezas) como esqueleto, y renombra.
3. **Un shell** `<__PREFIJO__-<v>>`: arma la vista con sus sub-piezas, escucha sus eventos (una vez) y
   les reasigna `props`. Los hijos nunca hablan con el store.
4. Registro: `VIEW_TAGS.<v> = [hijos…, shell]` en `src/js/kit-tags.ts`, y el shell en `SHELLS` de
   `<__PREFIJO__-app>`. La ruta publicada del tag va a `src/js/components/<prefijo>/<v>/`.
5. Playground: cada componente de la vista en `demo/manifest.json`, y la página aislada de la vista en
   `demo/<v>/index.html` (con datos de muestra).
6. Lo que usen dos vistas sube a `src/js/` (componentes a `src/js/components/<prefijo>/`, lógica a
   `src/js/core` o `src/js/dominio`).
7. Pruebas: `tests/vistas/` (lógica sin DOM y guardianes `W-VD-01..05`) y `tests/e2e/` (UI);
   `deno task test:all` en verde.

Siguiente: [`nuevo-componente.md`](nuevo-componente.md).
