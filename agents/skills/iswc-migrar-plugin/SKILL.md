---
name: iswc-migrar-plugin
description: Separar un grupo de componentes de iswc-base a su propio repo-plugin y volver a consumirlo por el loader, siguiendo el protocolo 17 al pie de la letra. Usar en cualquier encargo que diga «plugin», «separar», «mover componentes a», «iswc-datos» o «iswc-medios». Pasos fijos, sin decisiones de diseño.
title: iswc-migrar-plugin
tags: [iswc-base, skills]
aliases: [iswc-migrar-plugin]
---

# iswc-migrar-plugin

**El protocolo completo y canónico** es `17-protocolo-plugins.md` (ruta según tu equipo en la tabla de abajo). **Léelo entero antes de tocar nada.** Esta skill repite las reglas a propósito, para que no se pierdan.

> **Dónde vive esta skill (1-dic-2026):** el canónico está en el **kit**: `iswc-base/skills/iswc-migrar-plugin/` (SKILL.md + `verificar-plugins.mjs`), que el build publica en `dist/cdn/skills/iswc-migrar-plugin/`. La copia del perfil (`~/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/`) se **borra** cada vez que se reinstala el perfil (el instalador rehace la carpeta de skills entera): si no está en el repo, se pierde. **Usa la del kit** (o copia la del kit sobre la del perfil).

## Rutas por equipo (haz el switch ANTES de cualquier paso)

Detecta en qué equipo estás: si existe la carpeta de trabajo del PC (`<raiz-local>`, la del protocolo 17) estás en el
**PC**; si existe
`/root/work` estás en el **VPS**. Usa SOLO las rutas de la columna de tu equipo. Si una ruta de tu columna no existe,
usa la de la fila «respaldo»; si tampoco existe, PARA y repórtalo (no inventes rutas).

| Qué | PC | VPS |
| --- | --- | --- |
| iswc-base (núcleo) | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| iswc-diagrams (ejemplo de plugin ya hecho) | `<raiz-local>\transversales\iswc-full\base\iswc-diagrams` | `/root/work/transversales/iswc-full/base/iswc-diagrams` |
| Carpeta de un plugin nuevo `<repo>` | `<raiz-local>\transversales\<repo>` | `/root/work/transversales/<repo>` |
| Este protocolo | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\skills\iswc-foundation\references\17-protocolo-plugins.md` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/references/17-protocolo-plugins.md` |
| Esta skill y su verificador | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\skills\iswc-migrar-plugin\` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-migrar-plugin/` |
| Skill del perfil (copia) | `<raiz-local>\dsh-perfil-iswc\perfiles\dsh-iswc\skills\iswc-migrar-plugin\SKILL.md` | `/root/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/SKILL.md` |
| Respaldo del protocolo y la skill | `~/.dsh/profiles/dsh-iswc/skills/iswc-migrar-plugin/` | el texto completo va DENTRO del encargo (búscalo ahí) |

Comandos de deno, gh y git son iguales en los dos equipos. En el PC usa rutas con `/` (no `\`).

**Carpeta de trabajo (espacio de escritura)**: SIEMPRE la carpeta PADRE `transversales` (PC `<raiz-local>\transversales`, VPS
`/root/work/transversales`), nunca `iswc-base` sola: el plugin es una carpeta HERMANA de iswc-base y, si el espacio de
escritura es otra carpeta, el sandbox no deja crearla («falla por permisos»). Si aun así ves un error de permisos al
crear la carpeta del plugin: PARA con `[[ENCARGO DETENIDO: permisos en <ruta>]]` (no pidas acceso total).

**Trabaja en un worktree limpio**: `git worktree add WT/<nombre> -b <rama> origin/main` (la carpeta `WT/` del repo está
en `.gitignore`). Los checkouts del VPS los tocan otros agentes: no los edites.

## Regla de oro: el verificador manda

Después de CADA paso: `node <ruta de esta skill>/verificar-plugins.mjs --paso N --base <iswc-base> --plugin <carpeta del plugin> --repo <repo> --dominios <a,b> [--excluir media/icon,media/icons] [--compartir <dominio/ruta,...>]`
(está en esta misma carpeta de la skill). Solo con código 0 marcas el paso como hecho, y copias su última línea (JSON) en el to-do. Con código 1 haces lo que dice cada `FALLA → …`; a los 3 intentos, o si dice PARA: `[[ENCARGO DETENIDO: paso N: <línea FALLA>]]`. Antes de terminar: `--paso todo` en verde.
**Solo en el VPS** (en el PC el sandbox no deja correr deno ni git push).

> **Verificador viejo (el de la copia del perfil, anterior al 1-dic-2026): tiene un falso positivo.** En el paso 3 falla con
> «el núcleo aún importa dominios movidos» por `overlays/pdf-viewer.ts` (importa `files/utils/file-source.js`): ese archivo
> se va **entero** a iswc-medios (con `files/`), así que su import no es una frontera del núcleo. Si usas el verificador viejo,
> esa FALLA se acepta (es la única excepción); el canónico (el de esta skill, en el kit) ya la tiene en cuenta.

## Cuando el dominio se mueve PARTE (fila 3: `media` sin el ícono, `overlays` sin el resto)

`migrar-a-plugin` mueve dominios enteros, pero un dominio puede quedar **partido**. Se dice con dos listas (por ruta
relativa al dominio):

- `--excluir <dominio/ruta,…>`: **no** se copia al plugin y **se queda** en el núcleo (el ícono es del núcleo);
- `--compartir <dominio/ruta,…>`: se **copia** al plugin y **también se queda** (lo usan los dos: p. ej.
  `overlays/utils/_surface-bar.scss`, que usan `pdf-viewer.scss` y `window.scss`).

Lo que hace la herramienta (arreglado el 2-dic-2026, fila 3):

- el `git rm` del núcleo borra **solo lo que se va** (antes borraba el dominio entero y se perdía el ícono);
- un componente que se mueve e **importa a uno que se queda** lo pide por el **alias del kit**
  (`@jeff-aporta/iswc-base/components/media/icon.js`): el núcleo no importa a un plugin, el plugin sí al núcleo;
- el `README.md` del dominio se **regenera en el núcleo** (lo escribe el build): el núcleo lo necesita si queda
  algún componente del dominio, y los de un plugin no se listan ahí.

Y lo que hay que tener a mano (el verificador lo dice si falta):

- el `registra` del plugin lo pone la **plantilla** de la LIB (`registra: [...APP_TAGS]`); si la LIB se creó con una
  plantilla vieja, se añade a mano;
- los **parciales SCSS del núcleo** que usa un componente (`@use '../../core/popover-panel'`) los baja
  `deno task vendor:scss`: si el parcial no está en `scripts/vendor/vendor-scss.mjs`, el build falla;
- las **fichas con `@main`** las vigila `deno task pin` de la LIB: se fijan al SHA del pin.

## Antes de empezar, escribe tu to-do con ESTOS 8 pasos (uno por tarea)
1. Crear el repo con la plantilla (`create-iswc-lib`, o `create-iswc-app` si aún no existe). Nunca a mano.
2. Mover los componentes (los 4 archivos de cada uno) a `src/js/components/<prefijo>/<dominio>/` y borrarlos de iswc-base con `git rm -r`.
3. Ajustar las rutas de import (solo texto).
4. Registrar los tags en `kit-tags.ts` del plugin (`APP_TAGS` + `RUTAS`) y en `plugin.registra` (los que no llevan su prefijo).
5. Demo y galería (copiar `iswc-diagrams/index.html`, manifest con todos los componentes).
6. Publicar: commit, `gh repo create … --public --push`, GitHub Pages; anotar el SHA.
7. **iswc-base consume el plugin por el loader**: la entrada en `agents/scripts/quality/plugins.json` del kit (con `sha` y `tags`; es el
   registro que publica `dist/cdn/plugins.json` y usa el loader), la marca «Plugin» en `src/manifest.ts` (+ su schema),
   `INDICE.md` y el catálogo (`agents/skills/iswc-base/catalog.md`: cada componente movido, con enlace a su `.md` en el repo del plugin).
8. Buscar consumidores y escribir el informe con el formato fijo.

## La sección 2 del protocolo YA ESTÁ HECHA (1-dic-2026): no la repitas

El núcleo **ya no importa** los dominios que se van: `md-docs-vault` pide `iswc-meta-list`, `catalogo-gen` pide
`iswc-ag-grid` y `spreadsheet` pide `iswc-chart` por `static deps` (lo trae el loader). El guardián
`agents/tests/governance/components/core-boundaries.test.ts` lo vigila. **No toques esos imports**: si un componente del núcleo necesita un
tag de un plugin, se pide por `static deps` (o por `iswcLoader.ensure(tag)`), nunca importándolo.

El loader ya resuelve un **tag de plugin** por su nombre (`L.load('iswc-meta-list')`): busca el tag en el **registro del
kit** (`dist/cdn/plugins.json`, que sale de `agents/scripts/quality/plugins.json`), carga ese plugin y su tag. Por eso el paso 7 mete en
`agents/scripts/quality/plugins.json` la entrada del plugin con su `sha` (40 hex) y la lista de `tags` que trae.

## Las 6 reglas (si dudas, vuelve aquí)
1. **No reescribes lógica.** Solo MUEVES archivos y cambias texto de rutas y registros. Si algo pide cambiar lógica: PARA y repórtalo.
2. **Los tags NO cambian de nombre.** `iswc-bar-chart` sigue siendo `iswc-bar-chart`.
3. **El núcleo nunca importa un plugin.** El plugin puede importar el núcleo y los plugins que van ANTES en la tabla.
4. **Un componente = 4 archivos** (`.ts` `.scss` `.md` `.json`): se mueven los 4 juntos.
5. **Pines = SHA de 40 hex.** Nunca `@main`, `@latest` ni SHA corto.
6. **Nada en rojo.** Cada paso termina con su verificación en verde antes del siguiente. Si un paso falla y el protocolo no
   dice cómo arreglarlo: PARA, copia el error exacto en el informe y no inventes.

## Qué va a dónde (decidido: no lo cambies)
| Repo | Dominios | Depende de |
| --- | --- | --- |
| `iswc-diagrams` (ya existe) | `charts/`, `data-viz/` | iswc-base |
| `iswc-datos` | `data/` | iswc-base, iswc-diagrams |
| `iswc-medios` | `media/` (menos `icon*`), `files/`, `overlays/pdf-viewer*` | iswc-base |

**Un plugin publica tags que NO llevan su prefijo (RESUELTO, 2-dic-2026):** los plugins del ecosistema publican tags
`iswc-*` (el kit no renombra tags) con su propio prefijo (`iswd-`, `iswdt-`…). El build lo acepta si la app declara esos
tags en `plugin.registra` (`src/utils/build.ts`): `registra: ['iswc-chart', …]`. El manifiesto los publica en `registra` y
el REGISTRO del kit (`agents/scripts/quality/plugins.json`) lista **los mismos tags** en su entrada: si no, `loadPlugin` falla con
«no registró <tag>».

> **El verificador mira la carpeta real de una LIB:** `src/js/components/<prefijo>/<dominio>/` (el prefijo lo saca del
> `PREFIJO` de `kit-tags.ts` del plugin). Si el plugin no usa esa carpeta, el verificador dice que faltan los componentes.

## La LIB y el SCSS del kit (dos trampas que rompen el build)

1. **Los parciales SCSS del kit se vendorizan**: un componente del kit usa `@use 'kit'` y `@use 'mixins'` (los
   mixins de superficie: `papel`, `reset-boton`…). En la LIB esos parciales NO están: los baja `deno task
   vendor:scss` (del CDN, al SHA del pin) a `.cache/iswc-base/scss/`. Por eso el build de la LIB tiene que
   hacer `deno task vendor:scss` ANTES de `deno task build:scss` (si no, sass falla con «Undefined mixin»).
2. **El nombre `mixins` es el del kit**: los mixins DE LA APP (los del estándar `iswc-foundation`) se renombran a
   `app-mixins` en una LIB, para que el loadPath no los ponga delante de los del kit. `create-iswc-lib` ya lo
   hace al crear la LIB.

## Comandos de verificación que vas a usar
- `deno task check` → tipos sin errores.
- `deno task build` → debe decir `[construirApp] … N tags` con N = componentes movidos.
- `deno task test:all` → todo en verde.
- `git status` → solo cambios de este encargo.

## Al terminar
Marca TODAS las tareas del to-do como hechas (o explica por qué una no se hizo) y entrega el informe con el formato fijo
de la sección 4 del protocolo.

## Lo que el NÚCLEO hay que ajustar cuando un dominio sale (no se te olvida)
Sacar un dominio del kit **no es solo borrar la carpeta**: el núcleo tiene fichas, catálogos y guardianes que dan por
hecho que ese dominio está aquí. La lista exacta de lo que hay que tocar (manifest, app, `manifest.js` de la raíz, el
barril `src/components/index.ts`, el catálogo de previews, la SKILL, las specs y **los guardianes que hay que enseñar a
reconocer los plugins**) está en el protocolo 17, §3.1.

> **Los tests del componente movido se BORRAN del kit** (prueban componentes que ya no son del núcleo) y se **siembran
> mínimos en la LIB** (al QUÉ, no al CÓMO). El guardián de estilo de las gráficas (`chart-tokens`) también se va con ellas.

## Si el kit del pin todavía NO está publicado (o no hay red)
La LIB se construye contra un **espejo local** del kit (el árbol local en vez de jsDelivr). El runbook del perfil
`dsh-iswc` (`runbooks/migrar-dominio-a-plugin.md`) trae el script: `scripts/migrar-dominio-a-plugin/espejo-local.mjs`.
Reglas: el alias `@jeff-aporta/iswc-base/` **no se toca** (sigue siendo la URL del CDN), el `dist/` publicado **no puede
llevar ninguna ruta `file://`**, y el grafo de módulos (`deps.json` + `deps/<cat>.json`) hay que unirlo a mano.

<!-- eco:inicio -->
## Los md que cubre esta skill

Que documentos hay que leer cuando el encargo es de este dominio. La lista sale de
`agents/scripts/quality/ecosistema.json` (la misma fuente que el indice): no se escribe a mano.

- **En este repo**: [agents/skills/iswc-foundation/references/17-protocolo-plugins.md](../../agents/skills/iswc-foundation/references/17-protocolo-plugins.md) · [src/cdn/loader.md](../../src/cdn/loader.md) · [agents/specs/cdn.md](../../agents/specs/cdn.md) · [agents/runbooks/crear-lib-iswc.md](../../agents/runbooks/crear-lib-iswc.md) · [agents/runbooks/preparar-nucleo-para-plugins.md](../../agents/runbooks/preparar-nucleo-para-plugins.md)
- El protocolo canonico esta en la referencia 17 de iswc-foundation.
<!-- eco:fin -->
