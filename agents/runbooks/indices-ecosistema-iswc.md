---
name: indices-ecosistema-iswc
description: Runbook para poner al dia los indices de un repo ISWC (INDICE.md, el bloque «Los md que cubre» de cada SKILL.md y el indice de agents/skills/README.md): componentes con su md y su skill, libs y apps con sus md y demos, todo desde una sola fuente (agents/scripts/quality/ecosistema.json). A prueba de Nemotron: pasos numerados, un comando por accion, verificacion y que hacer si falla.
disparadores:
  - actualizar el indice del kit
  - indexes del iswc-base
  - indice de componentes del kit
  - mapa del ecosistema ISWC
  - que skill cubre cada componente
  - referenciar los md desde las skills
  - indices de las apps y las libs
  - componentes con su md y su skill
---

# Runbook — indices del ecosistema ISWC

> Cuándo usar esto: cuando el encargo dice «actualiza `INDICE.md`», «indices del kit», «que skill cubre
> cada componente», «referencia los md desde las skills», «anade la lib o la app al mapa» o cualquier
> encargo que querua que ningun agente pierda contexto en un repo ISWC.
>
> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5: «si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil
> lo enlaza»). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

## 0. Rutas por equipo

Detecta el equipo: si existe la carpeta de trabajo del PC (Windows) estás en el **PC**; si existe
`/root/work` estás en el **VPS**. Usa SOLO las rutas de tu columna.

| Qué | PC | VPS |
| --- | --- | --- |
| Kit (`iswc-base`) | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Raiz del estudio (padre de `transversales/`) | `<raiz-local>` | `/root/work` |
| LIB `iswc-diagrams` | `<raiz-local>\transversales\iswc-full\base\iswc-diagrams` | `/root/work/transversales/iswc-full/base/iswc-diagrams` |
| APP `crm` | `<raiz-local>\projs\crm` | `/root/work/projs/crm` |
| APP `muestralo` | `<raiz-local>\transversales\muestralo-full\base\muestralo-cli` | `/root/work/transversales/muestralo-full/base/muestralo-cli` |
| Fuente del mapa | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\scripts\ecosistema.json` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/scripts/quality/ecosistema.json` |
| Este runbook | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\runbooks\indices-ecosistema-iswc.md` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/runbooks/indices-ecosistema-iswc.md` |

> La columna del PC lleva `<raiz-local>`: el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo
> versionado, así que aquí va el marcador, no la ruta real. El verificador de la app (paso 5) deduce la
> raiz del estudio del propio kit; si el kit vive en otro sitio, se le dice con la variable de entorno
> `RAIZ_ESTUDIO` (la raiz del estudio, no la del kit).

## 1. Que hay que saber antes de empezar

- **Una sola fuente**: `agents/scripts/quality/ecosistema.json` (el mapa). De ahi salen `INDICE.md` y el bloque de cada
  `SKILL.md`. **No** se escribe el indice a mano: `INDICE.md` lo regenera el build.
- **Los md del kit bajo `specs/` y el `INDICE.md` de la raiz están en `.gitignore`**: un `.md` nuevo hay
  que enlazarlo con `git add -f` (si no, `git ls-files` no lo ve y el indice no lo recoge).
- **Nada de rutas de maquina en lo versionado** (guardián `W-HERM-01`): ni en el codigo ni en los md. En
  los scripts, rutas **relativas** a una raiz deducida del repo (`dirname(dirname(RAIZ))`) o variables de
  entorno; en los md, el marcador `<raiz-local>`.
- **La marca en prosa va en MAYUSCULAS** (guardián `identidad` I5): `ISWC` cuando hablas de la marca;
  la forma en minúscula solo dentro de identificadores (`iswc-button`, `iswc-base`, `iswc-diagrams`).
  Ojo a los `disparadores:` del frontmatter de un runbook: son prosa.
- **El indice se genera con `git ls-files`**: un md sin enlazar desaparece del indice. Enlaza antes de
  regenerar.
- **Un repo hermano puede no estar en esta maquina**: el verificador lo avisa y sigue (no es un rojo).

## 2. Reglas que no se rompen

- El mapa se edita **solo** en `agents/scripts/quality/ecosistema.json`.
- Los enlaces del kit van en **relative**; los de otro repo, en URL absoluta (raw si es publico, blob si
  es privado).
- Nada de `git add -A`: adds por rutas.
- Nada de commit si el encargo no lo pide.
- No se edita `dist/`: se genera.

## 3. To-do fijo

### Paso 1 — Mirar que hay

```bash
cd <kit> && git status --porcelain && git ls-files 'src/components/*.md' | wc -l
```

**Verificación**: sabes que ficheros tocas y quantas componentes hay.

**Si falla**: si el arbol tiene cambios de otro, PARA (`[[ENCARGO DETENIDO: arbol con cambios ajenos]]`).

### Paso 2 — Editar la fuente del mapa

Edita `agents/scripts/quality/ecosistema.json`:

- `skills.<skill>.md`: los md del repo que cubre esa skill (rutas relativas a la raiz).
- `skills.<skill>.mdExternos`: los md de otro repo (`{ "proyecto": "<id>", "rutas": [...] }`).
- `skillsPorCategoria` / `skillsPorComponente`: que skill cubre cada componente del kit (por defecto, la
  principal: `agents/skills/iswc-base/SKILL.md`).
- `libs[]` / `apps[]`: cada proyecto con `repo`, `rama`, `prefijo`, `skill`, `componentes`, `md`, `demos`.

**Verificación**: el JSON se lee (sin comas raras) y cada ruta existe.

### Paso 3 — Enlazar los ficheros nuevos

```bash
cd <kit> && git -c core.safecrlf=false add <rutas> && git -c core.safecrlf=false add -f <md bajo specs/>
```

**Verificación**: `git ls-files '*.md' | grep <tu-md>` lo lista.

**Si falla**: si el md sigue sin salir, esta en `.gitignore`: usa `add -f`.

### Paso 4 — Regenerar el indice y las skills

```bash
cd <kit> && deno task indice && deno task skills:ecosistema
```

**Verificación**: `deno task indice` dice `INDICE.md al día` la segunda vez (es idempotente) y
`skills:ecosistema` dice `bloques escritos: 0` la segunda vez.

**Si falla**: si el indice sale sin una seccion, mira `agents/scripts/quality/ecosistema.json` (si no existe, el
generador se la salta: no es un error, pero el mapa no existe).

### Paso 5 — Comprobar que no hay enlaces rotos

```bash
cd <kit> && deno task verificar:ecosistema
```

**Verificación**: sale `verificar-ecosistema: OK` (codigo 0).

> Si el kit no vive en `<estudio>/transversales/<kit>`, el verificador no encuentra los repos hermanos y
> avisa («checkout no encontrado (no se comprueba)»): es un aviso, no un rojo. Se le dice la raiz del
> estudio con `RAIZ_ESTUDIO=<raiz>`.

**Si falla**:

| Síntoma | Causa | Qué hacer |
| --- | --- | --- |
| `V1 · md del mapa que no existe en este repo` | la ruta del mapa está mal | corrige `agents/scripts/quality/ecosistema.json` y repite el paso 4 |
| `V2 · <proyecto>: no existe <ruta>` | el md o la demo del repo hermano no existe | quitalo del mapa o crealo en el repo hermano |
| `V3 · INDICE.md esta viejo` | no se regenero el indice | repite el paso 4 |
| `V3 · skills/<x>/SKILL.md no coincide con el mapa` | el bloque se edito a mano | repite el paso 4 (lo regenera) |

### Paso 6 — Revisar el diff

```bash
cd <kit> && git diff --stat && git diff --cached --stat
```

**Verificación**: solo aparecen los ficheros del encargo (el indice, las skills, el mapa, el spec).

### Paso 7 — Gate (si el encargo lo pide)

```bash
cd <kit> && deno task build && deno task bundle && deno task test:all
```

**Verificación**: `peor exit = 0`. Si el sandbox no deja escribir la cache de Deno, usa
`DENO_DIR=<repo>/.tmp/deno-dir` (ver `agents/runbooks/gate-verde-iswc-base.md`).

### Paso 8 — Limpieza

Borra lo temporal (`.tmp/`, ficheros de prueba). Nunca abras ventanas, el explorador ni carpetas.

## 4. Informe (formato fijo)

- Componentes indexados: nº, y los que quedan sin demo (`—`).
- Skills tocadas: nº, y los md que cubre cada una.
- LIBs y APPs en el mapa: nombre, repo, nº de componentes/md/demos.
- Verificador: `OK`/`FAIL` (y la lista).
- Gate (si se corrio): `peor exit = N`.
- Lo que no se pudo hacer y el motivo exacto.

[[ENCARGO TERMINADO]]
