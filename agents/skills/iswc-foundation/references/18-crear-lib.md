---
name: crear-lib
description: Cómo crear una LIB (plugin) ISWC con create-iswc-lib, cómo mover dominios del núcleo a esa LIB con migrar-a-plugin y cómo calibrar con comparar-estructura. Tabla app vs lib. Escrito para agentes que ejecutan comandos y verifican.
---

# 18 — Crear una LIB (plugin) ISWC

> Para quién: un agente que EJECUTA, no diseña. Cada paso dice QUÉ hacer, CÓMO comprobarlo y QUÉ hacer si falla.
> Si un paso falla y aquí no dice cómo arreglarlo: PARA, escribe el error exacto y no inventes una solución.

## 1. Qué es una LIB y qué NO es

| | **App** (`create-iswc-app`) | **LIB** (`create-iswc-lib`) |
| --- | --- | --- |
| Qué es | una aplicación con sus vistas y su shell | un repo de COMPONENTES que se consume como plugin del kit |
| Dónde vive lo propio | `view/<vista>/components/`, `src/js/components/<prefijo>/` | `src/js/components/<prefijo>/<dominio>/` |
| Su demo | `view/demo/` (galería propia) | la RAÍZ (`index.html`), con el shell COMPARTIDO del kit (`<iswc-doc-demo>` + `montarGaleria`) |
| Su manifiesto | — | `dist/cdn/plugin.json` (contrato `iswc-plugin/v1`) + su registrador `dist/cdn/<prefijo>Loader.min.mjs` |
| Vistas | sí (`VIEW_TAGS`) | no (una LIB publica componentes, no vistas) |
| `view/hola/` (vista de ejemplo) | sí | no |
| Pruebas e2e | sí (`agents/tests/e2e/`) | no (una lib sin e2e: `test:e2e` sale verde con 0) |
| `src/palettes/` | sí | sí (las paletas se publican con el plugin) |
| Typecheck (`deno task check`) | `deno check src/js/ view/` | `deno check` del código PROPIO de la lib (los componentes que vienen del núcleo conservan la línea base de typecheck del núcleo) |
| Se consume con | su propia URL | `iswcLoader.loadPlugin({ app, repo, sha, prefijo })` o importando su registrador |

Todo lo demás es IGUAL: mismo `deno.json`, mismos scripts (`build`, `gate`, `vendor`), mismas specs WHAT, mismo pin de 40 hex, mismo gate (`deno task test:all` en verde = hecho).

## 2. Crear la LIB

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-lib.mjs <carpeta> --prefijo=<prefijo> --titulo="<Título>" --repo-lib=<dueño/repo>
```

- `--prefijo`: el prefijo de los tags de la LIB (`iswg` → `iswg-*`). **OJO**: el prefijo del plugin
  tiene que ser el de sus tags (el conversor del kit solo publica tags que empiezan por el prefijo).
- `--repo-lib`: el repo de la LIB NUEVA. **No confundir con `--repo`** (el repo DEL KIT, del que se copian
  las herramientas): un piloto falló por eso.
- `--sha`: el pin del kit (por defecto, el publicado en el momento). `--host`: dónde se publica.

Verificación:

```bash
cd <carpeta> && deno install && deno task build && deno task test:all
```

Si el gate sale en rojo: copia el resumen del gate tal cual. NO toques el código a mano: el fallo suele ser
un icono sin bajar (`deno task icons` necesita red), una plantilla que no se copió o un import sin resolver.

## 3. Mover dominios del núcleo a la LIB

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs --base <iswc-base> --plugin <carpeta> --dominios <a,b> [--excluir media/icon,media/icons] [--sha-plugin <sha40>] [--repo-plugin <dueño/repo>] [--simular]
```

Qué hace (todo determinista e idempotente):

1. **Copia** cada dominio completo del núcleo (`src/components/<dominio>/`: los 4 archivos de cada componente,
   `schemas.ts`, `utils/` y `README.md`) a `<lib>/src/js/components/<prefijo>/<dominio>/`.
2. **Borra** el dominio del núcleo (`git rm -r`).
3. **Reescribe los imports**: dentro de la lib, `@jeff-aporta/iswc-base/components/<dominio movido>/…` →
   relativo; en el núcleo, el import dinámico de un componente movido → la espera al tag
   (`customElements.whenDefined('<tag>')`) y el tag entra en `static deps` (lo carga el loader).
   Los `@use` de SCSS que salen del dominio (`../../core/diagram-kit`) pasan a parciales vendorizados del kit.
4. **Llena** `APP_TAGS` y `RUTAS` de `src/js/kit-tags.ts` de la lib con los tags movidos.
5. **Genera** `view/demo/manifest.json` de la lib (una entrada por componente con módulo propio).
6. **Con `--sha-plugin`**: registra el plugin en `agents/scripts/quality/plugins.json` del núcleo (pineado a ese SHA) y marca
   sus componentes como «Plugin» (con el enlace al repo) en `src/manifest.ts` del núcleo.
7. **Imprime** el informe JSON de lo que hizo (copiarlo al informe del encargo).

Verificación (en este orden):

```bash
# 1. El núcleo sigue compilando (el typecheck del kit, con su línea base)
cd <iswc-base> && deno task typecheck

# 2. La LIB sigue en verde
cd <lib> && deno task build && deno task test:all
```

### Lo que el informe JSON dice y hay que leer

| Clave | Qué significa | Qué hacer |
| --- | --- | --- |
| `subcomponentes` | tags SIN módulo propio (variantes de una fábrica, p. ej. `iswc-bar-chart` dentro de `chart.ts`) | no entran en `APP_TAGS` ni en la galería: el kit los genera con su propio conversor. Si la LIB los necesita, hay que hacer el equivalente allí |
| `avisos` | p. ej. un import ESTÁTICO de un componente movido (el núcleo no puede importar un plugin) | revísalo a mano: el import queda pendiente |
| `errores` | un paso falló | el script sale con código 1: léelo y repite tras arreglar |

## 4. Calibrar la estructura

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/comparar-estructura.mjs --referencia <dir> --candidato <dir>
```

Compara carpetas, archivos y tareas de `deno.json`, ignorando el dominio y lo generado. Código 0 = la
arquitectura coincide; 1 = falta o sobra algo (la salida lo lista). La referencia de referencia es
`iswc-diagrams` (la lib ya migrada a mano y en verde).

## 5. Reglas que no se rompen

1. **Nada se reescribe a mano**: los componentes se MUEVEN tal cual. Si un paso falla, se corrige el comando,
   no el fichero.
2. **Los tags no cambian de nombre**: `iswc-bar-chart` sigue siendo `iswc-bar-chart`. Por eso el prefijo del
   plugin tiene que ser el del kit (`iswc-`): el enrutador `loadPlugin` rechaza el prefijo `iswc-`, así que
   un plugin con tags `iswc-*` se consume importando su registrador (`dist/cdn/<prefijo>Loader.min.mjs`).
3. **El núcleo NUNCA importa un plugin**: lo que el núcleo necesita de un componente movido va en `static deps`
   (lo carga el loader de quien trae el plugin).
4. **Un componente = 4 archivos hermanos** (`.ts` `.scss` `.md` `.json`). Se mueven los 4 juntos, siempre.
5. **Todo pin es un SHA de 40 hex**. Nunca `@main`, `@latest` ni SHA corto.
6. **Nada en rojo**: cada paso termina con su verificación en verde antes de pasar al siguiente.
