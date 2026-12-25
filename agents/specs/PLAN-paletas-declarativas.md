# PLAN — Paletas declarativas (un `palettes.json` por plugin)

Plan maestro de los encargos `pal-*` de la cola 4399. **Manda sobre los briefs**: si algo choca, gana este plan. Se
edita aquí (en el PC `<raiz-local>/transversales/iswc-full/base/is-webcomponents/agents/specs/`, en el VPS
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
   plugin `crm-`). Excepción: las 25 del kit (`iswc-base/src/styles/palettes.json`) se republican **tal cual**
   (mismas semillas) y conservan su nombre sin prefijo (`delfin`…); con otras semillas, `ya es del kit`.
4. **El núcleo se encarga solo**: al registrar paletas enlaza `palettes.min.css`; con bloque declarativo enciende el
   autoloader (`observar()`, uno por página). La página no escribe JS propio.
5. Una entrada que falla no tumba las demás (queda en `errores` y en un `console.warn`).

## Estado

| Fase | Encargo | Repo | Qué | Estado |
| --- | --- | --- | --- | --- |
| 0 | (orquestador) | iswc-base | Contrato en el loader, `construirApp`, `loader.md` y pruebas. Commit `b30b91b5` (main) | hecho |
| 1 | `pal-01-uikit` | iswc-ui-kit | `src/palettes.json` con las 25 del kit, pin del kit al día, `pie.ts`, ficha `.md`, pruebas | hecho (`45f930a4`, sub-agente Claude) |
| 2 | `pal-02-der-docs` | DER | `docs/index.html` con los SHA nuevos y `paletas` por entrada; consola limpia | hecho (DER `4c89125a`, verificado con Playwright: 25 paletas, consola 0/0) |
| 3 | `pal-03-auditoria` | (los tres, solo lectura) | Auditoría completa contra este contrato; informe en `agents/specs/AUDITORIA-paletas-declarativas.md` | con hallazgos (puntos 6 y 8 ❌: rastros del formato viejo; falta `pal-04-reparar-rastros`) |
| 4 | `pal-05-selector-teclado` | iswc-ui-kit | Buscador sin autofocus en táctil (selector y paneles con buscador) + flechas con el selector cerrado | hecho (ui-kit `8b455f90` + `6e5dd189`; e2e W-PSK-01..07 y test:all 336/336 + 243/243 en verde en el PC; de paso se quitó el pie duplicado de 53 páginas) |
| 5 | `pal-06-ameh-pines` | ameh-electronics | Pines al ui-kit de la fase 4 y verificación móvil/escritorio | hecho (ameh-electronics `f7b5fa9`/merge `5faddfe`; ui-kit `6e5dd189`, kit `6fa80252`; Playwright: móvil foco en la lista, escritorio en el buscador, consola 0 errores; ver también su bloque declarativo con las 25 paletas) |
| 6 | `pal-07-auditoria-teclado` | (solo lectura) | Auditoría de las fases 4 y 5; informe en `agents/specs/AUDITORIA-selector-teclado.md` | hecho (informe en main; AMEH VPS sincronizado; pines del ui-kit al día en docs-kit, data-kit y DER; front-crm en rama; abiertos: docs de cocontable y muestralo, crm-base) |
| 7 | `pal-10-perfil-nucleo` | iswc-base | Perfil por entidad (bg/card/title: hue, lum, sat, angle, to), degradados, `init` y variantes, unicidad | hecho (059bf9d069; init/variante en palettes.json de plugins, perfil derivado y comparado con el navegador) |
| 8 | `pal-11-controles-angulo` | iswc-ui-kit | `iswc-angle-dial` e `iswc-color-range` genéricos | hecho (ui-kit 1fd78b24; e2e W-POL-01..05) |
| 9 | `pal-12-selector-perfil` | iswc-ui-kit | Variantes agrupadas, `init` al elegir, panel «Ajustar» | hecho (ui-kit 4db6a97d; kit 09870bbfab; e2e W-ADJ-01..04, gate completo verde) |
| 10 | `pal-13-paletas-nuevas` | iswc-ui-kit | 30 paletas base nuevas + variantes | hecho (ui-kit e6675216 y kit a095db1a22; `src/palettes-uikit.json`: 30 bases y 7 variantes, cardenal con 3; W-PUK-01..05; gate completo verde). Capturas: ui-kit 4caf9edd (`agents/evidencias/paletas/`). El prefijo de las 37 propias lo corrigió `pal-17` (`iswu-*`, ui-kit `08f86f89`): con `uikit-*` el loader rechazaba el archivo entero y el selector salía vacío |
| 11 | `pal-14-auditoria-perfil` | (solo lectura) | Auditoría de las fases 7-10 | hecho (informe en main; ❌ cerrados con las capturas de pal-17, ui-kit 4caf9edd). La auditoría del 24-dic encontró otro ❌ (el prefijo de las propias no era el del plugin) y lo cerró `pal-17` (ui-kit `08f86f89`, DER repineado a `54bb88ee`: el `palettes.json` del pin sirve 62 entradas, 37 con `init`, y el selector lista 55 bases con las 7 variantes agrupadas) |
| 12 | `pal-15-cfg-singleton` | iswc-base (+ ui-kit) | Configuración de paletas única (singleton): catálogo kit + plugins, elección persistente, restauración tardía; sin listas fijas | hecho (95b5629d82; e2e `f754d2adce`) |
| 13 | `pal-16-iconos-sin-404` | iswc-base | `<iswc-icon>` sin peticiones fallidas a carpetas de plugins que no publican íconos | hecho (`ce363f156b`) |

## Fase 1 — iswc-ui-kit (`pal-01-uikit`)

Repo `<raiz-local>/transversales/iswc-full/base/iswc-ui-kit` (Jeff-Aporta/iswc-ui-kit). Ya hecho por el orquestador
(commit `406da6fa`): el selector no trae paletas quemadas; existe `agents/scripts/vendor/vendor-paletas.mjs` y
`src/palettes/<value>.json` (formato VIEJO, un archivo por paleta). Falta:

1. **Pin del kit**: `deno task pin` al último commit de `main` de iswc-base que incluya `b30b91b5` (comprobar con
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

Repo `<raiz-local>/transversales/der` (Jeff-Aporta/DER). En la copia de trabajo hay cambios del orquestador SIN commitear que
se conservan: `docs/index.html` (lista indentada, bloque de plugins en 7 líneas por entrada, script module mínimo) y
`agents/scripts/docs/docs-plugins.ts` (escribe la lista indentada). `.serena/project.yml` NO es de este plan: no tocar.

1. `docs/index.html`:
   - `<script type="module" src>` del loader al mismo SHA de iswc-base que pinó la fase 1.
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

No arregla nada: verifica y deja `agents/specs/AUDITORIA-paletas-declarativas.md` en iswc-base (este es el único
archivo que escribe y commitea). Para cada punto: ✅/❌, evidencia (comando y salida corta) y, si es ❌, qué falta.

1. Contrato del loader (punto 2 y 3) con pruebas reales: `deno task test -- --sin-cooldown --solo=loader-plugin-externo,loader-fase-declarativa,contrato-rendimiento,construir-app` en verde.
2. `palettes.json` publicado del ui-kit por jsDelivr al SHA de la fase 1: array de 25, copia exacta del kit.
3. `plugin.json` del ui-kit sin `paletas` y con hash de `palettes.json`.
4. Sin paletas quemadas en `palette-selector.ts` (ni `PALETTES`, ni `paletteSeeds`, ni lista por defecto).
5. DER docs por los pines del CDN: consola limpia, 25 paletas, cada entrada en 7 líneas, sin JS propio.
6. Rastros del formato viejo: `grep -rn "palettes/<nombre>\|palettes/[a-z-]*\.json\|plugin.json → paletas"` en los tres
   repos (fuera de `dist/` viejos y del historial): lista lo que quede.
7. Consumidores que migrar: `grep -rln "data-iswc-plugin\|cargarPlugin(" <raiz-local> --include=*.html --include=*.ts`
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

Repo `/root/work/transversales/ameh-electronics` (en el PC, `<raiz-local>/fratelli-shop`). Mover el pin del ui-kit (y del kit
si hace falta) al commit de la fase 4, con el bloque declarativo y `paletas` explícitas según el contrato. Verificar con
Playwright en móvil y escritorio (las mismas comprobaciones de foco de la fase 4 sobre su selector) y consola limpia.
Commit, push y despliegue según el AGENTS.md del repo.

## Fase 6 — Auditoría (`pal-07-auditoria-teclado`, depende de la fase 5, solo lectura)

Corre las e2e de la fase 4 y la verificación de la fase 5 contra lo publicado (SHA por CDN) y escribe
`agents/specs/AUDITORIA-selector-teclado.md` (✅/❌ con evidencia por cada punto de A, B y de AMEH; lista de otras apps
que consumen `iswc-palette-selector` y siguen con un pin viejo). Por cada ❌, un `pal-08-reparar-<punto>` con brief propio.

## Fase 7 — Paleta como comportamiento: perfil de entidades y degradados (`pal-10-perfil-nucleo`, independiente)

Pedido del autor (22-dic-2026). **Sustituye** al `bg-mode` de cinco valores (gray/softgray/bw/brand/colorized): el fondo
siempre se deriva de la **marca**, y lo que antes eran modos se logra con modificadores. Una paleta ya no es solo colores:
es también cómo se comporta la página.

**Entidades:** `bg` (fondo de página), `card` (superficies) y `title` (texto de títulos). Cada una tiene:

| Campo | Rango | Qué hace |
|---|---|---|
| `hue` | −180…180 ° | rota el tono respecto a la marca (0 = el color original) |
| `lum` | −100…100 | brillo **relativo al contexto**: el signo se interpreta según el tema; en `bg`/`card` «+» aleja del texto (más claro en light, más oscuro en dark) y en `title` «+» acerca al máximo contraste (más oscuro en light, más claro en dark). Sustituye a `bw`: a ±100 llega a blanco/negro |
| `sat` | 0…100 % | solo `bg` y `card`: barra de desaturación (100 = color de hoy, 0 = gris). Sustituye a `gray`/`softgray` |
| `angle` | 0…360 ° | dirección del degradado lineal |
| `to` | `{hue, lum, sat}` | color final del degradado, **calculado como variación del color de la propia entidad** (no un color libre) |

Defectos = el aspecto de hoy (`colorized`): ningún modificador cambia el CSS actual. Reglas fijas:
- `card` siempre al menos un tono más claro que `bg` en ambos temas (el derivador lo corrige si los valores lo violan);
- contraste AA de `title` y del texto sobre `bg` y `card` en todos los puntos del degradado (el derivador ajusta `lum`);
- **optimización:** si `to` produce el mismo color que el inicio, se emite `background-color`/`color` plano, sin
  `linear-gradient`; en títulos el degradado usa `background-clip: text` solo cuando hay degradado real;
- **panda** sigue invirtiendo el fondo de página sobre el resultado;
- todo en la capa de derivación (variables CSS `--iswc-*`), sin JS obligatorio para pintar; `prefers-reduced-motion` en
  transiciones.

**Configuración inicial por paleta** (en `palettes.json` del plugin, validada con Zod en el kit):
```json
{ "value": "iswu-cardenal", "h": 350, "s": 70, "b": 45,
  "init": { "panda": true,
            "bg":    { "lum": 10, "sat": 60, "angle": 135, "to": { "hue": 20, "lum": -5 } },
            "card":  { "lum": 15 },
            "title": { "angle": 90, "to": { "hue": 30 } } } }
```
Al elegir la paleta se aplican su `panda` y su perfil (lo que el usuario haya ajustado a mano para esa paleta persiste
por encima, con un «restablecer»).

**Variantes, no duplicados:** una entrada puede ser `{ "value": "iswu-cardenal-noche", "variante": "iswu-cardenal",
"label": "Cardenal · noche", "init": {…} }`: reutiliza las semillas y el CSS de la base y solo cambia `init`. **Dos
paletas base no pueden ser equivalentes**: la prueba exige distancia mínima entre bases (ΔE2000 ≥ 20 del color principal,
o, entre colores con saturación > 25, diferencia de tono ≥ 18 °). Lo cercano se modela como variante.

**Pruebas del QUÉ:** esquema (init, variante que apunta a una base existente, rangos); defectos = CSS de hoy; matriz por
paleta × claro/oscuro × panda: card > bg en luminancia, AA en inicio y fin del degradado, signo de `lum` invertido por
tema, `sat:0` da gris, `lum:±100` da blanco/negro, `to` igual al inicio → sin `linear-gradient`; unicidad de bases.
Fichas `.md` (palettes, loader «Paletas en la entrada») con el esquema nuevo.

## Fase 8 — Controles polares y de rango coloreado (`pal-11-controles-angulo`, depende de la fase 4)

En iswc-ui-kit. Primero buscar si ya existe un dial (selector de hora, speed-dial u otro): si existe, abstraerlo; si no,
fabricarlo. Dos componentes transversales y genéricos (con su `.ts`, `.scss`, `.md`, `.json` iswc-preview/v1, demo y
pruebas, según build-component):
- **`iswc-angle-dial`**: spinner polar 0–360 (o rango configurable, p. ej. −180…180), arrastre con puntero y táctil,
  teclado (flechas ±1, Shift ±15, Home/End), `role="slider"` con `aria-valuenow`, form-associated; la pista puede
  pintarse con un degradado cónico que se le pase (para el tono: a 0° el color original y en cada grado el color rotado,
  como mapa de calor).
- **`iswc-color-range`**: rango lineal cuya superficie muestra el color resultante en cada punto (0 = original), con el
  sentido invertible según contexto (`invert` o lectura del tema), para `lum` y `sat`.

## Fase 9 — Editor de perfil en el selector de paletas (`pal-12-selector-perfil`, depende de fases 7 y 8)

En `iswc-palette-selector`: las variantes aparecen agrupadas bajo su base con su nombre de variación; al elegir una
paleta se aplican su `init` (panda + perfil); un panel «Ajustar» con tres pestañas `bg` / `card` / `title`, cada una con
dial de tono, dial de ángulo, `color-range` de brillo (y de saturación en bg/card) y el mismo trío para el color `to`;
vista previa en vivo, persistencia por paleta, «restablecer a la paleta». Pin del kit al commit de la fase 7. e2e:
elegir una paleta con `init` cambia panda y las variables; mover cada control cambia la variable correspondiente; en
dark el mismo valor de `lum` va en sentido contrario; recargar conserva; teclado y táctil.

### Avance de la fase 9 (26-dic-2026, encargo `pal-19`)

El fallo real NO era del núcleo sino del **cierre de tags**: en un consumidor por CDN que pide solo
`iswc-palette-selector`, el panel «Ajustar» se creaba pero sus controles (`<iswc-angle-dial>`,
`<iswc-color-range>`) no llegaban: eran etiquetas huérfanas y no se podía mover nada («el ajuste de values de
theme falla»). Arreglado en el ui-kit: el selector **importa** el editor y el editor importa sus dos controles, así
que la entrada del selector arrastra el cierre entero (`plugin.json` → `deps` del selector: los chunks del editor
y de los dos controles).

Además: el botón «Ajustar» lleva etiqueta visible **e ícono** (y nombre accesible), el editor recibe el tema y el
Panda **efectivos** (los del target, no los del documento: con Panda el fondo de página va invertido y el brillo
del fondo se mide sobre ese fondo), y las 25 paletas del kit llevan `init` explícito (valores por defecto, sin
cambio visual) para que Ajustar y el selector partan del JSON (`initDe` lo lee cuando la paleta no es de ningún
plugin). El texto de página sigue al fondo del perfil (el núcleo lo deriva con el fondo nuevo y mantiene el AA).

Pendiente: el perfil escribe `--iswc-title`, que el kit todavía no consume (el texto de los títulos del kit sale de
`--iswc-heading-color`, del ui-kit): el ajuste de la pestaña «Títulos» cambia la variable pero aún no se ve en la
página. Decidir el nombre y el consumo en el kit.

**Verificado en el consumidor** (el visor del DER, `docs/index.html`, con el `dist/cdn/` del ui-kit servido como
`host` alterno: el mismo camino de carga que el CDN —manifiesto → entrada → fragmentos— sin depender de la
publicación): los tres tags llegan (`iswc-palette-adjust`, `iswc-angle-dial`, `iswc-color-range`); el botón lleva
etiqueta, ícono y nombre accesible; el editor muestra sus 7 controles; mover el brillo repinta `--iswc-bg-page`; el
ajuste se guarda en `iswc:app-cfg` (`perfil-<paleta>`), sobrevive a la recarga y «Restablecer a la paleta» lo borra
y devuelve el color de la paleta.

**Orden de publicación** (el `init` de las 25 paletas del kit vive en el núcleo, así que va en este orden):
1. el núcleo (este repo), con `palettes.json` y `initDe` corregidos;
2. el ui-kit, con el pin del kit al commit ya publicado del núcleo (entonces `vendor:paletas` trae el `init` de las 25
   y el `dist/cdn/palettes.json` publica 62 entradas **con** `init`);
3. el consumidor, con el pin del ui-kit al commit ya publicado del plugin.

Cada paso espera a que el anterior esté en GitHub: un pin a un SHA sin publicar da 404 en el CDN.

## Fase 10 — 30 paletas nuevas (`pal-13-paletas-nuevas`, depende de las fases 1 y 7)
En `iswc-ui-kit/src/palettes.json` (prefijo **del plugin**: `iswu-`, el que declara `plugin.json`): **30 paletas base nuevas**, cada una con nombre propio y un
`init` pensado para que se vea bien (panda, perfil y degradados donde luzcan), todas distintas entre sí y de las 25
actuales según la regla de unicidad (si un color queda cerca de uno existente, va como variante). Además, variantes de las
paletas que lo merezcan (cardenal incluida). Las pruebas de la fase 7 deben pasar con el catálogo completo; capturas de
cada paleta en claro y oscuro en la demo.

**El prefijo manda** (contrato, punto 3): el `value` de cada paleta empieza por el `prefijo` del plugin. El loader
rechaza el archivo entero si alguna no lo cumple («la paleta X debe empezar por iswu-»), así que con un prefijo que no
sea el del plugin no se registra NINGUNA: el selector sale vacío en cualquier consumidor que declare
`"paletas": ["*"]`. Por eso las 37 propias se llaman `iswu-*` (`pal-17`, ui-kit `08f86f89`) y no `uikit-*`.

## Fase 11 — Auditoría (`pal-14-auditoria-perfil`, depende de las fases 9 y 10, solo lectura)

Contra lo publicado por CDN (SHA): matriz de la fase 7 sobre todo el catálogo, e2e de las fases 8 y 9, capturas de
cardenal y 5 paletas nuevas con y sin perfil, y `agents/specs/AUDITORIA-perfil-paletas.md` (✅/❌ con evidencia). Por
cada ❌ un `pal-15-reparar-<punto>`.

## Encargo html-sin-comentarios — avance real (2026-12-22)

Estado: ❌ no completado (inventario hecho; sin cambios de código). Criterios del brief pendientes.

- Inventario (solo lectura, `find` de *.html excluyendo node_modules, dist/, vendor/): 303 HTML con `<!--` en /root/work/transversales (incluye worktrees de otros agentes). Lista en /root/relevo-claude/html-comentarios-inventario.txt (conteo y ruta).
- Mayor concentración: iswc-full/base/iswc-docs-kit, iswc-ui-kit (view/*), muestralo-cli, muestralo-crm/front-crm.
- Pendiente: (1) quitar comentarios con script por repo, sin tocar .ts/.scss/.md; (2) quitar emisores en plantillas/generadores (create-iswc-app, construirApp, previews, docs); (3) revisar JS/CSS inline > ~15 líneas y moverlos a componente/hoja del kit; (4) build y gate por repo; (5) regla anotada en AGENTS.md/iswc-foundation; (6) inventario final en 0.
- Bloqueo: repos compartidos con otros agentes en paralelo y dependencia pal-14-auditoria-perfil; el alcance excede un relevo, se reparte por repo en encargos hijos.

## Avance real fases 4-11 (2026-12-22)

Fases 4 a 11 (`pal-05`, `pal-06`, `pal-07`, `pal-10`, `pal-11`, `pal-12`, `pal-13`, `pal-14`): sin empezar en este relevo (solo se cerraron las fases 2 y 3). Siguen **pendientes**; no se archivan. Depende de ellas el reparador `pal-04-reparar-rastros` (sin encolar: la cola es manual).

## Fase 12 — Configuración de paletas única (singleton) y modular (`pal-15-cfg-singleton`, va ANTES de la fase 7)

Aprobado por el autor (22-dic-2026): «las palettas que llegan por pluggin deben funcionar siempre, por eso es que el json
debe ser de cfg general, como si fuera un singleton … hay que refactorizar el sistema en ese aspecto, modularizar el
diseño». Hoy hay varias fuentes de verdad: `PALETAS`/`esPaleta` fijos en `core/app-init.ts` (solo las 25 del kit),
`palette-registry` (kit + plugins) y el selector. Consecuencia: una paleta de plugin (`crm-…`) se elige pero no se
guarda en `iswc:app-cfg` y se pierde al recargar.

Diseño:
- **Un solo módulo de configuración de paletas** (singleton global vía `Symbol.for`, compartido entre bundles y SHA),
  dueño de: catálogo (kit + cada plugin declarado, con su origen), paleta por defecto, elección del usuario y su
  persistencia. API pequeña y tipada con Zod (registrar, listar, existe, elegir, porDefecto, escuchar).
- `app-init` (`initApp`, `esPaleta`, `guardarAppCfg`), el loader, `palette-registry` y `iswc-palette-selector`
  **consumen** ese módulo; desaparecen las listas fijas. `esPaleta` = «está registrada en el catálogo».
- **Restauración tardía**: si la paleta guardada es de un plugin que aún no registró (carga asíncrona), queda
  pendiente y se aplica en cuanto el plugin la registra (sin parpadeo al default ni borrar la elección).
- Modular: catálogo, persistencia y aplicación al DOM en piezas separadas con su prueba; ficha `.md` del módulo
  enlazada en AGENTS.md; `loader.md` y `palette-selector.md` actualizadas.

Pruebas del QUÉ: elegir una paleta de plugin → recargar → sigue elegida (también si el plugin tarda en registrar);
dos bundles/SHA distintos ven el mismo catálogo; `iswc-prefs-clear` vuelve al default; un nombre que nadie registra no
se aplica ni rompe; sin regresión en las 25 del kit.

Estado (2026-12-23): la fase está hecha en el kit (`95b5629d82` el módulo único y sus tres piezas —`paletas-catalogo`,
`paletas-eleccion`, `paletas-aplicar`— orquestadas por `palette-registry`; `d41c9e9d79` el fix del build que publica
`app-init` con el catálogo). Pruebas del QUÉ en el kit: `W-CFG-01..06` (`agents/tests/gobernanza/paletas-cfg.test.ts`)
y e2e en el navegador `W-CFG-07..10` (`agents/tests/navegador/paletas-plugin.test.ts`, `f754d2adce`): la página de
prueba declara el plugin `demo-paletas`, elige una de sus paletas y, tras recargar, sigue elegida; con `?tardio=1` el
plugin registra tarde y la elección guardada no se borra. `bedb721b00` arregla el almacén en memoria de esas pruebas
(el `localStorage` de Deno ignora la asignación: ahora se instala redefiniendo la propiedad). El selector del ui-kit
consume el módulo desde su pin (`a095db1a22`, que ya incluye la fase 12) y su ficha (`palette-selector.md`) documenta
la configuración única; el ui-kit no necesitó cambios.

## Fase 13 — Íconos sin 404 (`pal-16-iconos-sin-404`, depende de la fase 12)

Hoy `<iswc-icon>` pide íconos locales a la carpeta `src/assets/iconify/` del plugin que lo cargó (p. ej.
`iswc-data-kit@…/src/assets/iconify/mdi/dock-left.svg`), donde no existen, y luego cae a otra fuente: el ícono se ve
pero la consola se llena de 404. Arreglo en el núcleo (`core/icon-loader.ts`, `components/media/icon.ts`): la base
local solo se usa si el plugin la publica de verdad (su manifiesto/dist lo declara); si no, se va directo a la fuente
que funciona (base del kit o API de Iconify) sin petición fallida. Revisar también los íconos que piden las vistas de
los kits (p. ej. `heart-outline`, `message-text` en la vista admin-agentes del ui-kit). Prueba e2e: visor de DER y
galería del kit con consola sin 404 de íconos.

**Hecho (`ce363f156b`)**: la base de iconos de un plugin la DECLARA su manifiesto (`iconos`, relativa a la raíz del
repo) y `construirApp` la escribe solo si la app publica `src/assets/iconify/icons.json`. Sin declaración el plugin no
recibe NI UNA petición a su carpeta; con ella, el índice `<base>icons.json` se lee una vez y cada ícono se pide solo a
la base que lo lista (una base sin índice no se toca). Pruebas: `icon-plugin-base` (WHAT: plugin sin carpeta → cero
peticiones), `icon-indice`, `icon-registry`, `icon-render`, `icon-localstorage` y el e2e de navegador `W-ICO-01/02`
(fixture con un plugin sin iconos: cero peticiones y el ícono se sigue viendo). Verificado en local: visor DER y
galería del kit, consola sin 404 de íconos. Pendiente en OTROS repos: el ui-kit publica `heart-outline` y
`message-text` (los lista su índice), pero hasta que se reconstruya con el kit nuevo su manifiesto no declara `iconos`
y sus íconos locales salen de la API (200, sin 404); el DER repinea el kit para tomar el cambio.

## Avance html-sin-comentarios (22-dic-2026)
- iswc-base: integrado (121d2537, dist 777953fe). Anclas del build como `<template data-iswc="precarga:inicio|fin">`; los apps con pin anterior siguen con `<!-- iswc:precarga:... -->` (única excepción documentada) hasta repinear a un kit con las anclas nuevas (repinear arrastra el cambio de paletas declarativas: W-PLAT-16 pide paletas publicadas).
- muestralo-cli: integrado (3df6057), anclas m2 como template; gate rojo solo por `pin` (pines heterogéneos ya en main).
- Pendiente: iswc-data-kit, iswc-ui-kit, iswc-docs-kit (ramas dsh/html-sin-comentarios, worktrees /root/relevo-claude/wt/hsc-*, gates en cola flock: /root/relevo-claude/hsc-done3.log) y front-crm (wt/hsc-muestralo-crm/front-crm, sin commitear).
- html-sin-comentarios, actualización: gates con candado e2e.lock. iswc-data-kit: solo rojos heredados de main (`formato` por agents/tests/e2e/diagramas-pulido.test.ts y `pin` por pines heterogéneos bf4028d/7ff6601); la prueba html-sin-comentarios pasa. ui-kit, docs-kit y front-crm: gates en cola (/root/relevo-claude/hsc-done3.log). Esperan el arreglo de los rojos heredados para integrar. Inventario de HTML con JS/CSS inline de más de 15 líneas: /root/relevo-claude/html-inline-pesado.txt (174 HTML, sobre todo demos/vistas de los kits; pendiente moverlos a componentes del kit).

## Avance pal-04-reparar-rastros (2026-12-22)

Hecho: kit `bfa950bac1` (se retira `tipo: paletas`, `PaletaDeclaradaSchema`, `paletas` del manifiesto; entrada con `tags: []` = solo paletas; pruebas migradas; loader.md y skills al dia) y ui-kit `f31d2f151` (SKILL.md, palette-selector.md/.ts). Puntos 6 y 8 de la auditoria cerrados salvo cuestralo-v2 (avatar aparcado). Las 4 suites del loader y token-vocabulary en verde (31/31).
Gate entero NO verde, con 14 rojos PREEXISTENTES en main (no los introduce este cambio): alias-imports L1, catalogo-ecosistema E5, W-HERM-01, imports-publicados, nomenclatura N3, specs-sdd-carpeta, vendor V17, W24 (x5, is-base.scss vs helper), W54 (palette-registry.ts tiene un type top-level), scroll-popup (Edge). Hay que repararlos antes de integrar nada mas en verde. Fases 4-11 (pal-05..14): pendientes.
- TAREA (html-sin-comentarios): que el build emita sus anclas sin comentario. Hoy las apps con pin anterior conservan, como lista cerrada, `<!-- iswc:precarga:inicio|fin -->` y `<!-- iswc:pie:estilo:inicio|fin -->` (las leen el construirApp del pin y el build del pie). El construirApp del kit ya lee `<template data-iswc="precarga:inicio|fin">`; falta que el build del pie emita `<template data-iswc="pie:estilo:inicio|fin">` y que, al repinear cada app (iswc-ui-kit, iswc-data-kit, muestralo-cli, front-crm), se conviertan las anclas y se quite la excepción de su prueba html-sin-comentarios.
- html-sin-comentarios, avance final (22-dic-2026): 5 de 6 repos en main con gate en verde: iswc-base (121d2537, dist 777953fe), iswc-docs-kit (16ec428), iswc-data-kit (bdf2afdb), iswc-ui-kit (bdc44d786) y muestralo-cli (e51b2e2). front-crm queda pendiente: su worktree (/root/relevo-claude/wt/hsc-muestralo-crm/front-crm) está commiteado y fusionado, pero el gate falla igual en origin/main por W-E2E-10 y W-E2E-12; lo integra el agente del CRM al llegar su arreglo. Excepción cerrada de anclas: iswc:(precarga|pie|pie:estilo):(inicio|fin) hasta repinear. Inventario de HTML con JS/CSS inline de más de 15 líneas (174 HTML, sobre todo demos y vistas de los kits) en /root/relevo-claude/html-inline-pesado.txt: sin mover a componentes del kit.
- html-sin-comentarios, cierre (23-dic-2026): los 6 repos quedan en `main` con gate en verde. front-crm entra por `60791e7` (el HTML fuente sin comentarios, `49f77f5`, con su prueba `front-crm/tests/plugin/html-sin-comentarios.test.ts`) y su plan queda marcado en `cc7c429`; el gate completo del CRM (raíz, `api-crm` 469/469 y `front-crm` 135/135 + 33/33 e2e, 0 saltadas) está en verde sobre `main`. Excepción de anclas: `iswc:(precarga|pie|pie:estilo):(inicio|fin)` sigue cerrada hasta repinear el kit. Inventario de HTML con JS/CSS inline de más de 15 líneas (174 HTML, sobre todo demos y vistas de los kits) en /root/relevo-claude/html-inline-pesado.txt: sin mover a componentes del kit.
