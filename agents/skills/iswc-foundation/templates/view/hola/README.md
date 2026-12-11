<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/view/hola/README.md -->
# view/hola — vista de ejemplo

Vista autocontenida del estándar iswc-foundation. Reemplázala por la primera vista real de
__TITULO__ (o renómbrala) siguiendo `specs/iswc/nueva-vista.md`.

```
view/hola/
├── index.html          ← la vista sola (QA aislado), mismo kit y pin que la app
└── README.md          ← alcance y contrato (este archivo)
```

**En `view/` solo hay vistas**: ni componentes ni lógica. Los piezas de esta vista viven en
`src/js/components/__PREFIJO__/hola/` (los cuatro archivos de cada tag) y su lógica sin DOM en
`src/js/core/`. La página aislada de la vista, con datos de muestra, está en `demo/hola/index.html`
(el playground de la app vive en `demo/`, en la raíz del repo).

| Dentro | Fuera |
| --- | --- |
| Bienvenida (portada, tarjetas, modal) y el título `<__PREFIJO__-hola-mundo>` | Navegación (la decide `<__PREFIJO__-app>`) |

- **Shell**: `<__PREFIJO__-hola>`; la app solo conoce el shell (`SHELLS` en `__PREFIJO__-app.ts`).
- **Componentes**: `src/js/components/__PREFIJO__/hola/` (`__PREFIJO__-hola`, `__PREFIJO__-hola-mundo`).
- **Lógica sin DOM**: `src/js/core/bienvenida.ts`.
- **Registro**: `VIEW_TAGS.hola` en `src/js/kit-tags.ts`.
- **Galería**: su línea en `demo/manifest.json`; la vista se presenta en el playground.
- **Pruebas**: en `tests/vistas/` (unitarias de `src/js/core/`) y `tests/e2e/` (UI con Stagehand).
- Una vista no importa componentes de otra; lo compartido sube a `src/js/components/__PREFIJO__/`.
