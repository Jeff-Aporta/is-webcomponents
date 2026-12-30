# agents/salud — salud de la API (contexto `consistencia`)

Esta carpeta es el **semillero** de los chequeos de salud de una API. Cada API que ya está en
funcionamiento se describe aquí con una **suite**: qué se mira, cada cuánto y quién atiende sus fallos.

El kit tiene UN SOLO sistema de pruebas con DOS contextos:

| Contexto | Qué es | Quién lo corre |
| --- | --- | --- |
| `e2e` | el recorrido de la app (lo de hoy) | el gate: `deno task test:all` |
| `consistencia` | chequeos periódicos de salud de una API viva | el runner: `deno task salud correr` |

Los dos comparten la misma infraestructura: cooldown, corrida, resultado, traza y retención.

## Qué hay aquí

| Fichero | Qué es |
| --- | --- |
| `suite.ejemplo.json` | el molde de una suite (copiar y renombrar) |
| `logs.sqlite` | el SQLite de logs de la app (lo crea el runner; se versiona en el repo) |

## Cómo se da de alta un chequeo

1. Copia el molde: `cp agents/salud/suite.ejemplo.json agents/salud/mi-api.json`.
2. Cambia la cabecera de la suite:
   - `app`: el nombre de la app (quien tiene los logs).
   - `api`: el nombre de la API (la que se vigila).
   - `admin`: **quién atiende los fallos** (persona o equipo; se mete en el reporte al sistema de errores).
   - `intervaloMin`: cada cuánto se repasa la suite (30 por defecto).
3. Añade un caso por cada chequeo en `checks`:
   - `caso`: el identificador del chequeo (estable: es la clave del cooldown y del historial).
   - `descripcion`: qué se mira, en una frase.
   - `tipo`: `comando`, `endpoint` o `funcion`.
     - `comando`: la orden que se ejecuta (`deno task check`).
     - `endpoint`: la URL que se llama (`https://api.example.com/health`).
     - `funcion`: se comprueba en proceso (la CLI no lo ejecuta: lo hace el runner de la app).
   - `criterio`: **cómo se sabe que está bien** (texto libre; es lo que se manda en el reporte).
   - `intervaloMin`: cada cuánto se repite ESTE caso (si no, el de la suite).
   - `timeoutMs`: el tiempo máximo del caso (60000 por defecto).
   - `reconfirmacion` (opcional): `cadaMin` (cada cuánto se vuelve a mirar un fallo) y `holguraMin`
     (cuánto margen se da antes de darlo por confirmado).
4. Valida la suite antes de publicarla (ver más abajo).

## Comandos de la CLI

La CLI vive en el kit (`agents/scripts/salud.ts`) y se llama con la tarea `salud`:

```bash
deno task salud migrar --json <cooldown.json> --sqlite agents/salud/logs.sqlite --app <app>
deno task salud correr --suite agents/salud/mi-api.json --sqlite agents/salud/logs.sqlite --reportar <baseUrl>
deno task salud estado --sqlite agents/salud/logs.sqlite
deno task salud purgar --dias 30 --sqlite agents/salud/logs.sqlite
```

- **migrar**: mete en el SQLite los cooldowns del JSON legacy (conserva los vigentes).
- **correr**: una vuelta de consistencia: casos base, reconfirmación de los rojos y reporte de las
  fallas confirmadas al sistema de errores de DER (`--reportar <baseUrl>`).
- **estado**: el último estado por contexto (corridas, casos, cooldowns).
- **purgar**: borra los registros con más de N días (retención: 30).

## El SQLite de logs

El SQLite de logs vive **en el repo de la app**, versionado, para que las trazas sobrevivan a un
reinicio y se puedan leer sin arrancar nada. Nombre recomendado: `agents/salud/logs.sqlite`.

- Las tablas: `salud_corridas`, `salud_chequeos`, `salud_cooldowns`, `salud_reconfirmaciones`.
- La columna `contexto` vale `e2e` o `consistencia`: los dos contextos comparten las mismas tablas.
- Lo escribe el plugin `iswc-salud` del kit con DER, por CDN: la app no lleva SQL propio.
- El cooldown y los tiempos de las pruebas no van aquí: son una memoria por equipo (`~/.cooldown/<app>.sqlite`, la pone
  `agents/scripts/memoria.ts`) y se comparan con `deno task salud tiempos --app <app>`.
- Retención: 30 días (la purga es manual: `deno task salud purgar`).

## Validar la suite (ligero)

El runner valida la suite al cargarla (esquema Zod `ZSuiteConsistencia`): si un campo está mal, el
comando `correr` se niega a arrancar en vez de hacer cuentas a medias.

En el repo del kit, la comprobación se puede hacer a mano antes de publicar nada:

```bash
deno eval "import { ZSuiteConsistencia } from './agents/plugins/iswc-salud/schemas.ts'; const s = await Deno.readTextFile('agents/salud/mi-api.json'); ZSuiteConsistencia.parse(JSON.parse(s)); console.log('suite valida')"
```

Si el esquema cambia, esta comprobación es la que avisa antes de que el runner se queje en caliente.
