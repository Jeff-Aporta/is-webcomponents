---
name: gate-verde-tras-el-protocolo-17
description: Dejar el gate de iswc-base en verde cuando el núcleo se quedó SIN los componentes de interfaz (protocolo 17): el shell doc-demo y tags como iswc-button o iswc-tree-view viven ahora en la LIB iswc-ui-kit y las pruebas del kit siguen pidiendo lo que el kit ya no publica.
disparadores:
  - gate en rojo tras el protocolo 17
  - doc-demo 404
  - iswc-doc-demo no está en deps
  - preview/doc-demo.min.mjs 404
  - iswc-button no está en el kit
  - el cierre de doc-demo está vacío
  - la galería no llega a data-ready
  - el lote shell no llega a data-app-ready
  - toc-render sale 1
  - assets criticos doc-demo
---

# Runbook: gate-verde-tras-el-protocolo-17

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: dejar `deno task test:all` del kit `iswc-base` en **VERDE** después de que el núcleo se quedara sin
los componentes de interfaz (protocolo 17: el shell `<iswc-doc-demo>` y los tags `iswc-*` de interfaz viven
ahora en la LIB `iswc-ui-kit`, y el kit solo publica el núcleo: 23 tags propios).

**La regla de oro**: cuando una prueba pide algo que el kit ya NO publica, la prueba está rota por refactor.
Se **arregla la prueba** (o se borra y se siembra la mínima que corresponde), nunca se toca el código para que
vuelva a publicar una copia de la LIB.

## Rutas por equipo

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `D:/work/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Worktree de un encargo | `D:/work/wt/<nombre>` | `/root/esclavos/wt/<nombre>` |
| Registro de plugins | `agents/scripts/quality/plugins.json` | el mismo |
| Catálogo del kit | `dist/cdn/catalogo.json` (lo publica el build) | el mismo |

## Los seis rojos de esta situación (y su arreglo)

| Rojo | Causa | Arreglo |
| --- | --- | --- |
| `smoke: el cierre de doc-demo existe y es servible` | `deps.json` ya no lista `iswc-doc-demo` (el shell lo publica la LIB) | La prueba vigila la **propiedad**: el shell NO es del kit y el catálogo dice de qué plugin sale |
| `stagehand: ... recurso crítico no descargado: /dist/cdn/preview/doc-demo.min.mjs` | El patrón exigía la ruta **del kit** | Patrón genérico (`doc-demo.min.mjs`): el shell llega de donde lo sirva el plugin |
| `navegador/carga: el lote shell (17 tags)` | `SHELL_CRITICO` pedía tags de la LIB (`iswc-button`, `iswc-app-shell`…) | El lote mide los **17 tags que publica el núcleo** (los que el kit puede servir en local) |
| `navegador/carga: galería local data-ready` | Con `soloLocal` el navegador no puede pedir el shell a la CDN de la LIB | La galería ya consume la LIB: la medición deja salir a la red (medido: ~550 ms en frío; el tope de 1 500 ms sigue) |
| `navegador/toc-render` (salida 1) | Auditaba `iswc-button`, `iswc-window`… (tags de la LIB) | Audita tags del núcleo (`iswc-md-render`, `iswc-floating`, `iswc-icon`) |
| `gobernanza/contrato-cuatro-archivos` / `home-invariants` | El manifest ya no tiene 200+ tags (23 del kit + los de los plugins) y el home enlaza a un tag que faltaba | Umbral acorde al reparto + el tag que falta en el manifest (`iswc-tree-view`) |

## Pasos

### Paso 1 - Ver qué rojo es de entorno y cuál es de refactor

```bash
cd <repo-del-kit> && deno task test:all
```

- **Si falla con `fetch failed`, `net::ERR_*` o un 404 de CDN**: es de red o de refactor (sigue al paso 2).
- **Si falla con un contenido local** (una ficha, un manifest, un catálogo): es de refactor (paso 2).

### Paso 2 - Triar cada rojo por el "qué" que afirma

```bash
grep -rn "doc-demo\|SHELL_CRITICO\|iswc-button" agents/tests/ | head -20
```

- ¿La prueba afirma algo que **el kit sigue publicando**? → es un fallo real: arreglar el código.
- ¿La prueba afirma algo que **el kit ya no publica**? → la prueba está rota: adaptarla al reparto (o borrarla).

### Paso 3 - Regenerar las fuentes vivas (fichas, catálogo de skills, índice)

```bash
deno run -A --no-check agents/scripts/sondas/events.ts
node agents/scripts/sondas/sync-skill-catalog.mjs
```

- **Verifica**: `git status` muestra las fichas y `agents/skills/iswc-base/catalog.md` actualizados.
- **Si falla**: el error dice el fichero; se arregla el `.json`/`.md` a mano y se repite.

### Paso 4 - Si el manifest cambió, el catálogo de skills también

```bash
node agents/scripts/sondas/sync-skill-catalog.mjs
```

- **Verifica**: `agents/skills/iswc-base/SKILL.md` y `catalog.md` tienen una fila por tag del manifest.
- **Si falla**: `skill-catalogo` y `skill-manifest-cruce` listan los tags que faltan; se añaden al manifest.

### Paso 5 - Rebuild y gate

```bash
deno task build:scss && deno run -A --no-check agents/scripts/build/build.mjs && deno task bundle
deno task test:all
```

- **Verifica**: `deno task test:all` sale con código 0.
- **Si falla**: volver al paso 2 con el rojo que queda.

## Lo que NO hay que hacer

- **No** volver a publicar el shell ni los componentes de interfaz en el kit (sería una copia de la LIB).
- **No** bajar el presupuesto de la galería sin medirlo (`medirCarga` con `soloLocal: false` da el número real).
- **No** dejar un regex con literales no-ASCII en el fuente (el artefacto clásico se sirve sin `charset`).

## Informe

```
RUNBOOK: gate-verde-tras-el-protocolo-17
NODO: <PC|VPS>
REPO: <ruta>
ROJOS DE PARTIDA: <n>
ROJOS QUE QUEDARON: <n>
PRUEBAS ADAPTADAS: <lista>
PRUEBAS SEMBRADAS: <lista>
GATE: <VERDE|ROJO>
COMMIT: <sha corto>
PUSH: <hecho | NO (motivo)>
RESULTADO: <OK|FALLO>
```

[[ENCARGO TERMINADO]]
