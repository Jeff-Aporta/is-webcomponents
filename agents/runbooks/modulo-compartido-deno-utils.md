---
name: modulo-compartido-deno-utils
description: Usar el MODULO COMPARTIDO del repo publico Jeff-Aporta/deno-utils en vez de una copia propia (el reintento con espera creciente y Retry-After, la escritura atomica): vendorizar el modulo con su PIN por SHA, cambiar el codigo para que lo use, borrar la copia y dejar el pin registrado. Usar cuando el repo tenga una copia de algo que ya vive en deno-utils, cuando haya que subir el pin, o cuando el typecheck estricto no resuelva el modulo.
disparadores:
  - modulo compartido
  - deno utils
  - deno-utils
  - subir el pin
  - vendorizar el modulo
  - una sola implementacion
  - pines por sha
  - copia del reintento
  - copia de la escritura atomica
---

# Runbook: el módulo compartido `deno-utils` en el kit

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/agents/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: que lo transversal **no** se reimplementa en el kit, sino que viva una vez en el repo público
[`Jeff-Aporta/deno-utils`](https://github.com/Jeff-Aporta/deno-utils) y el kit lo consuma **vendorizado y
pineado por SHA** (`vendor/deno-utils/` + `vendor/deno-utils/vendor.json`).

En el kit, lo que ya se consume así:

| Módulo compartido | Qué da | Quién lo consume en el kit |
| --- | --- | --- |
| `reintentos/reintentar.mjs` | la espera creciente con azar y `Retry-After` | `client/testing/stagehand.ts` (el generador de proveedores LLM) |
| `ficheros/atomico.mjs` | la escritura atómica (temporal + renombrar) | `shared/testing/test-cooldown.ts` (el JSON del cooldown) |

**Lo que NO se toca**: los helpers de UI del kit (`src/components/helpers/format-date.ts`, `relative-time.ts`,
`format-number.ts`) y el STT local del navegador (`src/ai/motores/stt.ts`, whisper-tiny): no son de
`deno-utils` (el STT de `deno-utils` es el de Groq).

## Rutas por equipo

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Repo público del módulo | `<raiz-local>\.dsh\repos\deno-utils` | `/root/.dsh/repos/deno-utils` |
| Copia vendorizada | `<repo>\vendor\deno-utils\` | `<repo>/vendor/deno-utils/` |
| El pin | `<repo>\vendor\deno-utils\vendor.json` | idem |
| Script que vendoriza | `<repo-publico>\agents\scripts\vendorizar.mjs` | `<repo-publico>/agents/scripts/vendorizar.mjs` |

## Reglas que no se rompen

1. **El pin es por SHA**, nunca por rama: el SHA que se anota es el commit donde ese módulo cambió por
   última vez.
2. **El SHA tiene que existir de verdad**: el script de vendorizar no copia nada si el SHA no está en el repo
   público (nunca un pin inventado).
3. **La copia es byte a byte** lo que hay en ese commit. Los **tipos** (`.d.mts` al lado) los declaramos
   nosotros: son la API del módulo, no su lógica.
4. **Una sola implementación**: si el módulo compartido cambia, se sube el pin; **no** se vuelve a copiar el
   código aquí.
5. **El gate en verde**: nada se salta ni se desactiva; el `dist/` se commitea en su propio commit.

## Pasos

### Paso 1 - Ver el pin de hoy

```bash
cat vendor/deno-utils/vendor.json
```

- **Verifica**: trae `repo` (`Jeff-Aporta/deno-utils`), `sha` (40 hex) y `modulos`.
- **Si falla**: no hay pin todavía; se empieza en el paso 3.

### Paso 2 - Saber el SHA que toca

```bash
git -C <repo-publico> log --oneline -n 5 -- <modulo>/
```

- **Verifica**: el SHA tiene 40 hex y existe (`git -C <repo-publico> cat-file -e <sha40>^{commit}` sale con 0).
- **Si falla**: no hay commit nuevo → **PARAR** y reportar (no hay nada que actualizar).

### Paso 3 - Vendorizar el módulo (copia + pin)

```bash
node <repo-publico>/agents/scripts/vendorizar.mjs <repo-consumidor> <sha40> <modulo>[,<modulo>...]
```

- **Verifica**: `vendor/deno-utils/vendor.json` trae ese `sha` y los módulos; y los ficheros del manifiesto
  existen.
- **Si falla**: si dice que el SHA no existe, **PARAR** (es un pin inventado). Si falla la copia, reintentar
  hasta 3 veces; si sigue, **PARAR** (no dejar el pin a medias).

### Paso 4 - Que el código use el módulo (y borrar la copia)

1. El `import` pasa a la copia vendorizada, con ruta relativa a la raíz del repo
   (`../../../../vendor/deno-utils/<modulo>/<fichero>.mjs` desde `src/vendor-distributions/<perfil>/<carpeta>/`).
2. **Se borra la copia propia** de lo que el módulo ya hace (nada de lógica duplicada escondida).
3. En **TypeScript estricto** el módulo (JS) no resuelve: se declara su API en un `.d.mts` AL LADO del
   `.mjs` (`reintentar.d.mts`, `atomico.d.mts`). Sin eso, `tsc` da `TS2307` y el typecheck sube de la línea
   base.

- **Verifica**: el código ya no importa la copia propia y el guardián
  `agents/tests/gobernanza/deno-utils-pin.test.ts` está en verde.
- **Si falla**: si algo sigue importando la copia, se actualiza ese import.

### Paso 5 - Los guardianes que hay que dejar con la excepción

- `agents/tests/gobernanza/vendor-perfiles.test.ts` (P2) — «ningún relativo sale de `vendor-distributions/`»: el
  módulo compartido es **la única excepción** (es transversal, sin navegador). El spec se resuelve **en el
  marco del repo** (el spec es relativo al archivo, no a `src/vendor-distributions/`).
- `agents/tests/gobernanza/vendor.test.ts` (V11) — el fixture del consumidor necesita el **ALTA** del módulo en su
  `vendor.json` (`vendor/deno-utils/<modulo>/<fichero>` → el mismo sitio): sin ella, el `vendor.ts` marca
  `faltan` y el import queda colgando.

### Paso 6 - El gate en verde

```bash
deno task build:scss
deno task test -- --solo=<lo que toca el cambio>
deno task test:all
```

- **Verifica**: `test:all` en verde y el `dist/` al día (`deno task build` → `deno task bundle`).
- **Si falla**: si el fallo es del código → se arregla y se repite. Si el fallo es del módulo → **PARAR**,
  se arregla en `deno-utils` (y se vuelve al paso 2).

### Paso 7 - Commit selectivo y push

```bash
git add vendor/deno-utils src/vendor-distributions agents/tests/gobernanza agents
git commit -F <mensaje.txt>
git pull --rebase --autostash
git push
```

- **Verifica**: `git log --oneline -n 1` muestra el commit y `git status -s` sale vacío. **Nunca** `git add -A`
  ni un commit con el trailer `Co-Authored-By:`.
- **Si falla**: si el push se rechaza, reintentar una vez; si sigue, **PARAR** y reportar.

### Paso 8 - Limpiar

Se borran los temporales (worktrees, `.tmp/`) y nada más: no se abre ninguna ventana ni carpeta al probar.

- **Verifica**: no quedan temporales del encargo y el informe trae los pasos con su resultado.

## Informe

Se responde SOLO este bloque, sin texto antes ni después:

```
RUNBOOK: modulo-compartido-deno-utils
NODO: <PC|VPS>
REPO: <ruta del repo>
MODULOS: <los vendorizados>
PIN: <sha40>
COPIA PROPIA: <borrada | sigue>
GATE: <VERDE|ROJO>
FICHEROS: <lista de rutas>
COMMIT: <sha corto>
PUSH: <hecho | NO (motivo)>
LIMPIEZA: <temporales borrados | PENDIENTE>
PASOS: <n ok>/8
RESULTADO: <OK|FALLO>
DETALLE: <una línea por paso>
```

Y la última línea, siempre:

[[ENCARGO TERMINADO]]
