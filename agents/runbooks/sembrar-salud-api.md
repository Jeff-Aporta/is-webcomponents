---
name: sembrar-salud-api
description: "Dar de alta los chequeos de salud (contexto consistencia) de una API en marcha: suite, SQLite de logs, corrida y estado."
disparadores:
  - "sembrar la salud de una api"
  - "dar de alta un chequeo de salud"
  - "suite de consistencia"
  - "runner de consistencia"
  - "migrar cooldowns al sqlite"
  - "sqlite de logs"
  - "salud de la api"
---

# Runbook: sembrar la salud de una API

Una suite por API, en `agents/salud/<api>.json`, que se corre cada cierto tiempo y guarda sus trazas en `agents/salud/logs.sqlite`, dentro
del repo de la app. Un rojo se reconfirma antes de reportarse.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/projs/<app>` | `/root/work/projs/<app>` |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la app. La segunda es el kit, de donde sale la plantilla.

## Pasos

1. Ejecuta: copia `suite.ejemplo.json` y `README.md` de `<kit>/agents/skills/iswc-foundation/templates/agents/salud/` a `agents/salud/`, la suite como `<api>.json`
   - Verifica: existen los dos.
   - Si falla: si la carpeta ya existe, añade; no borres lo que hay.
2. Ejecuta: rellena la suite: `app`, `api`, `admin` (quién atiende los fallos) y `checks[]`, con un `caso` único por chequeo
   - Verifica: cada chequeo tiene `tipo` (`comando`, `endpoint` o `funcion`), `criterio`, `intervaloMin` y `timeoutMs`.
   - Si falla: si el `caso` ya existía, edítalo: duplicarlo parte su historial.
3. Ejecuta: `grep -n '"salud"' deno.json`
   - Verifica: existe la tarea `salud`.
   - Si falla: añádela: `"salud": "deno run -A --no-check agents/scripts/salud.ts"`.
4. Ejecuta: solo si hay un JSON antiguo: `deno task salud migrar --json .tmp/test-cooldown.json --sqlite agents/salud/logs.sqlite --app <app>`
   - Verifica: «migracion: N cooldowns importados».
   - Si falla: si no existe ese JSON, sáltate este paso.
5. Ejecuta: `deno task salud correr --suite agents/salud/<api>.json --sqlite agents/salud/logs.sqlite`
   - Verifica: `rojos: 0`.
   - Si falla: si no valida, sobra o falta un campo. 404: corrige la ruta. Sin red: compruébalo con `curl` desde el mismo equipo.
6. Ejecuta: `deno task salud estado --sqlite agents/salud/logs.sqlite`
   - Verifica: `consistencia` muestra la corrida.
   - Si falla: si sale a cero, la ruta del SQLite no es la misma del paso 5.
7. Ejecuta: `git add -- agents/salud deno.json` y pasa el gate de la app
   - Verifica: solo entran esos archivos y el gate sale verde.
   - Si falla: si el SQLite está ignorado, quita esa línea de `.gitignore`.

## Avisar de los fallos

`--reportar <dirección de la API>` manda los rojos confirmados al sistema de errores, que avisa al `admin`. Llega a una persona: se
enciende solo con el visto bueno del autor.

## Informe

```
RUNBOOK: sembrar-salud-api
NODO: <PC|VPS>
PASOS: <n ok>/7
RESULTADO: <OK|FALLO>
DETALLE: <api> · <chequeos> · <verdes/rojos> · <admin>
```
