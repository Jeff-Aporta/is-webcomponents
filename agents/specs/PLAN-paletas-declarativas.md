# PLAN — Paletas declarativas (un `palettes.json` por plugin)

Plan maestro de los encargos `pal-*` de la cola 4399. **Manda sobre los briefs**: si algo choca, gana este plan. Se
edita aquí (en el PC `D:/VPS/transversales/iswc-full/base/is-webcomponents/agents/specs/`, en el VPS
`/root/work/transversales/iswc-full/base/is-webcomponents/agents/specs/`) y cada encargo marca su fase en la tabla
de estado al cerrar.

## Objetivo

Una página del ecosistema declara TODO su arranque en dos piezas: el `<script type="module" src=".../loader.min.mjs">`
del kit (pin por SHA de 40) y el bloque `<script type="application/json" data-iswc-plugin>`. Cada entrada del bloque
dice qué componentes (`tags`) y qué paletas (`paletas`) trae de su plugin. `<iswc-palette-selector>` no trae paletas
quemadas: lista solo las que registran los plugins declarados.

## Contrato (decidido por el autor, 22-dic-2026)

1. **Un archivo por plugin, ruta fija**: cada plugin publica `dist/cdn/palettes.json` junto a `plugin.json` (como sus
   componentes). El loader infiere la ruta; `plugin.json` ya NO lista paletas. Fuente en el repo: `src/palettes.json`
   (array). `construirApp` lo copia con su hash.
2. **`paletas` en la entrada, lo mínimo por defecto**:
   | valor | efecto |
   | --- | --- |
   | omitido o `[]` | ninguna; ni se baja `palettes.json` |
   | `["*"]` | todas las del plugin (modo dev, para revisarlas) |
   | `["a", "b"]` | solo esas; un nombre inexistente falla con `no publica la paleta X` |
   `null` NO es un valor válido.
3. **Prefijo contra colisiones**: el `value` de cada paleta empieza por el `prefijo` del plugin (`crm-peligro` en el
   plugin `crm-`). Excepción: las 25 del kit (`is-webcomponents/src/styles/palettes.json`) se republican **tal cual**
   (mismas semillas) y conservan su nombre sin prefijo (`delfin`…); con otras semillas, `ya es del kit`.
4. **El núcleo se encarga solo**: al registrar paletas enlaza `palettes.min.css`; con bloque declarativo enciende el
   autoloader (`observar()`, uno por página). La página no escribe JS propio.
5. Una entrada que falla no tumba las demás (queda en `errores` y en un `console.warn`).

## Estado

| Fase | Encargo | Repo | Qué | Estado |
| --- | --- | --- | --- | --- |
| 0 | (orquestador) | is-webcomponents | Contrato en el loader, `construirApp`, `loader.md` y pruebas. Commit `b30b91b5` (main) | hecho |
| 1 | `pal-01-uikit` | iswc-ui-kit | `src/palettes.json` con las 25 del kit, pin del kit al día, `pie.ts`, ficha `.md`, pruebas | pendiente |
| 2 | `pal-02-der-docs` | DER | `docs/index.html` con los SHA nuevos y `paletas` por entrada; consola limpia | pendiente |
| 3 | `pal-03-auditoria` | (los tres, solo lectura) | Auditoría completa contra este contrato; informe en `agents/specs/AUDITORIA-paletas-declarativas.md` | pendiente |
| 4 | `pal-05-selector-teclado` | iswc-ui-kit | Buscador sin autofocus en táctil (selector y paneles con buscador) + flechas con el selector cerrado | pendiente |
| 5 | `pal-06-ameh-pines` | ameh-electronics | Pines al ui-kit de la fase 4 y verificación móvil/escritorio | pendiente |
| 6 | `pal-07-auditoria-teclado` | (solo lectura) | Auditoría de las fases 4 y 5; informe en `agents/specs/AUDITORIA-selector-teclado.md` | pendiente |

## Fase 1 — iswc-ui-kit (`pal-01-uikit`)

Repo `D:/VPS/transversales/iswc-full/base/iswc-ui-kit` (Jeff-Aporta/iswc-ui-kit). Ya hecho por el orquestador
(commit `406da6fa`): el selector no trae paletas quemadas; existe `agents/scripts/vendor/vendor-paletas.mjs` y
`src/palettes/<value>.json` (formato VIEJO, un archivo por paleta). Falta:

1. **Pin del kit**: `deno task pin` al último commit de `main` de is-webcomponents que incluya `b30b91b5` (comprobar con
   `git merge-base --is-ancestor`). Así `construirApp` del pin copia `src/palettes.json` → `dist/cdn/palettes.json`.
2. **Archivo único**: `vendor-paletas.mjs` escribe las 25 paletas del kit (orden del kit, copia exacta de cada objeto)
   en `src/palettes.json` (array, 2 espacios). Borrar `src/palettes/` entera. La LIB no tiene paletas propias: el array
   son solo las 25 del kit.
3. **`src/js/base/pie.ts`**: lee `new URL('../../palettes.json', import.meta.url)` (ya no `plugin.json → paletas`) y
   pasa ese array como `palettes` a cada `<iswc-palette-selector>` sin catálogo propio.
4. **Ficha** `src/js/components/iswu/feedback/palette-selector.md`: sección de paletas con el contrato (tabla de
   `paletas`: omitido/`[]`, `["*"]`, lista), `src/palettes.json` y la excepción del kit. Sin rastros de
   `palettes/<nombre>.json`.
5. **Pruebas** `agents/tests/feedback/palette-selector.test.ts`: W-PAL-03 pasa a «`src/palettes.json` es un array con
   las 25 del kit, copia exacta del `palettes.json` del kit al pin»; añadir W-PAL-05: tras el build, `dist/cdn/palettes.json`
   existe, `plugin.json` trae su hash en `hashes` y NO trae la clave `paletas`.
6. `deno task build` y el gate (`deno task test:health --sin-cooldown` completo). Nada en rojo.
7. Commit selectivo, push a `main`, SHA en el informe.

## Fase 2 — DER docs (`pal-02-der-docs`, depende de la fase 1)

Repo `D:/VPS/transversales/der` (Jeff-Aporta/DER). En la copia de trabajo hay cambios del orquestador SIN commitear que
se conservan: `docs/index.html` (lista indentada, bloque de plugins en 7 líneas por entrada, script module mínimo) y
`agents/scripts/docs/docs-plugins.ts` (escribe la lista indentada). `.serena/project.yml` NO es de este plan: no tocar.

1. `docs/index.html`:
   - `<script type="module" src>` del loader al mismo SHA de is-webcomponents que pinó la fase 1.
   - Entrada `iswc-ui-kit`: `sha` = commit de la fase 1; `"paletas"` = los 25 `value` del kit en una línea.
   - Entradas `iswc-data-kit` e `iswc-docs-kit`: `"paletas": []`.
   - Cada entrada en exactamente 7 líneas: `{`, usuario, repo, sha, tags, paletas, `}`. Sin `tipo`.
   - No queda ningún otro `<script type="module">` con JS dentro.
2. `deno task docs:plugins` (si existe) no debe romper la indentación de la lista (`docs-plugins.ts`).
3. Verificación en navegador headless (Playwright) sirviendo el repo en un puerto libre (NUNCA 8080 ni 4200):
   - consola sin `error` ni `warn` del loader;
   - `document.querySelector('iswc-palette-selector').palettes.length === 25`;
   - `<link>` a `palettes.min.css` presente; ninguna petición a `palettes.json` de data-kit ni docs-kit;
   - el visor pinta README.md.
4. Commit selectivo (`docs/index.html`, `agents/scripts/docs/docs-plugins.ts`), push a `main`.

## Fase 3 — Auditoría (`pal-03-auditoria`, depende de la fase 2, solo lectura)

No arregla nada: verifica y deja `agents/specs/AUDITORIA-paletas-declarativas.md` en is-webcomponents (este es el único
archivo que escribe y commitea). Para cada punto: ✅/❌, evidencia (comando y salida corta) y, si es ❌, qué falta.

1. Contrato del loader (punto 2 y 3) con pruebas reales: `deno task test -- --sin-cooldown --solo=loader-plugin-externo,loader-fase-declarativa,contrato-rendimiento,construir-app` en verde.
2. `palettes.json` publicado del ui-kit por jsDelivr al SHA de la fase 1: array de 25, copia exacta del kit.
3. `plugin.json` del ui-kit sin `paletas` y con hash de `palettes.json`.
4. Sin paletas quemadas en `palette-selector.ts` (ni `PALETTES`, ni `paletteSeeds`, ni lista por defecto).
5. DER docs por los pines del CDN: consola limpia, 25 paletas, cada entrada en 7 líneas, sin JS propio.
6. Rastros del formato viejo: `grep -rn "palettes/<nombre>\|palettes/[a-z-]*\.json\|plugin.json → paletas"` en los tres
   repos (fuera de `dist/` viejos y del historial): lista lo que quede.
7. Consumidores que migrar: `grep -rln "data-iswc-plugin\|cargarPlugin(" D:/VPS --include=*.html --include=*.ts`
   (o `/root/work` en el VPS) y para cada uno si usa `tipo: 'paletas'` o espera las paletas por defecto. Va como
   lista de pendientes (no se migra en este plan).
8. Fichas coherentes: `src/cdn/loader.md` (kit) y `palette-selector.md` (ui-kit) dicen lo mismo que este contrato.

Si algún punto es ❌, el informe lo dice y se encola un `pal-04-reparar-<punto>` con brief propio (no lo arregla la
auditoría).

## Fase 4 — Selector: táctil y teclado (`pal-05-selector-teclado`, depende de la fase 1)

Pedidos del autor (22-dic-2026), repo iswc-ui-kit.

**A. Buscador sin autofocus en táctil.** Al abrir `<iswc-palette-selector>` el buscador solo toma el foco si
`matchMedia('(pointer: fine)').matches` o si el panel se abrió con el teclado (Enter/Espacio/flecha sobre el trigger).
En táctil el foco queda en la lista (la opción activa, con `aria-activedescendant`) y las flechas siguen navegando; el
teclado del celular solo sale si la persona toca el buscador. Una sola utilidad compartida (p. ej.
`src/js/base/foco-buscador.ts`, `debeEnfocarBuscador(abiertoConTeclado)`) y la misma regla en TODOS los paneles del kit
con buscador y autofocus: `combobox`, `btn-ref`, `branch-selector`, `segment-picker`, `coupon-list`, `catalog-grid` y
los que salgan de `grep -rn "\.focus()" src/js/components` sobre un input de búsqueda al abrir.

**B. Flechas con el selector cerrado.** Con el trigger enfocado y el panel CERRADO, ArrowDown/ArrowUp eligen la paleta
siguiente/anterior (orden visible de la lista), la aplican y emiten `iswc-palette-change` igual que con el ratón; sin
abrir el panel; en los extremos no da la vuelta (como el `<select>` nativo); Home/End van a la primera/última. El cambio
se anuncia a lectores de pantalla con el patrón del kit (región `aria-live="polite"` o el que ya use el kit). Con el panel
abierto las flechas siguen como hoy (navegan la lista y no chocan con el buscador).

**Pruebas del QUÉ (e2e, Playwright):**
- móvil (`hasTouch: true, isMobile: true`): tras abrir, `document.activeElement` (atravesando shadow roots) NO es el
  buscador; ArrowDown mueve la opción activa;
- escritorio: tras abrir con clic, el buscador SÍ tiene el foco;
- teclado: foco en el trigger cerrado → ArrowDown cambia `value`, `data-palette` del `<html>` y emite el evento;
  ArrowUp vuelve; en la última, ArrowDown no cambia;
- lo mismo (A) para cada panel con buscador tocado.
Fichas `.md` de cada componente tocado con la regla. Build, gate completo, commit y push.

## Fase 5 — AMEH (`pal-06-ameh-pines`, depende de la fase 4)

Repo `/root/work/transversales/ameh-electronics` (en el PC, `D:/Dev/fratelli-shop`). Mover el pin del ui-kit (y del kit
si hace falta) al commit de la fase 4, con el bloque declarativo y `paletas` explícitas según el contrato. Verificar con
Playwright en móvil y escritorio (las mismas comprobaciones de foco de la fase 4 sobre su selector) y consola limpia.
Commit, push y despliegue según el AGENTS.md del repo.

## Fase 6 — Auditoría (`pal-07-auditoria-teclado`, depende de la fase 5, solo lectura)

Corre las e2e de la fase 4 y la verificación de la fase 5 contra lo publicado (SHA por CDN) y escribe
`agents/specs/AUDITORIA-selector-teclado.md` (✅/❌ con evidencia por cada punto de A, B y de AMEH; lista de otras apps
que consumen `iswc-palette-selector` y siguen con un pin viejo). Por cada ❌, un `pal-08-reparar-<punto>` con brief propio.

## Fase 7 — Modo de fondo `bg-mode` en el núcleo (`pal-10-bg-mode-nucleo`, independiente)

Pedido del autor (22-dic-2026, «me gusta mucho el estilo de cardenal»). Nuevo eje del sistema de paletas, ortogonal a la
paleta y a panda: atributo `bg-mode` en `<html>` (y su API JS junto a la de panda, persistida igual que panda).

| `bg-mode` | Fondo de página y de cards |
|---|---|
| `colorized` (**defecto**, sin atributo = este) | lo de hoy: colorización simple de los fondos con el tinte de la paleta |
| `gray` | fondos desaturados al 100 % (escala de grises; la luminosidad de hoy se conserva) |
| `softgray` | fondos desaturados al 50 % |
| `bw` | fondos en blanco/negro: en oscuro página negra y cards casi negro levemente más claro; en claro cards blancas y página un tono levemente más oscuro |
| `brand` | la página toma una variación del color de marca: un poco más clara que la marca en modo claro y un poco más oscura en modo oscuro; los cards se derivan de ella |

Reglas que valen en todos los modos:
- **los cards son siempre un tono más claros que el fondo de página** (claro y oscuro);
- solo cambian los **fondos** (página, cards, superficies): marca, acentos, texto de color y estados no cambian, salvo
  recalcular el color de texto para mantener el contraste AA por superficie (lineamientos ISWC);
- **compatible con panda**: panda invierte el fondo de página como hoy, sobre el fondo que produce el `bg-mode` activo
  (p. ej. `bw`+panda en claro = página negra y cards claras); se prueba la matriz completa;
- vive en la capa de derivación (`palettes.scss` / `palette-build.ts` / `palettes.min.css`), sin JS obligatorio para
  pintar; valores inválidos caen a `colorized`; respeta `prefers-reduced-motion` en la transición.

**Pruebas del QUÉ:** por cada paleta del kit × {claro, oscuro} × {panda sí/no} × los 5 modos: luminancia(card) >
luminancia(página); en `gray` la saturación de fondos = 0 y en `softgray` ≈ la mitad de `colorized`; en `bw` página
#000/#fff; en `brand` el tono del fondo = el de la marca, más claro en claro y más oscuro en oscuro; contraste AA de texto
sobre página y card; `colorized` idéntico al CSS anterior (no regresión). Ficha `.md` (palettes / loader) con la tabla.

## Fase 8 — Selector de `bg-mode` en la interfaz (`pal-11-bg-mode-ui`, depende de fases 4 y 7)

En iswc-ui-kit, junto al switch de panda (donde viva hoy ese switch, y en `iswc-palette-selector` si lo muestra), un
`<select>` accesible (etiqueta visible o aria-label vía `t()`) con los 5 valores, defecto `colorized`; cambia el
atributo vía la API del núcleo, emite su evento y persiste. Mover el pin del kit al commit de la fase 7. e2e: elegir cada
valor cambia `bg-mode` del `<html>` y los fondos computados; recargar conserva el valor; funciona con panda activado.
Ficha `.md` y demo actualizadas.

## Fase 9 — Auditoría `bg-mode` (`pal-12-auditoria-bg-mode`, depende de la fase 8, solo lectura)

Contra lo publicado por CDN (SHA): corre la matriz de la fase 7 y las e2e de la fase 8, saca capturas de 3 paletas
(incluida cardenal) × 5 modos × claro/oscuro × panda, y escribe `agents/specs/AUDITORIA-bg-mode.md` (✅/❌ con evidencia).
Por cada ❌ un `pal-13-reparar-<punto>`.
