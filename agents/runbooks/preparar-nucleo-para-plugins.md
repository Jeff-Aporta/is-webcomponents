---
name: preparar-nucleo-para-plugins
description: Preparar iswc-base para repartirse en plugins (protocolo 17): que el núcleo deje de importar los dominios que se van, que los pida por tag (static deps) y que el loader sepa de qué plugin sale cada tag (registro del kit).
disparadores:
  - separar componentes en un plugin
  - preparar el núcleo para plugins
  - mover dominios a un plugin
  - sección 2 del protocolo 17
  - el núcleo importa un dominio que se va
  - static deps de un plugin
  - registrar un plugin en el kit
  - plugins.json del kit
  - L.load de un tag de plugin
  - iswc-datos
  - iswc-medios
---

# Runbook: preparar-nucleo-para-plugins

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5: "si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil lo
> enlaza"). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: dejar el **núcleo** de `iswc-base` sin ningún import hacia los dominios que se van a un plugin, y dejar el
**loader** capaz de traer un tag de plugin por su nombre (`L.load('iswc-meta-list')`).

Es la **sección 2 del protocolo 17** (`agents/skills/iswc-foundation/references/17-protocolo-plugins.md`). Para `iswc-datos` e
`iswc-medios` **ya está hecha** (1-dic-2026): el núcleo no importa `charts`, `data-viz`, `data`, `files` ni `media`
(menos `icon`) y el loader resuelve los tags por el registro del kit. Este runbook sirve para (a) repetir la preparación
si el reparto cambia, (b) **registrar un plugin nuevo** en el kit y (c) dejar el núcleo limpio cuando entra un dominio
nuevo que se vaya.

## Rutas por equipo

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Carpeta hermana de un plugin | `<raiz-local>\transversales\<repo>` | `/root/work/transversales\<repo>` |
| Protocolo 17 | `<repo>\skills\iswc-foundation\references\17-protocolo-plugins.md` | `<repo>/skills/iswc-foundation/references/17-protocolo-plugins.md` |
| Skill + verificador | `<repo>\skills\iswc-migrar-plugin\` | `<repo>/skills/iswc-migrar-plugin/` |
| Registro de plugins | `<repo>\scripts\plugins.json` | `<repo>/scripts/plugins.json` |
| Registro publicado (CDN) | `<repo>\dist\cdn\plugins.json` | `<repo>/dist/cdn/plugins.json` |
| Scripts de este runbook | `<repo>\runbooks\scripts\preparar-nucleo-para-plugins\` | `<repo>/runbooks/scripts/preparar-nucleo-para-plugins/` |

## Reglas que no se rompen

1. **El núcleo nunca importa un plugin.** Un componente del núcleo que necesite un tag de un plugin lo pide por
   `static deps` (el loader lo trae al conectar) o por `iswcLoader.ensure(tag)` (perezoso). Nunca con `import`.
2. **Los tags no cambian de nombre.** `iswc-bar-chart` sigue siendo `iswc-bar-chart`, aunque viva en un plugin.
3. **Un plugin importa el núcleo y los plugins anteriores de la tabla**; el núcleo no importa a nadie.
4. **El SHA de un plugin vive en un solo sitio**: el registro del kit (`agents/scripts/quality/plugins.json`).
5. **Nada en rojo**: cada paso se verifica antes del siguiente.

## To-do (los 6 pasos)

### Paso 1 — Worktree limpio desde `origin/main`

```bash
cd <ruta del kit> && git fetch origin main && git worktree add WT/<nombre> -b <rama> origin/main
```

**Verificación**: `git -C WT/<nombre> status` sale limpio y `git -C WT/<nombre> log --oneline -1` es el HEAD de
`origin/main`.
**Si falla**: si `git fetch` no tiene red, usa el `origin/main` local (no el checkout de otro agente: lo tocan en
paralelo) y anótalo en el informe.

### Paso 2 — Localizar los cruces del núcleo

```bash
node agents/runbooks/scripts/preparar-nucleo-para-plugins/cruces.mjs --base . [--dominios charts,data-viz,data,files,media]
```

**Verificación**: JSON con `"ok": true` y `"cruces": []` (código 0). Las **excepciones** que se listan son correctas y
no se tocan: `media/icon` (el ícono se queda en el núcleo) y `overlays/pdf-viewer.*` (se va entero a `iswc-medios`).
**Si falla** (código 1): por cada cruce, quita el `import` del dominio que se va y **declara el tag**:
- si el componente usa ese tag en su plantilla → `static override deps = [..., '<tag>']` en la clase;
- si lo usa perezoso (un `import()` dinámico) → `iswcLoader.ensure('<tag>')` y quita el `import()`;
- **no reescribas lógica**: si hace falta más, PARA y repórtalo.

### Paso 2.1 — Frontera NUEVA: un dominio sale a una LIB de interfaz

Cuando los dominios de interfaz salen a una LIB (hoy `iswc-ui`: `actions`, `code`, `feedback`, `forms`,
`layout`, `navigation`, `overlays`), el cruce del núcleo cambia de forma: no basta con quitar el `import`, hay que
**ampliar el guardián** para que vigile la frontera nueva, y el cruce perezoso se pide con `pedirTag` (no con
`iswcLoader.ensure` directo, para que el módulo del núcleo se pueda importar en Deno sin DOM: `core/pedir-tag.ts`).

```bash
cd <worktree> && grep -rn "components/\(actions\|code\|feedback\|forms\|layout\|navigation\|overlays\)/" src/components --include=*.ts | grep -v "@contexto"
```

**Verificación**: los cruces que quedan son los de los dominios que **se quedan** en el núcleo (`helpers/`,
`media/`, `preview/`). Los imports DENTRO de un dominio que se va no son frontera: se van con su dominio.
**Si falla**: el guardián `nucleo-fronteras` tiene la lista de dominios que se van (`DOMINIOS_MOVIDOS`): añade ahí
los de la LIB nueva, o no vigila nada. Y el cruce perezoso se pide con `await pedirTag('<tag>')`.

### Paso 3 — Comprobar que el núcleo queda limpio (el guardián)

```bash
deno task test -- --solo=gobernanza/nucleo-fronteras
```

**Verificación**: las tres pruebas del guardián en verde (`nucleo-fronteras`).
**Si falla**: el guardián lista el cruce que queda; vuelve al paso 2. Si el fallo es «el núcleo solo importa el
núcleo», hay un import a otro repo: quítalo (el núcleo no conoce plugins).
**Trampa (verifica el verde de verdad)**: el runner tiene cooldown por prueba, así que una prueba recién corrida
se **salta** y cuenta como `ok`: un verde puede no ser un verde real. Para forzarla, ponle `until: -1` en
`.tmp/test-cooldown.json` (nunca uses `--sin-cooldown`).

### Paso 4 — Registrar el plugin en el kit (el registro que usa el loader)

**Antes de escribir el SHA, la LIB tiene que estar PUBLICADA** (protocolo 17, paso 6): un SHA que no está en GitHub
da 404 en jsDelivr y el pin no funciona.

```bash
cd <carpeta de la LIB> && git add <rutas> && git commit -m "feat(<lib>): ..." && git push origin main
gh repo create <dueño>/<repo> --public --source . --push   # si el repo es nuevo
git rev-parse HEAD        # <- ese SHA (40 hex) es el pin; tiene que estar ya en GitHub
```

**Trampa de la LIB**: una LIB importa el núcleo con la **ruta publicada**, no con la de fuente
(`@jeff-aporta/iswc-base/core/base/iswc-element.min.mjs`). La de fuente (`core/iswc-element.js`) da 404 en jsDelivr porque
el núcleo publica `core/<x>.min.mjs`: sus componentes no cargan y no se ve hasta que se piden en el navegador.

En `agents/scripts/quality/plugins.json`, la entrada del plugin lleva `sha` (40 hex) y `tags` (los que trae):

```jsonc
{ "app": "datos", "repo": "Jeff-Aporta/iswc-data-kit", "rama": "main", "prefijo": "iswdt-",
  "sha": "<40 hex>", "tags": ["iswc-meta-list", "iswc-ag-grid"] }
```

- La lista `tags` es **exactamente** la `registra` del build de la LIB (`src/utils/build.ts` → `plugin.registra`), en
  ese orden: si difiere, el enrutador pide un tag que el plugin no registra y la carga falla.
- El **SHA de un plugin vive en un solo sitio**: el registro. No lo copies al HTML ni al código del núcleo.

```bash
node agents/runbooks/scripts/preparar-nucleo-para-plugins/registry.mjs --base . [--plugin <carpeta>] [--repo <repo>]
```

**Verificación**: `"ok": true` (código 0): todo plugin con `sha` declara tags, lo publicado en `dist/cdn/plugins.json`
sale del registro y los tags del plugin están dentro.
**Si falla**: el mensaje dice qué falta (`falta: [...]`). Publica el registro con `deno task build` (el build escribe
`dist/cdn/plugins.json`) y repite.

### Paso 5 — Comprobar que el loader trae un tag de plugin

```bash
deno task test -- --solo=gobernanza/loader-plugin-tags
```

**Verificación**: las cuatro pruebas en verde (el registro mapea tag → plugin; `loadPlugin` acepta `registra`; pedir un
tag de plugin carga su plugin; el registro es coherente con lo publicado).
**Si falla**: `registra` es la lista de tags que registra el plugin (para los del ecosistema, que no empiezan por su
prefijo). Si el plugin no registra lo que declara, la carga falla con el nombre del tag que falta: eso es lo correcto.

### Paso 6 — Gate, commit y push

```bash
deno task build && deno task bundle && deno task test:all
git -c core.safecrlf=false add <rutas>   # NUNCA `git add -A`
git commit -F <archivo de mensaje>
git push origin <rama>
```

**Verificación**: `deno task test:all` en verde (typecheck + pruebas + auditoría) y el push aceptado.
**Si falla**: lee el mensaje del guardián rojo. `dist/` va en **su propio commit** (regla del kit). Antes de pushear:
`git log --format=%B <rango> | grep -i '^co-authored-by:'` no debe salir (los commits no llevan co-autores).

### Paso 7 — El gate se mira en el CHECKOUT PRINCIPAL, no solo en el worktree

El gate del encargo se corre en la carpeta del repo (`/root/work/transversales/iswc-full/base/is-webcomponents`), no en el worktree: si el
trabajo queda solo en la rama, el gate principal no lo ve (y el encargo parece "sin commitear").

```bash
cd <ruta del repo> && git merge --ff-only <rama> && git push origin main:main
```

**Verificación**: `git log --oneline origin/main -1` es tu commit y el gate del checkout principal sale en verde.
**Si falla**: `git status` del checkout principal debe estar limpio (si tiene cambios de otro agente, NO los toques:
espera o haz el merge en otro momento).

### Paso 8 — Si el push da «CONNECT tunnel failed, response 403»

El proxy del entorno puede bloquear GitHub mientras la red directa funciona. Se comprueba y se pushea sin proxy:

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://api.github.com/repos/<dueño>/<repo>          # con proxy: 000
env -u https_proxy -u HTTPS_PROXY -u http_proxy -u HTTP_PROXY -u all_proxy -u ALL_PROXY \
  curl -sS -o /dev/null -w "%{http_code}\n" https://api.github.com/repos/<dueño>/<repo>       # sin proxy: 200
env -u https_proxy -u HTTPS_PROXY -u http_proxy -u HTTP_PROXY -u all_proxy -u ALL_PROXY \
  git push origin main:main
```

**Verificación**: el push responde «main -> main» (no «Everything up-to-date» si había commits nuevos).
**Si falla** con el proxy ya quitado: no hay red; deja la rama lista y lo dice en el informe.

## Limpieza

- Borra los worktrees (`git worktree remove WT/<nombre>`) y los temporales que creaste.
- No dejes repos ni carpetas de prueba: el estado final son los plugins del protocolo (iswc-diagrams, iswc-datos,
  iswc-medios) y nada más.

## Informe (formato fijo)

```
- Qué se hizo (una línea por paso).
- Cruces del núcleo que se cambiaron: archivo → tag declarado en static deps.
- Registro del kit: plugin, SHA y nº de tags.
- Verificaciones: script/salida (código 0/1) de cada paso.
- deno task test:all: verde/rojo (fallos exactos si rojo), en el checkout principal.
- Lo que no se pudo hacer y el error exacto.
```
