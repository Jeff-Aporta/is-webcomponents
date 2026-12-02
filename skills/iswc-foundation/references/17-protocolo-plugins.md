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

1. Al terminar cada paso N corre el verificador. **El canónico vive en el kit**: `skills/iswc-migrar-plugin/verificar-plugins.mjs`
   (se publica en `dist/cdn/skills/iswc-migrar-plugin/`); la copia de la skill del perfil debe ser ese mismo fichero:
   `node <ruta de la skill>/verificar-plugins.mjs --paso N --base <iswc-base> --plugin <carpeta del plugin> --repo <repo> --dominios <a,b> [--excluir media/icon,media/icons]`
   - **La skill del perfil puede NO existir.** El instalador del perfil (`dsh-homogenize/install.sh`) borra la carpeta de
     skills entera y la vuelve a llenar desde su repo: una skill que no esté en `dsh-homogenize/perfiles/<perfil>/skills/`
     desaparece (passó el 1-dic-2026 con `iswc-migrar-plugin`). Si no la encuentras en el perfil, usa la del **kit**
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

Verificación (la manda el guardián `tests/gobernanza/nucleo-fronteras.test.ts`, no a mano):

- ningún archivo del núcleo importa `@jeff-aporta/iswc-base/components/{charts,data-viz,data,files,media}/` (salvo
  `media/icon` y lo que se va entero con su dominio);
- el núcleo solo importa el núcleo (ninguna referencia a otro repo);
- los tres cruces de la tabla declaran su tag en `static deps`.

### 2.1 El REGISTRO de plugins del kit (de aquí en adelante, quien cree un plugin lo registra)

El loader resuelve un **tag de plugin** (`iswc-meta-list`, `iswc-chart`…) por el **registro del kit**: qué plugin trae
cada tag, de qué repo y con qué SHA. El registro vive en `scripts/plugins.json` (la misma lista que vigila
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

`construirApp` solo publica tags que empiezan por el prefijo del plugin (`if (!t.startsWith(\`${opts.prefijo}-\`)) throw …`).
Los plugins del ecosistema publican tags `iswc-*` (el kit **no** renombra tags), así que el build fallaba.

**Cómo se resuelve (ya está en el kit):** la app declara los tags ajenos a su prefijo en `plugin.registra`:

```ts
// src/utils/build.ts (de la LIB)
plugin: { app: 'diagrams', repo: 'Jeff-Aporta/iswc-diagrams', titulo: 'Diagramas ISWC',
          registra: ['iswc-chart', 'iswc-bar-chart', …] },
```

- el **build** acepta esos tags (sin la lista, falla: un tag ajeno al prefijo no se publica a escondidas);
- el **manifiesto** (`plugin.json`) los publica en `registra` y el validador del cargador externo los acepta;
- el **registro del kit** (`scripts/plugins.json`) lista esos mismos tags: es lo que el enrutador usa para saber a qué
  plugin pedir un tag (`loadPlugin` exige que el plugin registre lo que declara).

La lista `registra` del build y la lista `tags` del registro tienen que ser **las mismas**: si no, el enrutador pide un
tag que el plugin no registra y la carga falla (`loadPlugin: … no registró <tag>`).

## 3. Pasos para UN plugin (repetir por cada fila de la tabla, en orden)

Sustituye `<repo>`, `<carpeta>`, `<dominios>` y `<prefijo>` con los de la fila.

### Paso 1 — Crear el repo con la plantilla
```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-app.mjs <carpeta> --prefijo=<prefijo> --titulo="<repo>"
```
(Cuando exista `create-iswc-lib`, usar ese en lugar de `create-iswc-app`, con los mismos argumentos.)
Verificación: `verificar-plugins.mjs --paso 1`. PROHIBIDO armar el esqueleto a mano (build.ts, tsconfig propios): si el comando falla, PARA con su error exacto.

### Paso 2 — Mover los componentes (los 4 archivos de cada uno)
Para cada dominio de la fila: copiar `iswc-base/src/components/<dominio>/` completo a
`<carpeta>/src/js/components/<prefijo>/<dominio>/` (incluye `schemas/`, `utils/`, `README.md`). Después BORRARLO de
iswc-base con `git rm -r`.
Verificación: `ls <carpeta>/src/js/components/<prefijo>/<dominio>/*.md | wc -l` = el número que había en iswc-base; en
iswc-base ya no está.

> **La carpeta de los componentes es `src/js/components/<prefijo>/<dominio>/`** (el estándar de las LIBs: `iswc-diagrams`
> los tiene en `src/js/components/iswd/charts/`). El módulo conserva su nombre (`chart.ts`, `maps.ts`) y su ficha
> (`chart.json`): no se renumeran al moverse.

> **Herramienta (2-dic-2026):** la rama `create-iswc` del kit trae `skills/iswc-foundation/tools/migrar-a-plugin.ts`
> (bundle en `dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs`): copia el dominio, lo borra del núcleo,
> reescribe los imports, llena `APP_TAGS`/`RUTAS` y genera `view/demo/manifest.json`. Úsala si está integrada; si no,
> los pasos de aquí valen. **Dos fallos conocidos:** (a) su `--simular` se rompe (lee ficheros que no ha copiado):
> úsalo sin `--simular`; (b) **sobrescribe** `view/demo/manifest.json` en vez de añadir entradas: guarda el manifiesto
> antes de correrlo y vuelve a unir las entradas.

### Paso 3 — Ajustar las rutas de import (solo texto, sin lógica)
En `<carpeta>/src/js/components/**`:
- Import a un archivo del MISMO plugin: queda relativo (`./x.js`, `../schemas/x.js`). No cambia.
- Import al núcleo: `@jeff-aporta/iswc-base/<ruta>.js` (igual que antes). No cambia.
- Import a otro dominio que se movió al MISMO plugin: `@jeff-aporta/iswc-base/components/<dominio>/x.js` → `../<dominio>/x.js`.
- Import a un dominio de OTRO plugin (solo iswc-datos → iswc-diagrams): `@jeff-aporta/iswc-base/components/charts/x.js` →
  `@jeff-aporta/iswc-diagrams/components/charts/x.js`, y en `deno.json` → `imports` agregar
  `"@jeff-aporta/iswc-diagrams/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-diagrams@<sha40>/dist/cdn/"`.
Verificación: `deno task check` sin errores.

### Paso 4 — Registrar los tags del plugin
En `<carpeta>/src/js/kit-tags.ts`: `APP_TAGS` = la lista de TODOS los tags movidos (el `tag` de cada ficha `.json`; ojo: las
variantes tipadas —`iswc-bar-chart`— no tienen `static tag`, se registran solas: su tag está en su `.json`).
`RUTAS` = la ruta publicada del módulo de cada tag (`js/components/<prefijo>/<dominio>/<módulo>.js`): el módulo NO se
llama como el tag (`chart.ts`, no `iswc-chart.ts`), así que su ruta se declara.
`KIT_TAGS` = los tags del núcleo que esos componentes piden en `static deps`.
Y en `<carpeta>/src/utils/build.ts`: `plugin.registra` = los tags que NO llevan el prefijo de la app (sección 2.2).
Verificación: `deno task build` termina con `[construirApp] … <prefijo>Loader.min.mjs · N tags` y N = número de componentes.

### Paso 5 — Demos y galería
`<carpeta>/view/demo/manifest.json` = una entrada `{ "tag": "<tag>", "file": "../../src/js/components/<prefijo>/<dominio>/<archivo>.json" }`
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
1. `scripts/plugins.json` (el REGISTRO del kit: el mismo donde está `iswc-diagrams`): la entrada del plugin con
   `{ "app": "<app>", "repo": "Jeff-Aporta/<repo>", "sha": "<sha40>", "prefijo": "<prefijo>", "tags": [<los mismos que
   `registra` del build>] }`. **La lista `tags` es obligatoria**: es lo que el enrutador usa para saber a qué plugin
   pedir un tag, y `loadPlugin` falla si el plugin no registra lo que el registro declara.
2. La galería del kit (`src/manifest.ts`): los componentes del plugin llevan la marca **Plugin** y el enlace a su repo
   (`plugin: { repo: 'Jeff-Aporta/<repo>', url: 'https://github.com/Jeff-Aporta/<repo>' }`; el schema lo acepta en
   `src/manifest.schemas.ts`). El presentador de demos muestra la insignia «Plugin» y lleva a su repo: la ficha de un
   componente de plugin no está en el kit (vive en el plugin), así que el kit no finge una vista.
3. `INDICE.md` y `skills/iswc-base/catalog.md`: los componentes movidos se marcan «plugin `<repo>`» con enlace a su `.md` en
   el repo del plugin.
Verificación: en la demo de iswc-base, un componente movido (p. ej. `iswc-bar-chart`) carga y funciona; `deno task test:all`
de iswc-base en verde.

### Paso 8 — Consumidores
Buscar en el checkout del núcleo quién hace `L.load('<tag movido>')` o importa `@jeff-aporta/iswc-base/components/<dominio movido>/`
y anotarlo en el informe (NO cambiarlos aún: con el loader siguen funcionando). Solo los imports DIRECTOS a archivos movidos
se cambian a `@jeff-aporta/<repo>/components/…`.

## 3.1 Lo que hay que AJUSTAR en el núcleo cuando un dominio sale (2-dic-2026)

Sacar un dominio del kit **no es solo borrar la carpeta**: el núcleo tiene fichas, catálogos y guardianes que dan por
hecho que ese dominio está aquí. Si no se ajustan, el gate se pone en rojo porTests que ya no aplican. Esta es la lista
de lo que hubo que tocar en la fila 1 (graficas → `iswc-diagrams`):

**Fichas y catálogos del núcleo**
- `src/manifest.ts`: la entrada del componente movido se queda, pero **sin `script`, `style` ni `page`** (sus ficheros
  no están en el kit) y con la marca `plugin: { repo, url }`. El schema (`src/manifest.schemas.ts`) acepta `script`
  opcional, pero **solo** si la entrada es de un plugin (un `superRefine` lo exige: sin `script` tiene que haber
  `plugin`, y con `plugin` no puede haber `script`).
- `src/app/app.ts`: el nav de la galería incluye los componentes de plugin (antes solo los que tenían `page`); el item
  es un `<a>` con el enlace al repo y la etiqueta «Plugin» (no un `<button>`). Al tipar, `item` es
  `HTMLElement`: hay que castear a `HTMLAnchorElement` para poner `href`/`target`/`rel` (si no, el typecheck sube).
- `manifest.js` (el de la **raíz**, el «clásico»): fuera las entradas de los componentes movidos, como se hizo con los
  diagramas en su día.
- `src/components/index.ts` (el barril CDN-first): fuera los tags movidos (ya no hay `dist/cdn/<cat>/<tag>.min.mjs` que
  cargar).
- `src/previews/catalog.ts`: se regenera (`deno task previews:catalog`); el catálogo del núcleo ya no lista las demos
  de los componentes movidos.
- `skills/iswc-base/SKILL.md`: la fila de cada componente movido pasa a enlazar su `.md` **en el repo del plugin**
  (`https://github.com/<owner>/<repo>/blob/main/src/js/components/<prefijo>/<dominio>/<archivo>.md`).
- `specs/componentes.md`: la sección del dominio dice que ya vive en la LIB.

**Guardianes que hay que enseñar a reconocer los plugins** (si no, el gate sale en rojo):
`tests/gobernanza/cdn-folders.test.ts` (las entradas de plugin no las sirve el kit),
`tests/gobernanza/manifest-paths.test.ts` (el `plugin` se mira **antes** de exigir `script`),
`tests/gobernanza/preview-json-contract.test.ts`, `tests/gobernanza/contrato-cuatro-archivos.test.ts` (el validador
`tests/.audit/motor/validators/cuatro-archivos.ts` salta las entradas de plugin),
`tests/gobernanza/web-types.test.ts` (los metadatos del editor son del núcleo: los del plugin, en su repo),
`tests/gobernanza/motor.test.ts` (el catálogo del núcleo no incluye los del plugin),
`tests/gobernanza/skill-manifest-cruce.test.ts` (la guía de un componente de plugin es una URL a **otro** repo: cuenta
como guía y no se busca en el kit), `tests/gobernanza/json-minificado.test.ts` (el umbral de fichas baja),
`tests/gobernanza/chart-tokens.test.ts` (el guardián de colores fijos pasa a la LIB, si el dominio eran gráficas),
`tests/componentes/viewer-opt-in.test.ts` y `tests/componentes/palette-and-snippet-contract.test.ts` (si el dominio movido
era el que tenía el visor o la paleta).

**Pruebas que se BORRAN (obsoletas)**: las del componente movido que están en el kit (`tests/exhaustivo/charts-*.test.ts`,
`tests/componentes/chart-palette.test.ts`, `tests/componentes/marks-extra.test.ts`): prueban componentes que ya no son del
núcleo. En su lugar, en la LIB, se siembran las **mínimas** (al QUÉ, no al CÓMO): que el módulo y su hoja existen, que la
ficha es `iswc-preview/v1`, que está en la galería y que el `plugin.json` publicado declara `registra`.

**El `dist/`**: se regenera y se commitea **aparte** (`deno task build` y `deno task bundle`, que es lo que produce
`dist/previews/`), como siempre.

## 3.2 Cuando el kit del pin aún NO está publicado (sin red) — el ESPEJO LOCAL

Si la LIB se construye contra un kit que todavía no está en GitHub (o si el nodo no tiene salida a internet), el build
falla al bajar el kit del CDN. La solución es un **espejo local**: el árbol del kit en local, y las fuentes del kit
resueltas contra él en vez de contra jsDelivr.

- El **alias `@jeff-aporta/iswc-base/` NO se toca**: sigue siendo la URL del CDN (es lo que sirven los artefactos).
- El `dist/` construido **no debe llevar ninguna ruta `file://`**: se comprueba antes de commitearlo.
- El **grafo de modulos** (`deps.json`) del kit es un *índice*: el grafo va en `deps/<cat>.json`. El vendorizado lo
  une; con el espejo hay que unirlo a mano (`{ sha, tags, core, v }`) o el build del plugin revienta al leer `deps.core`.

## 4. Informe al terminar (formato fijo)
- Repo creado y URL de GitHub Pages.
- SHA del pin.
- Componentes movidos: N (lista de tags).
- `deno task test:all` del plugin: verde/rojo (y fallos exactos si rojo).
- `deno task test:all` de iswc-base: verde/rojo.
- Consumidores encontrados (paso 8).
- Lo que no se pudo hacer y el error exacto.
- Pruebas borradas (obsoletas) y pruebas sembradas (mínimas, al QUÉ).
- Aprendizaje: qué del protocolo o del verificador no sirvió tal cual, y cómo se corrigió.
- `RUNBOOK NUEVO: <perfil>/<nombre>` si el encargo se resolvió de forma repetible.
