---
name: crear-lib-iswc
description: Runbook para crear una LIB (plugin) ISWC con create-iswc-lib, moverle dominios del núcleo con migrar-a-plugin y calibrar con comparar-estructura. A prueba de Nemotron: pasos numerados, un comando por acción, verificación y qué hacer si falla.
disparadores:
  - crear una lib ISWC
  - nueva libreria ISWC
  - nueva lib ISWC
  - crear un plugin ISWC
  - nuevo plugin ISWC
  - sacar componentes de iswc-base
  - separar componentes del nucleo
  - migrar un dominio a un plugin
  - migrar-a-plugin
  - create-iswc-lib
  - comparar-estructura
---

# Runbook — crear una LIB (plugin) ISWC

> Cuándo usar esto: cuando el encargo dice «crear una lib ISWC», «nueva librería ISWC», «sacar componentes de
> iswc-base a su propio repo», «migrar un dominio a un plugin» o «separar componentes del núcleo».
> Para una APP con vistas, es otro runbook (`crear-app-iswc`).
>
> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

## 0. Rutas por equipo

Detecta el equipo: si existe la carpeta de trabajo del PC (Windows) estás en el **PC**; si existe `/root/work`
estás en el **VPS**. Usa SOLO las rutas de tu columna.

> La columna del PC lleva `<raiz-local>`: el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo
> versionado, así que aquí va el marcador, no la ruta real.

| Qué | PC | VPS |
| --- | --- | --- |
| iswc-base (núcleo) | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Carpeta de la LIB nueva (hermana del núcleo) | `<raiz-local>\transversales\<repo-lib>` | `/root/work/transversales/<repo-lib>` |
| Este runbook | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\runbooks\crear-lib-iswc.md` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/runbooks/crear-lib-iswc.md` |

**El trabajo pesado (crear la lib, migrar, correr el gate) se hace en el VPS.** En el PC, el sandbox de Windows
no deja ejecutar `deno` ni `git push` de forma fiable: si te lo pide, responde
`[[ENCARGO DETENIDO: este runbook corre en el VPS]]`.

**Antes de nada**: NO trabajes en el checkout de `iswc-base` que tenga cambios ajenos sin commitear. Crea un
worktree limpio:

```bash
cd <iswc-base> && git worktree add -b <rama> ../<carpeta-worktree> origin/main
```

> El worktree va **fuera** del checkout del núcleo (una carpeta hermana): si vive dentro del repo, el barrido
> del guardián de nomenclatura lo lee y marca las rutas de la rama como si fueran del núcleo.

La LIB nueva es una CARPETA HERMANA de `iswc-base` (en `transversales/`), nunca dentro.

## 1. Crear la LIB

Un comando. Los flags que importan: `--prefijo` (el de sus tags) y `--repo-lib` (el repo de la LIB NUEVA;
**no** es `--repo`, que es el repo DEL KIT).

```bash
deno run -A https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/skills/iswc-foundation/tools/create-iswc-lib.mjs <carpeta-lib> --prefijo=<prefijo> --titulo="<Título>" --repo-lib=<dueño/repo>
```

**Verificación**: la carpeta tiene `deno.json`, `src/js/kit-tags.ts`, `view/demo/manifest.json` (vacío `[]`),
`index.html`, `agents/scripts/` y `agents/` (specs, runbooks, scripts, skills: el estándar `agents/`; el módulo compartido `deno-utils` NO se copia: se consume por CDN con pin). El pin de la LIB es el SHA de la URL (siempre un SHA de 40 hex, nunca `main`). Una LIB recién creada pasa el gate salvo `W-DEMO-02` (el catálogo de la demo está vacío hasta que tenga su primer componente o `migrar-a-plugin` la llene). Si el comando falla: lee su salida exacta y PARA con ella
(`[[ENCARGO DETENIDO: <salida exacta>]]`). No armes el esqueleto a mano.

## 2. Gate de la LIB

```bash
cd <carpeta-lib> && deno install && deno task build && deno task test:all
```

**Verificación**: el resumen del gate dice `peor exit = 0` (build · check · pin · test:health · test:e2e).
Si falla:
- `test:health` rojo por íconos → `deno task icons` (necesita red) y repite.
- `build` rojo → copia el error de esbuild entero; suele ser un import sin resolver o un parcial SCSS.
- `test:e2e` rojo por Stagehand → necesita red (API de LLM): no es un fallo del script; dilo en el informe.

## 3. (Opcional) Mover dominios del núcleo a la LIB

Solo si el encargo pide separar componentes. Un comando, con `--simular` primero para ver qué haría:

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs --base <iswc-base> --plugin <carpeta-lib> --dominios <a,b> [--excluir media/icon,media/icons] [--sha-plugin <sha40>] [--repo-plugin <dueño/repo>] --simular
```

**Verificación**: el informe JSON (copiarlo al informe del encargo) tiene `ok: true`, `errores: []` y avisa de
lo que hay que mirar a mano: `subcomponentes` (tags sin módulo propio) y `avisos` (imports estáticos).

Luego, sin `--simular`, y después:

```bash
cd <iswc-base> && deno task typecheck     # el núcleo sigue compilando
cd <carpeta-lib> && deno task test:all    # la LIB sigue en verde
```

**Verificación**: el typecheck del núcleo dice `typecheck: PASS` (misma línea base) y el gate de la LIB dice
`peor exit = 0`.

Si el núcleo NO compila tras la migración: mira el informe. Un import estático a un componente movido NO se
puede convertir solo (el núcleo no puede importar un plugin): se avisa y se revisa a mano.

## 4. Calibrar la estructura

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/comparar-estructura.mjs --referencia <dir-de-referencia> --candidato <carpeta-lib>
```

**Verificación**: sale `VERDE: la arquitectura coincide` (código 0). Si no: la salida lista lo que falta o
sobra (carpetas, archivos y tareas de `deno.json`).

## 5. Si el gate falla por el entorno (no por el código)

| Síntoma | Causa | Qué hacer |
| --- | --- | --- |
| `attempt to write a readonly database` o `Permission denied (os error 13)` en pruebas | el sandbox no deja escribir en `~/.cache/deno/location_data/<hash>/` (la BD de Deno KV) | correr el gate con un `DENO_DIR` escribible: `DENO_DIR=<repo>/.tmp/deno-dir deno task test:all` (con symlinks a la cache real y `location_data` real) |
| `Chromium distribution 'msedge' is not found` | esta maquina no tiene Edge (las pruebas de navegador se marcan SALTADAS, no rojas) | es del entorno: se informa y se sigue (no se puede instalar Edge sin red) |
| `Could not resolve .tmp-scss/src/<hoja>.css` al compilar | el staging de SCSS se borra y se recompila en cada build: si otro build corre a la vez (o si un `.scss` falla y el build sigue con `;`), el conversor de esbuild lee un staging a medias | no correr dos builds a la vez en el MISMO repo; con el kit actualizado (`build:scss` publica el staging con `rename` y `build` encadena con `&&`) esto ya no ocurre |
| `falta <ruta>/src/...` en pruebas de componentes | los tests asumen la ruta canonica del repo (`/root/work/transversales/iswc-full/base/is-webcomponents`): en un worktree fuera de ahi fallan | correr el gate en el checkout principal, o en un worktree DENTRO de `transversales/` |

## 6. Limpieza

Borra lo que creaste para la prueba (carpetas temporales, copias de trabajo). NO borres la LIB ni el worktree
con trabajo sin commitear. En el núcleo, `git status` debe quedar limpio (o con lo que el encargo pida).

## 7. Informe (formato fijo)

- LIB creada: ruta, prefijo, repo, pin del kit.
- Gate de la LIB: `peor exit = N` (y el fallo exacto si no es 0).
- Migración (si la hubo): dominios, nº de componentes movidos, tags, subcomponentes, avisos, errores.
- Typecheck del núcleo tras la migración: `PASS`/`FAIL` (y el nº de errores nuevos).
- Comparación de estructura: `VERDE`/`ROJO` (y la lista).
- Lo que no se pudo hacer y el motivo exacto.

[[ENCARGO TERMINADO]]
