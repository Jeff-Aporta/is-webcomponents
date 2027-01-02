// @contexto INDICE.md · agents/tests/README.md
/**
 * sin-codigo-muerto.test.ts — guardián de la depuración F9a (5-nov-2026). El análisis vive en
 * `agents/scripts/codemods/codigo-muerto.ts`; el arreglo, en `agents/scripts/codemods/depurar.mjs [--exports]`.
 *
 *   M1 `deno lint` (no-unused-vars) no reporta ningún import sin uso en src, scripts, tests ni skills.
 *   M2 ningún `export` de src/scripts/tests queda sin consumidor fuera de las excepciones de abajo (API pública).
 *   M3 ningún `.ts`/`.mjs`/`.js` queda sin importador fuera de las entradas legítimas (tests, componentes,
 *      core, previews, schemas de un `.ts` vivo, scripts citados en deno.json/skills/docs) y de las excepciones.
 *
 * Las listas son la única fuente de excepciones: cada entrada lleva su razón. Rojo bloquea.
 */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { analizarCodigoMuerto, importsSinUso } from '../../scripts/codemods/codigo-muerto.ts';
import type { Excepciones } from '../../scripts/codemods/codigo-muerto.schemas.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');

/** Archivos (o prefijos `…/`, o patrones con `*`) cuyos exports son API aunque nadie del repo los importe. */
export const EXCEPCIONES_ARCHIVO: [string, string][] = [
  ['src/cdn/loader.ts', 'API de iswcLoader (capa 1), contrato con las apps'],
  ['src/cdn/loader-*', 'capa 2 del loader: se carga por import() con nombre estable'],
  ['src/cdn/schemas.ts', 'tipos públicos de iswcLoader'],
  ['src/cdn/build/', 'herramientas publicadas en dist/cdn/build/ para consumidores'],
  ['src/core/iswc-element.ts', 'molde público de componentes'],
  ['src/core/props-element.ts', 'molde público de componentes'],
  ['src/core/componente.ts', 'molde público de componentes: la base con props de los plugins y las apps'],
  ['src/core/iswc-reactive.ts', 'molde público de componentes (F8: html, svg, repetir, render, @prop/@state/@watch)'],
  ['src/core/plantilla.ts', 'molde público: plantilla html de render() (F8)'],
  ['src/core/iswc-form-control.ts', 'molde público de los controles de formulario (F8)'],
  ['src/core/localize.ts', 'API pública de idioma del kit (F8: registrarTerminos, formato, resolverLocale/Dir)'],
  ['src/core/seleccion.ts', 'API pública del kit: seleccion(), la importan las apps y los catálogos de los plugins'],
  ['src/core/seleccion-menu.ts', 'API pública del kit: el menú de seleccion(), lo importan los catálogos de los plugins'],
  ['src/core/seleccion.schemas.ts', 'contratos públicos de seleccion() (acciones y menú): los importan los catálogos'],
  ['src/core/i18n/', 'diccionarios por idioma: localize.ts los carga con import()'],
  ['src/core/attrs.ts', 'atributos públicos del molde'],
  ['src/core/app-init.ts', 'lo pinean las apps (DER docs, Avatar)'],
  ['src/core/cdn-ref.ts', 'capa 1 del loader'],
  ['src/core/schemas.ts', 'TonoAviso', 'tipo del tono del aviso: lo usa OpcionesAviso (mismo fichero) y lo nombran las apps al tipar sus avisos'],
  ['src/core/notificar.ts', 'notificar', 'API publica del kit: el aviso multi-canal (sistema, nativo o toast) lo importan las apps'],
  ['src/core/notificar.ts', 'pedirPermisoNotificaciones', 'API publica del kit: el permiso de notificaciones lo piden las apps'],
  ['src/core/notificar.ts', 'permisoNotificaciones', 'API publica del kit: el estado del permiso lo consultan las apps'],
  ['src/core/iswc-storage.ts', 'capa 1 del loader'],
  ['src/core/cargar-controllers.ts', 'API pública del kit: cargarControllers (los controllers de cliente que sirve el API)'],
  ['src/core/notificar.ts', 'API pública del kit: notificar() y el permiso de notificaciones (la usan las apps)'],
  ['src/core/schemas.ts', 'tipos públicos de cargarControllers (los importan las apps y el modulo)'],
  ['src/vendor-distributions/', 'herramientas vendorizadas en las apps'],
  ['agents/skills/', 'plantillas y tools que se vendorizan en las apps'],
  ['src/previews/', 'galería: la resuelve por nombre (registry, bundle-scripts)'],
  ['src/components/*.preview.ts', 'galería: bundle-scripts los busca por nombre'],
  ['src/components/diagrams/utils/theme.ts', 'entrada pública por URL (diagrams/theme)'],
  ['src/core/path-turtle.ts', 'API publica del kit: la usan los plugins (las graficas de iswc-diagrams)'],
  ['src/components/helpers/utils/md-*', 'entrada pública por URL (helpers/md-*)'],
  ['src/components/charts/utils/marks-*', 'entrada pública por URL (charts/marks-*)'],
  ['src/ai/motores/', 'motores de IA: motores.ts los carga por URL (motores/<id>.min.mjs) y llama crear'],
  ['src/pages/', 'páginas de la galería: el router las carga por URL y llama mount/unmount'],
  ['src/manifest.ts', 'manifest del kit (build, galería, catálogo del loader)'],
  ['agents/tests/.audit/', 'motor de deno task test/audit (CLI y adaptadores con contrato propio)'],
  ['agents/tests/navegador/fixtures/iconos-plugin/', 'fixture del e2e de iconos: el loader del plugin lo carga el nucleo por URL (import dinamico)'],
  ['agents/tests/fixtures/', 'páginas de prueba visual: cada una carga su script con <script src>'],
  ['agents/scripts/codemods/', 'codemods reutilizables: CLI a mano (propuesta aplanar §4.1)'],
  ['agents/scripts/sondas/sync-skill-catalog.mjs', 'regenera agents/skills/iswc-base/catalog.md'],
  // API pública que consume el PLUGIN de diagramas (repo `iswc-diagrams`): el kit ya no la usa,
  // pero el plugin la importa desde dist/cdn (motores de rejilla, jerarquías, paleta de series,
  // markdown en SVG y color).
  ['src/core/diagram-grid.ts', 'API pública del motor de rejilla: la importa el plugin de diagramas'],
  ['src/core/tree-layout.ts', 'API pública del motor de jerarquías: la importa el plugin de diagramas'],
  ['src/core/tk-inline-md.ts', 'API pública del markdown en SVG: la importa el plugin de diagramas'],
  ['src/core/color.ts', 'API pública de color: la importa el plugin de diagramas'],
  ['src/components/charts/utils/chart-palette.ts', 'API pública de la paleta de series: la importa el plugin de diagramas'],
];

/** Símbolos sueltos: los usan apps fuera del repo (grep en los consumidores y Avatar, 5-nov-2026) o una augmentation. */
export const EXCEPCIONES_SIMBOLO: [string, string, string][] = [
  // API pública que consume la LIB de interfaz (repo `iswc-ui`): el kit ya no la usa, pero la LIB
  // la importa desde dist/cdn (protocolo 17: el núcleo NUNCA importa un plugin, al revés sí).
  ['src/cdn/collect-iswc-tags.ts', 'collectCustomTags', 'API pública del catálogo de tags: la importa la LIB iswc-ui (el doc-demo de la galería)'],
  ['src/core/code-highlight.ts', 'tokenClass', 'API pública del resaltador: la importa la LIB iswc-ui (su componente iswc-code)'],
  ['src/core/code-highlight.ts', 'escapeHtml', 'API pública del resaltador: la importa la LIB iswc-ui (su componente iswc-code)'],
  ['src/core/iswc-form-chrome.ts', 'IswcFormChrome', 'API pública del molde de los controles de form: la importa la LIB iswc-ui'],
  ['src/core/position.ts', 'PLACEMENTS_AUTO', 'API pública del posicionador: la importa la LIB iswc-ui (dropdown y opciones)'],
  ['src/core/position.ts', 'placementHaciaCentro', 'API pública del posicionador: la importa la LIB iswc-ui (select y combobox)'],
  ['src/components/diagrams/utils/diagram-studio.ts', 'bootDiagramStudio', 'lo importan las demos de diagramas por dist/cdn/diagrams/diagram-studio'],
  // F8b: las piezas opt-in del nucleo son API publica para los que las usan.
  ['src/core/ranuras.ts', 'conectarRanuras', 'API publica de las ranuras reactivas (F8b): la llama el componente que declara static ranuras'],
  ['src/core/ranuras.ts', 'desconectarRanuras', 'API publica de las ranuras reactivas (F8b): la llama el componente al desconectarse'],
  ['src/components/data/utils/ag-grid/celdas-renderers.ts', 'sparkline', 'el renderer de celda se registra por nombre (RENDERERS)'],
  // API publica que consume el PLUGIN de medios (repo `iswc-medios`): el kit ya no la usa, pero el plugin la
  // importa desde dist/cdn (el tema del contenedor y los tipos de la herramienta de IA).
  ['src/core/dom.ts', 'readTheme', 'API publica del tema: la importa el plugin de medios (theme-img)'],
  ['src/core/dom.ts', 'watchThemeContainer', 'API publica del tema: la importa el plugin de medios (theme-img)'],
  ['src/ai/schemas.ts', 'Caja', 'tipos publicos de la herramienta de IA: los importa el plugin de medios (ai-tool)'],
  ['src/ai/schemas.ts', 'Opcion', 'tipos publicos de la herramienta de IA: los importa el plugin de medios (ai-tool)'],
];

const EXCEPCIONES: Excepciones = { archivo: EXCEPCIONES_ARCHIVO, simbolo: EXCEPCIONES_SIMBOLO };

test('gobernanza/sin-codigo-muerto: M1 ningún import sin uso (deno lint no-unused-vars)', () => {
  const sobrantes = importsSinUso(RAIZ);
  assert.deepEqual(sobrantes, [], `imports sin uso (arreglo: deno run -A agents/scripts/codemods/depurar.mjs):\n${sobrantes.join('\n')}`);
});

test('gobernanza/sin-codigo-muerto: M2 ningún export sin consumidor y M3 ningún archivo sin importador', () => {
  const { muertos, sinImportador } = analizarCodigoMuerto(RAIZ, EXCEPCIONES);
  const exportsMuertos = muertos.map((m) => `${m.archivo}:${m.linea} ${m.nombre}`);
  assert.deepEqual(exportsMuertos, [], `M2 exports sin consumidor (arreglo: depurar.mjs --exports, o excepción con razón):\n${exportsMuertos.join('\n')}`);
  assert.deepEqual(sinImportador, [], `M3 archivos sin importador (borrar, o excepción con razón):\n${sinImportador.join('\n')}`);
});

export default lista();
