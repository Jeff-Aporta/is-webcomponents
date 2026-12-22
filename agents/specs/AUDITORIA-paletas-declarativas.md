# Auditoría — Paletas declarativas (fase 3, `pal-03-auditoria`)

Fecha: 2026-12-22. Solo lectura: nada de código se tocó. Plan: [PLAN-paletas-declarativas.md](PLAN-paletas-declarativas.md).
Pines auditados: kit `f2ff0553`, ui-kit `45f930a4`, DER `4c89125a` (main).

| # | Punto | Estado |
| --- | --- | --- |
| 1 | Contrato del loader con pruebas reales | ✅ |
| 2 | `palettes.json` del ui-kit por jsDelivr | ✅ |
| 3 | `plugin.json` sin `paletas` y con hash | ✅ |
| 4 | Sin paletas quemadas en el selector | ✅ |
| 5 | DER docs por los pines del CDN | ✅ |
| 6 | Rastros del formato viejo | ❌ |
| 7 | Consumidores a migrar | ✅ (lista) |
| 8 | Fichas coherentes | ❌ (parcial) |

## 1. Contrato del loader ✅
`deno task test -- --sin-cooldown --solo=loader-plugin-externo,loader-fase-declarativa,contrato-rendimiento,construir-app`
→ `[pruebas] total=32 ok=31 rojos=1`. Los 31 verdes incluyen «la entrada elige sus paletas», «una paleta del kit se republica
solo con sus mismas semillas» y «la forma declarativa basta». El único rojo es de ENTORNO, no del contrato:
`componentes/token-vocabulary.test.ts: no carga: ENOENT .tmp-scss/src/styles/is-base.css` (el worktree no trae el SCSS
precompilado; no entra en el `--solo`). Pendiente de confirmar en un checkout con `.tmp-scss`.

## 2. `palettes.json` publicado ✅
`curl https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-ui-kit@45f930a4…/dist/cdn/palettes.json` → array de 25; comparado como JSON con
`is-webcomponents@f2ff0553…/src/styles/palettes.json` → `u == k` verdadero (los md5 difieren solo por formato/espacios).

## 3. `plugin.json` ✅
`git show origin/main:dist/cdn/plugin.json` del ui-kit: sin clave `paletas`; `hashes` trae `palettes.json`.

## 4. Sin paletas quemadas ✅
`git grep "PALETTES|paletteSeeds" origin/main -- src` en el ui-kit: sin resultados. `pie.ts` lee `../../palettes.json`.

## 5. DER docs ✅
Servido en puerto libre, Chromium headless: consola 0 error / 0 aviso; `iswc-palette-selector.palettes.length === 25`;
`<link>` a `palettes.min.css` presente; la única petición a `palettes.json` es la del ui-kit (data-kit y docs-kit ninguna);
`docs/index.html` sin `<script type="module">` con JS (solo `src` del loader); cada entrada del bloque en 7 líneas (data-kit y
docs-kit sin `paletas`, ui-kit `["*"]`, regla del autor 22-dic).

## 6. Rastros del formato viejo ❌
- `is-webcomponents/src/cdn/schemas.ts:258,303-306` — el esquema del manifiesto aún define la entrada `paletas` con ruta fija `palettes/<nombre>.json`.
- `is-webcomponents/src/cdn/loader.ts:1133` — comentario de `tipo: 'paletas'` con `palettes/<nombre>.json`.
- Pruebas `loader-plugin-externo.test.ts` y `contrato-rendimiento.test.ts` siguen llamando con `tipo: 'paletas'` (compatibilidad de la API programática; decidir si se conserva).
- `iswc-ui-kit/agents/specs/iswc/kit/SKILL.md:189,194` — documenta `tipo: 'paletas'` y `…/dist/cdn/palettes/<nombre>.json`.
- `projs/avatar/_iswc/entregables/apps/cuestralo-v2/` (`README.md:23,66`, `scripts/build/publicar-plugin.ts:12,82,113`) — publica una paleta por archivo en `palettes/<nombre>.json`.
- DER: sin rastros.
Reparador propuesto: `pal-04-reparar-rastros` (decidir si `tipo` y `palettes/<nombre>.json` se retiran del esquema o quedan como compatibilidad documentada; actualizar SKILL.md y cuestralo-v2).

## 7. Consumidores a migrar (`data-iswc-plugin` / `cargarPlugin(`; sin node_modules, dist ni worktrees)
Lista de pendientes (no se migra en este plan). Todos los HTML de abajo declaran entradas con `"tipo":"componentes"` (formato previo) y ninguno declara `paletas`; si usan `<iswc-palette-selector>` deben añadir `paletas` según el contrato.
- `projs/crm/front-crm/index.html` y `view/{errors,dashboard,company,contacts,payments-transactions,tickets,payments-wompi,chat,demo}/index.html` (+ `src/js/core/ui/paletas.ts` registro propio de paletas del CRM, `src/js/consts/plugin.ts`).
- `projs/crm-base/front-crm/index.html` y `view/{dashboard,contactos,pagos-transacciones,empresa,pagos-wompi,tiquetes,chat,errores,demo}/index.html` (+ `src/js/core/paletas.ts`, `src/js/consts/plugin.ts`).
- `projs/cocontable/api-cocontable/docs/index.html` (`tipo:"componentes"`, pines viejos del ui-kit/docs-kit).
- `projs/avatar/_iswc/src/cdn/{loader,loader-plugin,loader-plugin-externo,schemas}.ts` y sus pruebas (`agents/tests/gobernanza/*`): copia del kit en avatar.
- `projs/avatar/_iswc/entregables/apps/cuestralo-v2/scripts/build/publicar-plugin.ts` (publica `palettes/<nombre>.json`).
- plantillas `iswc-foundation/templates/src/utils/build.ts` (en `dsh-perfiles/profiles/dsh-my-coder/skills/` y `avatar/_iswc/agents/skills/`).
- Worktrees `projs/crm/.worktrees/{auth-otp-consolidar,wpp-entrada-urgente}`: copias del CRM, heredan lo anterior.

## 8. Fichas coherentes ❌ (parcial)
- ✅ `src/cdn/loader.md` § «Paletas en la entrada» (tabla omitido/`[]`/`["*"]`/lista, excepción «ya es del kit») coincide con el contrato.
- ✅ `palette-selector.md` del ui-kit: «No trae paletas propias», forma declarativa con `paletas`.
- ❌ `agents/specs/iswc/kit/SKILL.md` (ui-kit) y `reference.md:124` siguen en el formato viejo (ver punto 6).
