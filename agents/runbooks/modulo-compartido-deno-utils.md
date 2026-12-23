---
name: modulo-compartido-deno-utils
description: Usar el MODULO COMPARTIDO del repo publico Jeff-Aporta/deno-utils en vez de una copia propia (el reintento con espera creciente y Retry-After, la escritura atomica): consumirlo por CDN con PIN por SHA (import por URL, tipos declarados aparte, sin carpeta vendor), subir el pin y dejar el pin registrado. Usar cuando el repo tenga una copia de algo que ya vive en deno-utils, cuando haya que subir el pin, o cuando el typecheck estricto no resuelva el modulo.
disparadores:
  - modulo compartido
  - deno utils
  - deno-utils
  - subir el pin
  - consumir por cdn
  - materializar el modulo
  - una sola implementacion
  - pines por sha
  - copia del reintento
  - copia de la escritura atomica
---

# Runbook: el módulo compartido `deno-utils` en el kit

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/agents/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: que lo transversal **no** se reimplementa en el kit, sino que viva una vez en el repo público
[`Jeff-Aporta/deno-utils`](https://github.com/Jeff-Aporta/deno-utils) y el kit lo consuma **por CDN, pineado
por SHA**. El kit **no tiene carpeta `vendor/`**: no hay copias de nada.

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
| El pin (constantes) | `<repo>\src\vendor-distributions\shared\deno-utils.ts` | idem |
| Los tipos del módulo | `<repo>\src\types\deno-utils.d.ts` | idem |
| Consumo por CDN | `https://cdn.jsdelivr.net/gh/Jeff-Aporta/deno-utils@<sha40>/` | idem |

## Reglas que no se rompen

1. **El pin es por SHA**, nunca por rama: el SHA que se anota es el commit donde ese módulo cambió por
   última vez.
2. **El SHA tiene que existir de verdad**: se comprueba contra el repo público antes de usarlo (nunca un pin
   inventado).
3. **Nada de copias**: el módulo NO se copia a este repo (ni a `vendor/`, ni a `src/vendor/`): se consume por
   la URL con pin.
4. **Una sola implementación**: si el módulo compartido cambia, se sube el pin; **no** se vuelve a copiar el
   código aquí.
5. **El gate en verde**: nada se salta ni se desactiva; el `dist/` se commitea en su propio commit.

## Pasos

### Paso 1 - Ver el pin de hoy

```bash
cat src/vendor-distributions/shared/deno-utils.ts
```

- **Verifica**: trae `DENO_UTILS_REPO` (`Jeff-Aporta/deno-utils`), `DENO_UTILS_SHA` (40 hex) y los ficheros.
- **Si falla**: no hay pin todavía; se empieza en el paso 3.

### Paso 2 - Saber el SHA que toca

```bash
git -C <repo-publico> log --oneline -n 5 -- <modulo>/
```

- **Verifica**: el SHA tiene 40 hex y existe (`git -C <repo-publico> cat-file -e <sha40>^{commit}` sale con 0).
- **Si falla**: no hay commit nuevo → **PARAR** y reportar (no hay nada que actualizar).

### Paso 3 - Subir el pin (el consumo es por CDN)

1. `src/vendor-distributions/shared/deno-utils.ts`: `DENO_UTILS_SHA` pasa al SHA nuevo.
2. Los **literales** de los `import` (no se pueden calcular) en `shared/testing/test-cooldown.ts` y
   `client/testing/stagehand.ts`: la URL lleva el SHA nuevo.
3. `src/types/deno-utils.d.ts`: las declaraciones de tipos van con la URL nueva (el módulo es JS y `tsc` es
   estricto; sin ellas, `tsc` da `TS2307` y el typecheck sube de la línea base).

- **Verifica**: las tres URLs llevan el SHA nuevo y el guardián
  `agents/tests/governance/quality/deno-utils-pin.test.ts` está en verde.
- **Si falla**: si algo sigue con el SHA viejo, se actualiza ese `import` (o esa declaración de tipos).

### Paso 4 - Que el código use el módulo (y que no quede copia)

1. El `import` es la URL con pin (`https://cdn.jsdelivr.net/gh/Jeff-Aporta/deno-utils@<sha40>/…`): en Deno la
   resuelve el runtime, sin alias y sin copia.
2. **No hay copia**: este repo no tiene carpeta `vendor/` (el guardián lo comprueba).
3. En **TypeScript estricto** el módulo (JS remoto) no resuelve: su API se declara en
   `src/types/deno-utils.d.ts` (declaran la API, no su lógica).

- **Verifica**: el código no importa ninguna copia propia y el guardián
  `agents/tests/governance/quality/deno-utils-pin.test.ts` está en verde.
- **Si falla**: si algo sigue importando una copia, se actualiza ese import.

### Paso 5 - Los consumidores (Node no importa URLs `https`)

- `tools/vendor.ts` (el kit) **materializa** los imports por CDN con pin en la carpeta `vendor/` del
  consumidor (`vendor/<repo>/…` + `vendor/<repo>/vendor.json` con el pin) y el import pasa a ser relativo.
- `agents/scripts/vendor/vendor-iswc-tools.mjs` (apps y LIBs) hace lo mismo en `src/vendor/<repo>/…`.
- En Deno no hace falta nada: la URL se resuelve sola.

### Paso 6 - El gate en verde

```bash
deno task build
deno task bundle
deno task test:all
```

- **Verifica**: `test:all` en verde y el `dist/` al día.
- **Si falla**: si el fallo es del código → se arregla y se repite. Si el fallo es del módulo → **PARAR**,
  se arregla en `deno-utils` (y se vuelve al paso 2).

### Paso 7 - Commit selectivo y push

```bash
git add src/vendor-distributions src/types agents/tests/gobernanza agents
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
MODULOS: <los consumidos por CDN>
PIN: <sha40>
COPIA PROPIA: <borrada | sigue>
CARPETA VENDOR: <no existe | queda>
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
