<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/README.md -->
# __TITULO__

App de web components (vanilla, sin framework) sobre el kit
[iswc-base](https://github.com/__REPO__), creada con `create-iswc-app`.

```bash
deno install
deno task build
deno task serve        # http://127.0.0.1:__PUERTO__/
```

- Playground (galería de componentes): `/demo/` (la **compartida del kit**: mismo shell, layout y
  navegación que la demo de `iswc-base`; la app solo aporta su catálogo, en `demo/manifest.json`).
- Vista de ejemplo: `/view/hola/`; su página aislada con datos de muestra: `/demo/hola/`.
- Agentes: [`AGENTS.md`](AGENTS.md). Specs: [`specs/`](specs/README.md).
