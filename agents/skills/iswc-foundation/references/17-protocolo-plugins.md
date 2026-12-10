---
name: protocolo-plugins
description: Protocolo paso a paso para sacar un grupo de componentes de iswc-base a su propio repo-plugin (lib ISWC) y volver a consumirlo por el loader. Escrito para agentes de razonamiento bajo (Nemotron): sin decisiones de diseño, solo pasos y verificaciones.
title: "17 — Protocolo: separar componentes de iswc-base en un plugin"
tags: [iswc-base, skills]
aliases: [protocolo-plugins]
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
| iswc-base (núcleo) | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| iswc-diagrams (ejemplo de plugin ya hecho) | `<raiz-local>\transversales\iswc-full\base\iswc-diagrams` | `/root/work/transversales/iswc-full/base/iswc-diagrams` |
| Carpeta de un plugin nuevo `<repo>` | `<raiz-local>\transversales\<repo>` | `/root/work/transversales/<repo>` |
| Este protocolo | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\skills\iswc-foundation\references\17-protocolo-plugins.md` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/references/17-protocolo-plugins.md` |
| Skill del perfil (`iswc-migrar-plugin`) | `<raiz-local>\dsh-perfil-iswc\perfiles\dsh-iswc\skills\iswc-migrar-plugin\SKILL.md` | `/root/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/SKILL.md` |
| Respaldo del protocolo y la skill | `~/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/` | el texto completo va DENTRO del encargo (búscalo ahí) |

Comandos de deno, gh y git son iguales en los dos equipos. En el PC usa rutas con `/` (no `\`).

**Carpeta de trabajo (espacio de escritura)**: SIEMPRE la carpeta PADRE `transversales` (PC `<raiz-local>\transversales`, VPS
`/root/work/transversales`), nunca `iswc-base` sola: el plugin es una carpeta HERMANA de iswc-base y, si el espacio de
escritura es otra carpeta, el sandbox no deja crearla («falla por permisos»). Si aun así ves un error de permisos al
crear la carpeta del plugin: PARA con `[[ENCARGO DETENIDO: permisos en <ruta>]]` (no pidas acceso total).

**Trabaja en un worktree limpio**: `git worktree add <carpeta-hermana> -b <rama> origin/main` (en el núcleo y en cada
plugin que toques). Los checkouts del VPS los tocan otros agentes: no los edites. Si el repo tiene cambios ajenos sin
commitear, NO los toques: crea un worktree desde `origin/main` y trabaja ahí.

**Red (VPS)**: el proxy del entorno puede bloquear GitHub («CONNECT tunnel failed, response 403»). Si es así, corre
`git`, `gh`, `curl` y `deno` SIN proxy: `env -u https_proxy -u HTTPS_PROXY -u http_proxy -u HTTP_PROXY -u all_proxy
-u ALL_PROXY <comando>`.

## Regla de oro: el verificador manda (piloto del 1-dic-2026)

En el piloto, el agente marcó los 8 pasos como «hecha» sin cumplirlos (no borró del núcleo, dejó 9 imports rotos, no
publicó el repo y pineó «main»). Desde entonces **ningún paso se marca hecho por criterio propio**:

1. Al terminar cada paso N corre el verificador. **El canónico vive en el kit**: `agents/skills/iswc-migrar-plugin/verificar-plugins.mjs`
   (se publica en `dist/cdn/skills/iswc-migrar-plugin/`); la copia de la skill del perfil debe ser ese mismo fichero:
   `node <ruta de la skill>/verificar-plugins.mjs --paso N --base <iswc-base> --plugin <carpeta del plugin> --repo <repo> --dominios <a,b> [--excluir media/icon,media/icons]`
   - **La skill del perfil puede NO existir.** El instalador del perfil (`dsh-homogenize/install.sh`) borra la carpeta de
     skills entera y la vuelve a llenar desde su repo: una skill que no esté en `dsh-homogenize/perfiles/<perfil>/skills/`
     desaparece (pasó el 1-dic-2026 con `iswc-migrar-plugin`). Si no la encuentras en el perfil, usa la del **kit**
     (`<repo>/skills/iswc-migrar-plugin/`) o descárgala del CDN
     (`https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha>/dist/cdn/skills/iswc-migrar-plugin/`).
   - **Verificador viejo (copia anterior al 1-dic-2026): falso positivo conocido.** En el paso 3 falla con «el núcleo aún
     importa dominios movidos» por `overlays/pdf-viewer.ts` (importa `files/utils/file-source.js`): ese archivo se va
     **entero** a iswc-medios (con `files/`), así que su import no es frontera del núcleo. Con el verificador viejo, esa
     FALLA es la única excepción admitida; el canónico ya la tiene en cuenta.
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
| 1 | `iswc-diagrams` (YA EXISTE y ya publica los gráficos) | `<raiz-local>\transversales\iswc-full\base\iswc-diagrams` | `charts/`, `data-viz/` | iswc-base |
| 2 | `iswc-datos` | `<raiz-local>\transversales\iswc-datos` | `data/` | iswc-base, iswc-diagrams |
| 3 | `iswc-medios` | `<raiz-local>\transversales\iswc-medios` | `media/` (MENOS `icon.*` e `icons.*`: el ícono es del núcleo), `files/`, `overlays/pdf-viewer.*` | iswc-base |

**Estado final del ecosistema** (autor, 1-dic-2026): iswc-base repartido ÚNICAMENTE en 3 repos de dominio: iswc-diagrams
(diagramas + gráficos), iswc-datos e iswc-medios. **Lo ejecutan sub-agentes MiniMax** (Nemotron quedó retirado: en las
pruebas no completó el runbook). Toda carpeta o repo de prueba (pilotos, `*-piloto`, `iswc-diagrams2` de calibración) se borra al
terminar la prueba; nunca quedan duplicados.

Se queda en el núcleo (`iswc-base`): `actions`, `code`, `feedback`, `forms`, `helpers`, `isp`, `layout`, `navigation`,
`overlays` (menos `pdf-viewer`), `preview`, y `media/icon*`.

Prefijo de tags: **sigue siendo `iswc-`** (no se renombra nada). Prefijo del registrador del plugin: `iswd` (iswc-diagrams),
`iswdt` (datos), `iswm` (medios).

## 2. Antes de empezar (una vez, lo hace el encargo de preparación) — **YA HECHO (1-dic-2026)**

Los cruces del núcleo hacia los futuros plugins se cambiaron de import estático a **carga por el loader** (el núcleo nunca
importa un plugin):

| Archivo del núcleo | Import que se quita | Lo que queda |
| --- | --- | --- |
| `layout/md-docs-vault.ts` | `import '…/components/data/meta-list.js'` | `static deps = […, 'iswc-meta-list']` (el loader lo trae del plugin) |
| `isp/catalogo-gen.ts` | `import '…/components/data/ag-grid.js'` | `static deps = […, 'iswc-ag-grid']` |
| `data/spreadsheet.ts` (mientras `data` siga en el núcleo) | `import(…)` de los seis `charts/*-chart.js` | `static deps = […, 'iswc-chart']`; las variantes (`iswc-bar-chart`…) se piden **por tag** al loader (`pedirPorTag`) |
| `actions/utils/button.preview.ts` | `import '…/components/media/icon.js'` | nada: `icon` se queda en el núcleo |
| `overlays/pdf-viewer.ts` | (se mueve entero a iswc-medios) | nada: se va con `files/`, que usa |

**Excepción (decidida):** `overlays/pdf-viewer.*` se va ENTERO a `iswc-medios` (con `files/`, que usa): sus imports de
`files/` no son frontera del núcleo y no se tocan. `media/icon` se queda en el núcleo: el ícono no se va.

Verificación (la manda el guardián `agents/tests/gobernanza/nucleo-fronteras.test.ts`, no a mano):

- ningún archivo del núcleo importa `@jeff-aporta/iswc-base/components/{charts,data-viz,data,files,media}/` (salvo
  `media/icon` y lo que se va entero con su dominio);
- el núcleo solo importa el núcleo (ninguna referencia a otro repo);
- los tres cruces de la tabla declaran su tag en `static deps`.

### 2.1 El REGISTRO de plugins del kit (de aquí en adelante, quien cree un plugin lo registra)

El loader resuelve un **tag de plugin** (`iswc-meta-list`, `iswc-chart`…) por el **registro del kit**: qué plugin trae
cada tag, de qué repo y con qué SHA. El registro vive en `agents/scripts/plugins.json` (la misma lista que vigila
`deno task shas`) y el build publica su parte pública en `dist/cdn/plugins.json`; el loader lo pide **una vez por página**
y solo cuando le piden un tag que no está en su catálogo.

```jsonc
{ "app": "datos", "repo": "Jeff-Aporta/iswc-datos", "rama": "main", "prefijo": "iswdt-",
  "sha": "<40 hex>",            // el pin con el que el kit carga el plugin (UN solo sitio)
  "tags": ["iswc-meta-list", "iswc-ag-grid"] }   // los tags que trae (para que el loader sepa de quién son)
```

`loadPlugin` acepta `registra` (los tags que registra el plugin) porque los tags del ecosistema **no empiezan por el
prefijo del registrador** (`iswc-*` con prefijo `iswdt-`): el kit no renombra tags. Si el plugin no registra lo que
declara, la carga falla con el nombre del tag que falta.

### 2.2 Un plugin puede publicar tags que NO llevan su prefijo (`registra`) — RESUELTO (2-dic-2026)

`construirApp` (`src/cdn/build/construir-app.ts`) solo publica tags que empiezan por el prefijo del plugin
(`if (!t.startsWith(\`${opts.prefijo}-\`) throw …`). Los plugins del ecosistema publican tags `iswc-*` (el kit **no**
renombra tags), así que el build fallaba.

**Cómo se resuelve (ya está en el kit):** la LIB declara los tags ajenos a su prefijo en `plugin.registra`:

```ts
// src/utils/build.ts (de la LIB)
plugin: { app: 'datos', repo: 'Jeff-Aporta/iswc-datos', titulo: 'Datos ISWC',
          registra: ['iswc-meta-list', 'iswc-ag-grid', …] },
```

- el **build** acepta esos tags (sin la lista, falla: un tag ajeno al prefijo no se publica a escondidas);
- el **manifiesto** (`plugin.json`) los publica en `registra` y el validador del cargador externo los acepta;
- el **registro del kit** (`agents/scripts/plugins.json`) lista esos mismos tags: es lo que el enrutador usa para saber a qué
  plugin pedir un tag (`loadPlugin` exige que el plugin registre lo que declara).

La lista `registra` del build y la lista `tags` del registro tienen que ser **las mismas**: si no, el enrutador pide un
tag que el plugin no registra y la carga falla (`loadPlugin: … no registró <tag>`).

### 2.3 Dónde viven los componentes de un plugin (OJO: no es `src/components/`)

Una LIB (plugin) **no** usa el arbol de componentes del núcleo. Sus componentes van en
`<lib>/src/js/components/<prefijo>/<dominio>/` (por ejemplo `iswc-diagrams/src/js/components/iswd/charts/`) y el build
los publica en `dist/cdn/js/components/<prefijo>/<dominio>/`. El `kit-tags.ts` de la LIB declara `APP_TAGS` (los tags
`iswc-*` que publica) y `RUTAS` (la ruta publicada de cada tag, cuando no coincide con el nombre del tag).

El verificador (`verificar-plugins.mjs`) mira **las dos** rutas: `src/components/<dominio>/` (núcleo) y
`src/js/components/<prefijo>/<dominio>/` (LIB). Si usas otra, el verificador da FALLA aunque el trabajo esté bien.

## 3. Pasos para UN plugin (repetir por cada fila de la tabla, en orden)

Sustituye `<repo>`, `<carpeta>`, `<dominios>` y `<prefijo>` con los de la fila.

### Paso 1 — Crear el repo (LIB) con la plantilla
```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-lib.mjs <carpeta> --prefijo=<prefijo> --titulo="<repo>" --repo-lib=<dueño/repo>
```
OJO: `--repo-lib` es el repo de la LIB NUEVA (`--repo` sería el repo DEL KIT: no se usa aquí).
Verificación: `verificar-plugins.mjs --paso 1`. PROHIBIDO armar el esqueleto a mano (build.ts, tsconfig propios): si el comando falla, PARA con su error exacto.

### Pasos 2 a 5 — Mover los componentes, ajustar imports, registrar tags y generar la galería

**Los cuatro pasos los HACE el script** `migrar-a-plugin` (determinista e idempotente). El agente NO copia
ficheros ni reescribe imports a mano:

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs --base <iswc-base> --plugin <carpeta> --dominios <a,b> [--excluir media/icon,media/icons] [--sha-plugin <sha40>] [--repo-plugin <dueño/repo>]
```

Qué hace (todo en un comando, y avisa por si algo no se puede hacer):

| Paso | Qué hace el script | Qué comprueba el agente |
| --- | --- | --- |
| 2 | copia el dominio COMPLETO (los 4 archivos de cada componente + `schemas/` + `utils/` + `README.md`) a `<lib>/src/js/components/<prefijo>/<dominio>/` y lo BORRA del núcleo (`git rm -r`) | `verificar-plugins.mjs --paso 2` |
| 3 | reescribe los imports: en la lib, `@jeff-aporta/iswc-base/components/<dominio movido>/…` → relativo; en el núcleo, el import dinámico de un componente movido → `customElements.whenDefined('<tag>')` y el tag a `static deps`; los `@use` de SCSS del núcleo → parciales vendorizados | `verificar-plugins.mjs --paso 3` |
| 4 | llena `APP_TAGS` y `RUTAS` de `<lib>/src/js/kit-tags.ts` con los tags movidos | `verificar-plugins.mjs --paso 4` |
| 5 | genera `<lib>/view/demo/manifest.json` (una entrada por componente con módulo propio) | `verificar-plugins.mjs --paso 5` |

El script imprime siempre un INFORME JSON: cópialo al informe del encargo. Lo que hay que leer:

- `subcomponentes`: tags sin módulo propio (variantes de una fábrica, p. ej. `iswc-kanban-card`, que vive
  dentro de `kanban.ts`). **La LIB también los publica**: tienen ficha y demo propias, así que entran en
  `APP_TAGS`, en `RUTAS` (con la ruta del módulo de su padre) y en la galería. El script los deja ya puestos.
- `avisos`: p. ej. un import ESTÁTICO de un componente movido (el núcleo no puede importar un plugin): se
  revisa a mano.
- `errores`: un paso falló → el script sale con código 1.

Si el script falla: lee su salida exacta, corrige (NO edites el resultado a mano: vuelve a correrlo) y repite.
El script es idempotente: correrlo dos veces no rompe nada.

**Lo que hay que ajustar en el NÚCLEO** (el script mueve los ficheros; esto lo toca el agente):
1. `agents/scripts/plugins.json`: la entrada del plugin con su SHA publicado y **su lista de `tags`** (lo hace el
   script con `--sha-plugin <sha40>`; el SHA es el del commit publicado del plugin, no uno local).
2. `src/manifest.ts`: cada componente movido se marca como **«Plugin»** y **pierde** `script`/`style`/`page`
   (sus ficheros no están en el kit: el schema lo prohibe). Lo hace el script con `--sha-plugin`.
3. `manifest.js` (el de la raíz) y `src/previews/catalog.ts`: quitar las entradas de los componentes movidos
   (el kit ya no los publica).
4. `agents/skills/iswc-base/SKILL.md` (bloque `<!-- catalogo:inicio -->`) y `agents/skills/iswc-base/catalog.md`: la fila de
   cada componente movido pasa a enlazar **su `.md` en el repo del plugin**
   (`https://github.com/<repo>/blob/main/<ruta>.md`). El generador (`agents/scripts/sondas/sync-skill-catalog.mjs`)
   **conserva** esas filas (no puede saber el nombre del fichero dentro del plugin).
5. `agents/specs/componentes.md`: la sección del dominio dice que ya no vive en el kit.
6. **Los tests de los componentes movidos se BORRAN del kit** (prueban algo que ya no está) y la LIB siembra los
   suyos mínimos (los cuatro archivos, la ficha y su línea en la galería). Los guardianes del kit que miran
   «los componentes del kit» (umbrales de cantidad, catálogos, smoke de un componente) se adaptan.
7. `deno task build` + `deno task bundle` **antes** del gate: el gate NO rebuildea, así que `dist/cdn/plugins.json`
   (el registro que ve el loader) se quedaría viejo.

**Lo que NO hace el script** (toca a mano, y avisa):
- el pin del plugin que se importa (p. ej. `iswc-datos` → `iswc-diagrams`): se añade a `deno.json` → `imports`
  como `"@jeff-aporta/iswc-diagrams/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-diagrams@<sha40>/dist/cdn/"`
  (SHA de 40 hex, y **publicado**: jsDelivr da 404 a un SHA que no esté en GitHub). OJO: el proxy del entorno
  bloquea el CDN ("CONNECT tunnel failed, response 403"): `deno`, `git`, `gh` y `curl` se corren **sin proxy**
  (`env -u https_proxy -u HTTPS_PROXY -u http_proxy -u HTTP_PROXY -u all_proxy -u ALL_PROXY <comando>`);
- el `index.html` de la raíz de la LIB (la demo con el shell del kit): se copia el de `iswc-diagrams` y se cambian
  marca, manifest y SHA. No se escribe UI propia.

### 3.1 Un dominio que se mueve **PARTE** (fila 3: `media` sin el ícono, `overlays` sin el resto)

`migrar-a-plugin` mueve dominios ENTEROS. Cuando solo una parte del dominio se va, hay que decirlo con dos listas
(las dos son **por ruta relativa al dominio**, separadas por comas):

| Lista | Qué hace | Ejemplo (fila 3) |
| --- | --- | --- |
| `--excluir <dominio/ruta,…>` | **NO** se copia al plugin y **SE QUEDA** en el núcleo (el ícono es del núcleo) | `media/icon`, `media/icon-explorer`, `media/utils/icon.preview.ts`, `overlays/command-palette`, `overlays/schemas/window.schemas.ts` |
| `--compartir <dominio/ruta,…>` | Se **copia** al plugin y **TAMBIÉN se queda** en el núcleo (lo usan los dos) | `overlays/utils/_surface-bar.scss` (la usa `pdf-viewer.scss` y `window.scss`) |

Lo que hace la herramienta con esas listas (arreglado el 2-dic-2026, fila 3):

- el `git rm` del núcleo borra **solo lo que se va**: lo excluido y lo compartido se quedan (antes se borraba el
  dominio entero y el ícono se perdía);
- un componente que se mueve y **importa a uno que se queda** pasa a pedirlo por el **alias del kit**
  (`@jeff-aporta/iswc-base/components/media/icon.js`): el núcleo no puede importar a un plugin, pero el plugin sí
  puede importar al núcleo;
- el `README.md` del dominio **se regenera en el núcleo** (lo escribe el build, `agents/scripts/readmes-componentes.mjs`):
  el núcleo lo necesita si queda algún componente del dominio (los de un plugin no se listan ahí).

**Lo que hay que mirar al final (todo esto lo vigila el verificador)**:

- el `registra` del plugin lo pone la **plantilla** de la LIB (`registra: [...APP_TAGS]` en `src/utils/build.ts`): si
  la LIB se creó con una plantilla vieja, hay que añadirlo a mano (el verificador, paso 4, dice cómo);
- los **parciales SCSS del núcleo** que usa un componente (`@use '../../core/popover-panel'`) los baja
  `deno task vendor:scss`: si el parcial no está en la lista de `scripts/vendor/vendor-scss.mjs`, el build falla con
  «Can't find stylesheet to import» (se añade a la plantilla de la LIB y a la LIB en curso);
- las **fichas con refs mutables** (`@main` en una URL) las vigila `deno task pin` de la LIB: se fijan al SHA del pin.

### Paso 6 — Publicar el repo
```bash
cd <carpeta> && git add -A && git status --short && git commit -m "<repo>: componentes <dominios> separados de iswc-base (protocolo 17)"
gh repo create Jeff-Aporta/<repo> --public --source . --push
gh api -X POST repos/Jeff-Aporta/<repo>/pages -f "source[branch]=main" -f "source[path]=/"
```
Verificación: `gh repo view Jeff-Aporta/<repo>` responde; a los ~2 min `https://jeff-aporta.github.io/<repo>/` carga la demo.
Anotar el SHA del commit (`git rev-parse HEAD`): es el pin.

### Paso 7 — iswc-base consume el plugin por el loader
En `iswc-base` (lo hace `migrar-a-plugin` con `--sha-plugin <sha40>`, o a mano si el plugin ya estaba publicado):
1. `agents/scripts/plugins.json` (el REGISTRO del kit: el mismo donde está `iswc-diagrams`): la entrada del plugin con
   `{ "app": "<app>", "repo": "Jeff-Aporta/<repo>", "sha": "<sha40>", "prefijo": "<prefijo>", "tags": [<los mismos que
   `registra` del build>] }`. **La lista `tags` es obligatoria**: es lo que el enrutador usa para saber a qué plugin
   pedir un tag, y `loadPlugin` falla si el plugin no registra lo que el registro declara.
2. La galería del kit (`src/manifest.ts`): los componentes del plugin llevan la marca **Plugin** y el enlace a su repo
   (`plugin: { repo: 'Jeff-Aporta/<repo>', url: 'https://github.com/Jeff-Aporta/<repo>' }`; el schema lo acepta en
   `src/manifest.schemas.ts`). El presentador de demos muestra la insignia «Plugin» y lleva a su repo: la ficha de un
   componente de plugin no está en el kit (vive en el plugin), así que el kit no finge una vista.
3. `INDICE.md` y `agents/skills/iswc-base/catalog.md`: los componentes movidos se marcan «plugin `<repo>`» con enlace a su
   `.md` en el repo del plugin.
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
