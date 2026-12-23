---
name: sembrar-salud-api
description: Runbook para dar de alta los chequeos de salud (contexto consistencia) de una API que ya esta en funcionamiento: sembrar la carpeta agents/salud/ con su suite, migrar los cooldowns del JSON legacy al SQLite de logs, correr el runner de consistencia y comprobar el estado. Pasos numerados, un comando por accion, verificacion y que hacer si falla.
disparadores:
  - sembrar la salud de una api
  - dar de alta un chequeo de salud
  - suite de consistencia
  - contexto consistencia
  - runner de consistencia
  - migrar cooldowns al sqlite
  - sqlite de logs
  - agentes/salud
  - salud de la api
  - reporte de una falla de salud
---

# Runbook — sembrar la salud de una API

> Cuándo usar esto: cuando hay que **vigilar una API que ya está en funcionamiento** (chequeos periódicos
> de salud), cuando hay que **dar de alta un chequeo nuevo** en una API ya sembrada, cuando hay que
> **migrar los cooldowns** del JSON legacy al SQLite de logs, o cuando hay que **mirar el estado** de los
> dos contextos del sistema de pruebas (`e2e` y `consistencia`).

Encargo: dejar la API con su suite de salud sembrada, su SQLite de logs versionado y el runner de
consistencia funcionando (verde, o rojo **con la falla confirmada y reportada**).

## El sistema de pruebas tiene DOS contextos

| Contexto | Qué es | Quién lo corre | Dónde se ve |
| --- | --- | --- | --- |
| `e2e` | el recorrido de la app (lo de hoy) | el gate: `deno task test:all` | `agents/tests/` |
| `consistencia` | chequeos periódicos de salud de una API viva | el runner: `deno task salud correr` | `agents/salud/` |

Los dos contextos comparten la MISMA infraestructura: cooldown, corrida, resultado, traza y retención.
El SQLite de logs (una tabla por tipo de registro, columna `contexto` = `e2e` | `consistencia`, retención
de 30 días) vive **en el repo de la app**: así las trazas sobreviven a un reinicio y se leen sin
arrancar nada.

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> máquina y el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo versionado. El agente detecta
> en qué equipo está y usa su columna.

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Repo de la app | `<raiz-local>\<carpeta-de-la-app>` | `/root/work/<carpeta-de-la-app>` |
| Carpeta de salud de la app | `<repo-app>\agents\salud\` | `<repo-app>/agents/salud/` |
| SQLite de logs | `<repo-app>\agents\salud\logs.sqlite` | `<repo-app>/agents/salud/logs.sqlite` |
| Suite de la API | `<repo-app>\agents\salud\<api>.json` | `<repo-app>/agents/salud/<api>.json` |
| CLI del kit | `<repo-kit>\agents\scripts\salud.ts` | `<repo-kit>/agents/scripts/quality/salud.ts` |
| Plugin del kit | `<repo-kit>\agents\plugins\iswc-salud\` | `<repo-kit>/agents/plugins/iswc-salud/` |
| Plantilla del semillero | `<repo-kit>\agents\skills\iswc-foundation\templates\agents\salud\` | el mismo |

## Reglas que no se rompen

- **Una suite por API**, en `agents/salud/<api>.json`. Los nombres de campo son los del esquema
  (`app`, `api`, `admin`, `intervaloMin`, `checks[]` con `caso`, `descripcion`, `tipo`, `criterio`,
  `intervaloMin`, `timeoutMs`, `reconfirmacion`): **no se inventan ni se renombran**.
- **`admin` es obligatorio**: es quién atiende los fallos. Sin él, el reporte al sistema de errores no
  dice a quién avisar.
- **Un fallo no es una caída**: un rojo entra en **reconfirmación** (`reconfirmacion.cadaMin` y
  `holguraMin`) y solo se reporta cuando **persiste**. No se reportan rojos sueltos.
- **El SQLite de logs va versionado en el repo de la app** (recomendado: `agents/salud/logs.sqlite`).
  No se sube a otro sitio ni se deja en `.tmp/`: si no está en el repo, las trazas se pierden.
- **La CLI se lanza con la tarea `salud`**: `deno task salud <comando>`. En el kit la declara su
  `deno.json`; en una app hay que declararla igual (`"salud": "deno run -A --no-check agents/scripts/quality/salud.ts"`)
  para que el comando sea el mismo en todas partes.
- **No se edita `dist/`**, ni el plugin del kit (`agents/plugins/iswc-salud/`): se copia la plantilla y
  se cambia lo de la app.
- **Retención de 30 días**: la purga es manual (`deno task salud purgar`), nunca se borra el SQLite a
  mano.
- No se hace push sin que lo pida el owner.

## To-do fijo (los pasos)

### Paso 1 — Estado del repo de la app

```bash
cd <repo-de-la-app> && git status --short | head -20 && git log --oneline -3
```

**Verificación**: la salida nombra la app y dice si el repo está limpio (o qué cambios ajenos hay: no se
tocan).
**Si falla**: si el repo de la app no existe todavía, se siembra desde la plantilla del kit
(`agents/skills/iswc-foundation/templates/`) y se vuelve a este paso.

### Paso 2 — Sembrar la carpeta `agents/salud/`

```bash
cd <repo-de-la-app> && mkdir -p agents/salud && cp "<repo-kit>/agents/skills/iswc-foundation/templates/agents/salud/suite.ejemplo.json" agents/salud/<api>.json && cp "<repo-kit>/agents/skills/iswc-foundation/templates/agents/salud/README.md" agents/salud/README.md
```

**Verificación**: existen `agents/salud/<api>.json` (el molde) y `agents/salud/README.md` (el cómo).
**Si falla**: si la carpeta `agents/salud/` ya existe, se **añaden** ficheros encima: nunca se borra la
carpeta (ahí vive el SQLite y las suites ya escritas).

### Paso 3 — Rellenar la suite de la API

```bash
cd <repo-de-la-app> && deno eval "import { ZSuiteConsistencia } from './agents/plugins/iswc-salud/schemas.ts'; const s = await Deno.readTextFile('agents/salud/<api>.json'); ZSuiteConsistencia.parse(JSON.parse(s)); console.log('suite valida')"
```

**Verificación**: `suite valida`.
**Si falla**: en el repo del kit el esquema es `agents/plugins/iswc-salud/schemas.ts`; en una app, la
comprobación es la del **runner**: `deno task salud correr --suite agents/salud/<api>.json` valida la
suite antes de arrancar y se niega a correr si no encaja. Los fallos típicos son un campo de más
(el esquema es estricto: no admite campos desconocidos), un `intervaloMin` que no es entero positivo o
un `checks` vacío.

### Paso 4 — Dar de alta un chequeo nuevo (uno por acción)

```bash
cd <repo-de-la-app> && deno eval "const s = JSON.parse(await Deno.readTextFile('agents/salud/<api>.json')); s.checks.push({ caso: '<caso>', descripcion: '<que se mira>', tipo: 'endpoint', endpoint: 'https://<api>/<ruta>', criterio: '<como se sabe que esta bien>', intervaloMin: 30, timeoutMs: 60000, reconfirmacion: { cadaMin: 1, holguraMin: 2 } }); await Deno.writeTextFile('agents/salud/<api>.json', JSON.stringify(s, null, 2) + '\n')"
```

**Verificación**: el `caso` es **nuevo** (no estaba) y los tipos son válidos: `comando` (con `comando`),
`endpoint` (con `endpoint`) o `funcion` (con `funcion`).
**Si falla**: si el `caso` ya existía, se **edita** el existente en vez de duplicarlo: el `caso` es la
clave del cooldown y del historial, y duplicarlo parte el historial en dos.

### Paso 5 — Declarar la tarea `salud` en la app (si no está)

```bash
cd <repo-de-la-app> && grep -n '"salud"' deno.json
```

**Verificación**: la tarea existe: `"salud": "deno run -A --no-check agents/scripts/quality/salud.ts"`.
**Si falla**: si no está, se **añade** al bloque `tasks` de `deno.json` de la app (el `deno.json` del kit
no se toca). Si el comando `deno task salud` no aparece en la lista, la clave no está dentro de
`tasks` o el JSON quedó mal formado.

### Paso 6 — Migrar los cooldowns del JSON legacy al SQLite

```bash
cd <repo-de-la-app> && deno task salud migrar --json .tmp/test-cooldown.json --sqlite agents/salud/logs.sqlite --app <app>
```

**Verificación**: la salida dice `migracion: N cooldowns importados, M omitidos` y el SQLite queda
creado en `agents/salud/logs.sqlite`.
**Si falla**: si `--json` no apunta a un fichero existente, se deja el que usa el gate
(`.tmp/test-cooldown.json`). Los cooldowns **vigentes** se conservan: el cooldown es el control de
calidad, no se tira (nunca `--sin-cooldown`).

### Paso 7 — Correr el runner de consistencia

```bash
cd <repo-de-la-app> && deno task salud correr --suite agents/salud/<api>.json --sqlite agents/salud/logs.sqlite --reportar <baseUrl-de-la-api>
```

**Verificación**: la salida es el resumen (`corridos`, `omitidos`, `verdes`, `rojos`, `reportados`).
`reportados: 0` y `rojos: 0` es verde. Un rojo **confirmado** sale con `reportados: 1` y el código de
salida 1: eso es el sistema funcionando (el fallo se ha reconfirmado y se ha reportado).
**Si falla**: si `reportados > 0`, no se calla: se avisa a `admin` (el que atiende los fallos de esa
API) con la evidencia que trae el reporte. Si la falla es del **entorno** (red, DNS, la API apagada),
se distingue de una falla real antes de tocar nada.

### Paso 8 — Comprobar el estado

```bash
cd <repo-de-la-app> && deno task salud estado --sqlite agents/salud/logs.sqlite
```

**Verificación**: salen los dos contextos (`e2e` y `consistencia`) con sus recuentos (corridas, casos,
cooldowns). El contexto `consistencia` crece tras el paso 7.
**Si falla**: si los recuentos son cero tras una corrida, el `--sqlite` no es el mismo fichero en los
dos pasos (o está en una carpeta que no es la del repo): la ruta es la misma en todos los comandos.

### Paso 9 — Versionar el SQLite de logs

```bash
cd <repo-de-la-app> && git -c core.safecrlf=false add agents/salud && git status --short agents/salud
```

**Verificación**: `agents/salud/logs.sqlite` aparece en el índice (junto a la suite y el README), y
**nada más** del repo aparece en el `add`.
**Si falla**: si el SQLite sale ignorado por `.gitignore`, se quita esa regla para
`agents/salud/logs.sqlite` (es parte del repo a propósito: guarda la traza).

### Paso 10 — Limpieza

```bash
cd <repo-de-la-app> && git status --short --ignored | grep "^!!"
```

**Verificación**: solo queda material ignorado por el repo (`.tmp/`, `node_modules/`). No se borra el
SQLite ni la suite.

## Otros rojos que NO son del código (no se persiguen)

| Síntoma | Qué es | Qué hacer |
| --- | --- | --- |
| el endpoint responde 404 | la ruta del chequeo no existe en esa API | se corrige la ruta del caso (no es una caída de la API) |
| `http=0` o error de DNS | la red del nodo no llega | se comprueba con `curl` desde el mismo nodo: si tampoco sale, es del entorno |
| el comando sale con código distinto de 0 | el comando de la suite falla (dependencias, typecheck) | se mira el comando: el `criterio` dice qué se espera (`el comando sale con codigo 0`) |
| el runner no hace nada (`corridos: 0`) | el cooldown está vivo | se espera a que expire o se fuerza la entrada en el SQLite (nunca se desactiva el cooldown entero) |
| el tipo `funcion` no se ejecuta | la CLI no corre funciones en proceso | el runner de la app lo ejecuta; no es un fallo del runner |

## Informe (formato fijo)

```
SALUD DE LA API: <api>
- repo de la app: <ruta>
- suite: agents/salud/<api>.json (<n> casos)
- sqlite de logs: agents/salud/logs.sqlite (versionado: <si|no>)
- migracion: <n> cooldowns importados, <n> omitidos
- corrida de consistencia: <n> corridos, <n> verdes, <n> rojos, <n> reportados
- estado: e2e <corridas|chequeos|cooldowns> · consistencia <corridas|chequeos|cooldowns>
- admin de los fallos: <admin>
- ficheros tocados: <lista>
- pendientes: <lista>
[[ENCARGO TERMINADO]]
```
