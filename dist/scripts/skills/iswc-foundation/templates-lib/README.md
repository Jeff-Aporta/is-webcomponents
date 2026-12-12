# __TITULO__

Librería (plugin) de Web Components sobre el kit **iswc-base**, creada con `create-iswc-lib`
(estándar **iswc-foundation**): misma estructura, mismas tareas y mismas reglas que las apps iswc.

- **Kit**: `__REPO__` pineado a `__SHA__`.
- **Repo**: `__REPO_LIB__` · **Prefijo de tags**: `__PREFIJO__-`.
- **Demo**: la raíz (`index.html`) — el shell compartido del kit (`<iswc-doc-demo>` + `montarGaleria`).

## Comandos

```bash
deno install                 # dependencias (npm: por deno.json; sin package.json)
deno task icons              # íconos usados → assets/iconify/<set>/<n>.svg
deno task build              # icons + src/ + view/ → dist/cdn/ (SCSS, ?v=<hash>, registrador, plugin.json)
deno task dev                # build en vigilancia
deno task serve              # http://127.0.0.1:__PUERTO__/
deno task check              # typecheck
deno task test:all           # build → check → pin → test:health → test:e2e
deno task pin                # inventario de pines (un SHA, sin refs mutables)
deno task vendor:ISWC        # re-vendorizar las tools del kit (al pin)
deno task sync:entregable    # solo si existe el par _entregable: gate en verde → copia
```

## Layout

```
__APP__/
├── index.html                  ← la demo (shell del kit + catálogo de la LIB)
├── deno.json · tsconfig.json   ← `iswc.host`: dónde se publica
├── assets/                     ← dl.js (rutas) · iconify/<set>/<n>.svg
├── src/
│   ├── js/
│   │   ├── iswc.ts             ← pin canónico del kit
│   │   ├── kit-tags.ts         ← REGISTRO ÚNICO de tags (kit, app, vistas) + RUTAS
│   │   ├── boot.ts             ← tema antes del primer pintado (script plano)
│   │   ├── base/               ← componente.ts, zod.ts, props-registro.ts
│   │   ├── consts/schemas/     ← *.schemas.ts (Zod; los tipos salen de aquí)
│   │   └── components/__PREFIJO__/   ← componentes del plugin (por dominio)
│   ├── styles/                 ← _tokens.scss, _mixins.scss, app.scss
│   ├── utils/build.ts          ← build (construirApp con `plugin`)
│   └── vendor/iswc-base/       ← tools del kit (no editar)
├── view/demo/                  ← galería de componentes (manifest.json)
├── agents/scripts/{build,gate,vendor}/
├── agents/tests/<area>/*.test.ts      ← pruebas (formato común del kit)
├── specs/                      ← FOUNDATION, W2H, especificar-what, foundation/, iswc/
└── dist/cdn/                   ← artefactos del build (se versionan: es lo que se sirve)
```

## Reglas duras

1. Vanilla + Web Components, Deno. Cero React/MUI/JSX/Babel, cero bundler en runtime.
2. UI con el kit (`iswc-*`): no reinventar botones, campos, diálogos, tablas, toasts, iconos ni formatos.
3. Colores solo por tokens `--iswc-*`; estilos en `.scss` hermano del componente.
4. Cada componente: `.ts` + `.scss` + `.md` + `.json`, registrado UNA vez en `src/js/kit-tags.ts` (`APP_TAGS` +
   `RUTAS`) y en `view/demo/manifest.json`.
5. Tipos con Zod en `src/js/consts/schemas/*.schemas.ts`; datos externos se parsean, nunca `as`.
6. Pines fijos: un SHA de 40 hex del kit en toda la LIB; tools vendorizadas al mismo SHA. Nunca `@main`.
7. `src/vendor/` no se edita: se cambia en el kit y se re-vendoriza (`deno task vendor:ISWC`).
8. Specs WHAT primero; pruebas de caja negra en `agents/tests/` con el formato común del kit.
9. Hecho = `deno task test:all` en verde.

Agentes: `AGENTS.md` → `specs/README.md` → `specs/iswc/` (nuevo-componente, demo-componente, nueva-vista, actualizar-pin).
