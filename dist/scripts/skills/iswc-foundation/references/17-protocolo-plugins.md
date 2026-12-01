---
name: protocolo-plugins
description: Protocolo paso a paso para sacar un grupo de componentes de iswc-base a su propio repo-plugin (lib ISWC) y volver a consumirlo por el loader. Escrito para agentes de razonamiento bajo (Nemotron): sin decisiones de diseño, solo pasos y verificaciones.
---

# 17 — Protocolo: separar componentes de iswc-base en un plugin

> Para quién: un agente que EJECUTA, no diseña. Cada paso dice QUÉ hacer, CÓMO comprobarlo y QUÉ hacer si falla.
> Si un paso falla y aquí no dice cómo arreglarlo: PARA, escribe el error exacto y no inventes una solución.
> Las decisiones (qué dominio va a qué plugin, el nombre, el prefijo) ya están tomadas en la tabla de la sección 1.

## Rutas por equipo (haz el switch ANTES de cualquier paso)

Detecta en qué equipo estás: si existe la carpeta de trabajo del PC (Windows) estás en el **PC**; si existe
`/root/work` estás en el **VPS**. Usa SOLO las rutas de la columna de tu equipo. Si una ruta de tu columna no existe,
usa la de la fila «respaldo»; si tampoco existe, PARA y repórtalo (no inventes rutas).

| Qué | PC | VPS |
| --- | --- | --- |
| iswc-base (núcleo) | `<raiz-local>\transversales\iswc-base` | `/root/work/transversales/iswc-base` |
| iswc-diagrams (ejemplo de plugin ya hecho) | `<raiz-local>\transversales\iswc-diagrams` | `/root/work/transversales/iswc-diagrams` |
| Carpeta de un plugin nuevo `<repo>` | `<raiz-local>\transversales\<repo>` | `/root/work/transversales/<repo>` |
| Este protocolo | `<raiz-local>\transversales\iswc-base\skills\iswc-foundation\references\17-protocolo-plugins.md` | `/root/work/transversales/iswc-base/skills/iswc-foundation/references/17-protocolo-plugins.md` |
| Skill del perfil (`iswc-migrar-plugin`) | `<raiz-local>\dsh-perfil-iswc\perfiles\dsh-iswc\skills\iswc-migrar-plugin\SKILL.md` | `/root/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/SKILL.md` |
| Respaldo del protocolo y la skill | `~/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/` | el texto completo va DENTRO del encargo (búscalo ahí) |

Comandos de deno, gh y git son iguales en los dos equipos. En el PC usa rutas con `/` (no `\`).

**Carpeta de trabajo (espacio de escritura)**: SIEMPRE la carpeta PADRE `transversales` (PC `<raiz-local>\transversales`, VPS
`/root/work/transversales`), nunca `iswc-base` sola: el plugin es una carpeta HERMANA de iswc-base y, si el espacio de
escritura es otra carpeta, el sandbox no deja crearla («falla por permisos»). Si aun así ves un error de permisos al
crear la carpeta del plugin: PARA con `[[ENCARGO DETENIDO: permisos en <ruta>]]` (no pidas acceso total).

## Regla de oro: el verificador manda (piloto del 1-dic-2026)

En el piloto, el agente marcó los 8 pasos como «hecha» sin cumplirlos (no borró del núcleo, dejó 9 imports rotos, no
publicó el repo y pineó «main»). Desde entonces **ningún paso se marca hecho por criterio propio**:

1. Al terminar cada paso N corre el verificador (está junto a la skill `iswc-migrar-plugin`):
   `node <ruta de la skill>/verificar.mjs --paso N --base <iswc-base> --plugin <carpeta del plugin> --repo <repo> --dominios <a,b> [--excluir media/icon,media/icons]`
2. Copia en tu to-do la ÚLTIMA línea que imprime (el JSON con `"ok"`).
3. Si sale con código 0 (`"ok":true`): marca el paso como hecho y sigue.
4. Si sale con código 1: haz lo que dice cada línea `FALLA … → <qué hacer>` y vuelve a correrlo. Si después de 3 intentos
   sigue fallando, o la indicación es «PARA», termina con `[[ENCARGO DETENIDO: paso N: <la línea FALLA>]]`.
5. Antes de la marca final corre `--paso todo`: solo con `"ok":true` escribes `[[ENCARGO TERMINADO]]`.

**Dónde se corre**: SOLO en el VPS. En el PC el sandbox de Windows no deja ejecutar `deno` ni `git push` (piloto:
«permisos en D:VPS	ransversales para git push y deno task»). Si estás en el PC: `[[ENCARGO DETENIDO: este protocolo corre en el VPS]]`.

## 0. Reglas que no se rompen

1. **Nada se reescribe**: los componentes se MUEVEN tal cual (mismo `.ts`, `.scss`, `.md`, `.json`). Solo cambian rutas de
   import y registros. Si sientes que hay que cambiar lógica de un componente, PARA y repórtalo.
2. **Los tags no cambian de nombre**: `iswc-bar-chart` sigue siendo `iswc-bar-chart`. Un consumidor que hace
   `L.load('iswc-bar-chart')` debe seguir funcionando igual.
3. **El grafo es un árbol hacia iswc-base**: un plugin puede importar del núcleo (`@jeff-aporta/iswc-base/…`) y de un plugin
   que esté ANTES en la tabla (por ejemplo `iswc-datos` usa los gráficos de `iswc-diagrams`). El núcleo NUNCA importa un plugin.
4. **Un componente = 4 archivos hermanos** (`.ts` `.scss` `.md` `.json`). Se mueven los 4 juntos, siempre.
5. **Todo pin es un SHA de 40 hex**. Nunca `@main`, `@latest` ni SHA corto.
6. **Nada en rojo**: cada paso termina con su verificación en verde antes de pasar al siguiente.

## 1. Los plugins (decidido)

| Orden | Repo (GitHub `Jeff-Aporta/…`) | Carpeta local | Dominios que se mueven desde `iswc-base/src/components/` | Depende de |
| --- | --- | --- | --- | --- |
| 1 | `iswc-diagrams` (YA EXISTE: recibe los gráficos) | `<raiz-local>\transversales\iswc-diagrams` | `charts/`, `data-viz/` | iswc-base |
| 2 | `iswc-datos` | `<raiz-local>\transversales\iswc-datos` | `data/` | iswc-base, iswc-diagrams |
| 3 | `iswc-medios` | `<raiz-local>\transversales\iswc-medios` | `media/` (MENOS `icon.*` e `icons.*`: el ícono es del núcleo), `files/`, `overlays/pdf-viewer.*` | iswc-base |

**Estado final del ecosistema** (autor, 1-dic-2026): iswc-base repartido ÚNICAMENTE en 3 repos de dominio: iswc-diagrams
(diagramas + gráficos), iswc-datos e iswc-medios. **Lo ejecutan sub-agentes MiniMax** (Nemotron quedó retirado: en las
pruebas no completó el runbook). Toda carpeta o repo de prueba (pilotos, `*-piloto`, `iswc-diagrams2` de calibración) se borra al
terminar la prueba; nunca quedan duplicados.

Se queda en el núcleo (`iswc-base`): `actions`, `code`, `feedback`, `forms`, `helpers`, `isp`, `layout`, `navigation`,
`overlays` (menos `pdf-viewer`), `preview`, y `media/icon*`.

Prefijo de tags: **sigue siendo `iswc-`** (no se renombra nada). Prefijo del registrador del plugin: `iswg` (graficos),
`iswdt` (datos), `iswm` (medios).

## 2. Antes de empezar (una vez, lo hace el encargo de preparación)

Los 4 cruces del núcleo hacia los futuros plugins se cambian de import estático a carga por el loader:

| Archivo del núcleo | Import que se quita | Lo que queda |
| --- | --- | --- |
| `layout/md-docs-vault.ts` | `import '…/components/data/meta-list.js'` | `static deps = [..., 'iswc-meta-list']` (el loader lo trae del plugin) |
| `isp/catalogo-gen.ts` | `import '…/components/data/ag-grid.js'` | `static deps = [..., 'iswc-ag-grid']` |
| `data/spreadsheet.ts` (mientras `data` siga en el núcleo) | `import '…/components/charts/…'` | `static deps = [..., 'iswc-chart']` (lo carga el loader); al mover `data` a iswc-datos vuelve a ser import a `@jeff-aporta/iswc-diagrams/…` |
| `actions/utils/button.preview.ts` | `import '…/components/media/icon.js'` | nada: `icon` se queda en el núcleo |
| `overlays/pdf-viewer.ts` | (se mueve entero a iswc-medios) | — |

Verificación: `grep -rn "iswc-base/components/\(charts\|data-viz\|data\|files\)/" src/components/{actions,code,feedback,forms,helpers,isp,layout,navigation,overlays,preview}`
no devuelve nada, y `grep -rn "components/media/" …` solo devuelve imports de `media/icon`.

## 3. Pasos para UN plugin (repetir por cada fila de la tabla, en orden)

Sustituye `<repo>`, `<carpeta>`, `<dominios>` y `<prefijo>` con los de la fila.

### Paso 1 — Crear el repo con la plantilla
```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-app.mjs <carpeta> --prefijo=<prefijo> --titulo="<repo>"
```
(Cuando exista `create-iswc-lib`, usar ese en lugar de `create-iswc-app`, con los mismos argumentos.)
Verificación: `verificar.mjs --paso 1`. PROHIBIDO armar el esqueleto a mano (build.ts, tsconfig propios): si el comando falla, PARA con su error exacto.

### Paso 2 — Mover los componentes (los 4 archivos de cada uno)
Para cada dominio de la fila: copiar `iswc-base/src/components/<dominio>/` completo a `<carpeta>/src/components/<dominio>/`
(incluye `schemas/`, `utils/`, `README.md`). Después BORRARLO de iswc-base con `git rm -r`.
Verificación: `ls <carpeta>/src/components/<dominio>/*.md | wc -l` = el número que había en iswc-base; en iswc-base ya no está.

### Paso 3 — Ajustar las rutas de import (solo texto, sin lógica)
En `<carpeta>/src/components/**`:
- Import a un archivo del MISMO plugin: queda relativo (`./x.js`, `../schemas/x.js`). No cambia.
- Import al núcleo: `@jeff-aporta/iswc-base/<ruta>.js` (igual que antes). No cambia.
- Import a otro dominio que se movió al MISMO plugin: `@jeff-aporta/iswc-base/components/<dominio>/x.js` → `../<dominio>/x.js`.
- Import a un dominio de OTRO plugin (solo iswc-datos → iswc-diagrams): `@jeff-aporta/iswc-base/components/charts/x.js` →
  `@jeff-aporta/iswc-diagrams/components/charts/x.js`, y en `deno.json` → `imports` agregar
  `"@jeff-aporta/iswc-diagrams/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-diagrams@<sha40>/dist/cdn/"`.
Verificación: `deno task check` sin errores.

### Paso 4 — Registrar los tags del plugin
En `<carpeta>/src/js/kit-tags.ts`: `APP_TAGS` = la lista de TODOS los tags movidos (un `iswc-*` por componente, el valor de
`static tag` de cada `.ts`). `KIT_TAGS` = los tags del núcleo que esos componentes piden en `static deps`.
Verificación: `deno task build` termina con `[construirApp] … <prefijo>Loader.min.mjs · N tags` y N = número de componentes.

### Paso 5 — Demos y galería
`<carpeta>/view/demo/manifest.json` = una entrada `{ "tag": "<tag>", "file": "../../src/components/<dominio>/<archivo>.json" }`
por cada componente. El `index.html` de la raíz del plugin es la demo con el shell del kit, IGUAL que
`iswc-diagrams/index.html` (copiarlo y cambiar marca, manifest y SHA). No se escribe UI propia.
Verificación: `deno task test:all` en verde, y abrir la demo: cada componente aparece en el menú con su playground.

### Paso 6 — Publicar el repo
```bash
cd <carpeta> && git add -A && git commit -m "<repo>: componentes <dominios> separados de iswc-base (protocolo 17)"
gh repo create Jeff-Aporta/<repo> --public --source . --push
gh api -X POST repos/Jeff-Aporta/<repo>/pages -f "source[branch]=main" -f "source[path]=/"
```
Verificación: `gh repo view Jeff-Aporta/<repo>` responde; a los ~2 min `https://jeff-aporta.github.io/<repo>/` carga la demo.
Anotar el SHA del commit (`git rev-parse HEAD`): es el pin.

### Paso 7 — iswc-base consume el plugin por el loader
En `iswc-base`:
1. `src/cdn/plugins.json` (o donde el loader registra plugins, igual que `iswc-diagrams`): agregar
   `{ "app": "<repo sin iswc->", "repo": "Jeff-Aporta/<repo>", "sha": "<sha40>", "prefijo": "<prefijo>" }`.
2. La galería del kit (`src/manifest.ts`) lista los componentes del plugin con la marca **Plugin** y el enlace al repo del
   plugin (`https://github.com/Jeff-Aporta/<repo>`) en el presentador de demos.
3. `INDICE.md` y `skills/iswc-base/catalog.md`: los componentes movidos se marcan «plugin `<repo>`» con enlace a su `.md` en
   el repo del plugin.
Verificación: en la demo de iswc-base, un componente movido (p. ej. `iswc-bar-chart`) carga y funciona; `deno task test:all`
de iswc-base en verde.

### Paso 8 — Consumidores
Buscar en el checkout del núcleo quién hace `L.load('<tag movido>')` o importa `@jeff-aporta/iswc-base/components/<dominio movido>/`
y anotarlo en el informe (NO cambiarlos aún: con el loader siguen funcionando). Solo los imports DIRECTOS a archivos movidos
se cambian a `@jeff-aporta/<repo>/components/…`.

## 4. Informe al terminar (formato fijo)
- Repo creado y URL de GitHub Pages.
- SHA del pin.
- Componentes movidos: N (lista de tags).
- `deno task test:all` del plugin: verde/rojo (y fallos exactos si rojo).
- `deno task test:all` de iswc-base: verde/rojo.
- Consumidores encontrados (paso 8).
- Lo que no se pudo hacer y el error exacto.
