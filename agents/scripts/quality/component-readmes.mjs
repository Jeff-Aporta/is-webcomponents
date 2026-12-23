// @contexto INDICE.md · agents/scripts/README.md
// component-readmes.mjs — genera el README.md de cada categoria de componentes.
//
//   deno task readmes
//
// El README de una categoria dice que hay en ella, como se usa y quien lo vigila. La lista de
// componentes se genera desde el manifest (src/manifest.ts) y va entre las marcas
// `<!-- generado:componentes -->`: nadie la escribe a mano, y si el manifest y el README no
// coinciden, el build lo arregla.

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = process.cwd();

/** De que va cada categoria. Una frase: es lo que se lee para orientarse. */
const DESCRIPCIONES = {
  actions: 'Botones y acciones: lo que el usuario pulsa para que pase algo.',
  charts: 'Graficos de canvas: series, ejes y tooltips dibujados a mano.',
  code: 'Codigo: resaltado de sintaxis y vista de un archivo de codigo.',
  data: 'Datos: tablas, rejillas, tableros y hojas de calculo.',
  'data-viz': 'Visualizacion: mapas, mapas de calor y graficos de series.',
  diagrams: 'Diagramas: flujo, clases, estados, ER, Gantt y demas, en SVG.',
  feedback: 'Respuesta: avisos, estados vacios, progreso y confirmaciones.',
  files: 'Archivos: visores y editores de texto, CSV, DOCX, PPTX y PDF.',
  forms: 'Formularios: campos, selectores, fechas, mascaras y subida de archivos.',
  helpers: 'Ayudantes: formato, observadores y utilidades sin interfaz propia.',
  isp: 'ISP: los componentes de la aplicacion interna que los proyectos consumen.',
  layout: 'Diseno: dialogos, drawers, tarjetas, app-shell y.Documentacion.',
  media: 'Multimedia: iconos, imagenes, video, audio y codigos.',
  navigation: 'Navegacion: menus, migas, pestañas, paginacion y arboles.',
  overlays: 'Superposiciones: ventanas, paleta de comandos, visor JSON y busqueda.',
  preview: 'Galeria: los componentes que la propia galeria usa para mostrar los demas.',
};

/** Las reglas que se repiten en todas las categorias. */
const Rules = [
  'Los cuatro archivos de cada componente: `<nombre>.ts`, `<nombre>.scss`, `<nombre>.md` y `<nombre>.json`.',
  'El `.md` del componente es su ficha: props, eventos, slots y ejemplos.',
  'El `.json` es el contrato que leen la galeria, el audit y el constructor de apps.',
  'El SCSS entra por `@use \'iswc:css\'` (el alias) o por el modulo compartido `kit`.',
  'El `.ts` lleva la cabecera `// @contexto INDICE.md · <md del dominio>`.',
];

/** Quien vigila el dominio. */
const GUARDIANES = [
  '`agents/tests/governance/structure/four-files-contract.test.ts` — los cuatro archivos de cada componente.',
  '`tests/gobernanza/componentes-contrato.test.ts` — props, eventos y slots contra el `.json`.',
  '`agents/tests/governance/structure/no-dead-code.test.ts` — nada sin importador ni export sin consumidor.',
  '`agents/tests/governance/structure/index-md.test.ts` — cada tag tiene su md y el indice esta al dia.',
];

/** Guardianes que solo tocan a una categoria (el armazon de la demo compartida vive en layout/preview). */
const GUARDIANES_CATEGORY = {
  layout: ['`agents/tests/governance/components/shared-demo.test.ts` — la demo de una app se arma con el armazon del kit (`W-DEMO-01..04`).'],
  preview: ['`agents/tests/governance/components/shared-demo.test.ts` — la demo de una app se arma con el armazon del kit (`W-DEMO-01..04`).'],
};

/** Los componentes de una categoria, desde el manifest. */
function componentsOf(categoria) {
  const manifiesto = readFileSync(join(RAIZ, 'src', 'manifest.ts'), 'utf8');
  const out = [];
  for (const m of manifiesto.matchAll(/^.*\{ tag: '(iswc-[a-z0-9-]+)', title: '([^']*)', category: '([a-z0-9-]+)'.*$/gm)) {
    if (m[3] !== categoria) continue;
    // Los componentes de un PLUGIN viven en otro repo: su .md no esta en el kit (la fila la pone el plugin).
    if (m[0].includes('plugin:')) continue;
    out.push({ tag: m[1], titulo: m[2], nombre: m[1].replace(/^iswc-/, '') });
  }
  return out;
}

/** Escribe el README de una categoria. Devuelve true si cambio. */
function writeReadmeCategory(categoria) {
  const dir = join(RAIZ, 'src', 'components', categoria);
  if (!existsSync(dir)) return false;
  const componentes = componentsOf(categoria);
  const filas = componentes.map((c) => '| `' + c.tag + '` | ' + c.titulo + ' | [' + c.nombre + '.md](' + c.nombre + '.md) |');
  const text = [
    '# Componentes · ' + categoria,
    '',
    DESCRIPCIONES[categoria] ?? 'Componentes del kit.',
    '',
    '## Componentes',
    '',
    '<!-- generado:componentes -->',
    '| Tag | Título | Documento |',
    '|---|---|---|',
    ...filas,
    '<!-- /generado:componentes -->',
    '',
    '## Reglas del dominio',
    '',
    ...Rules.map((r) => '- ' + r),
    '',
    '## Guardianes',
    '',
    ...[...GUARDIANES, ...(GUARDIANES_CATEGORY[categoria] ?? [])].map((g) => '- ' + g),
    '',
    '## Documentos relacionados',
    '',
    '- [INDICE.md](../../../../INDICE.md) — el indice de todos los documentos del kit.',
    '- [agents/specs/constitution.md](../../../../agents/specs/constitution.md) — lo que no se negocia.',
    '',
  ].join('\n');
  const route = join(dir, 'README.md');
  const antes = existsSync(route) ? readFileSync(route, 'utf8') : '';
  if (antes === text) return false;
  writeFileSync(route, text, 'utf8');
  return true;
}

/** Escribe todos los README de categoria. */
export function writeReadmes() {
  const cats = readdirSync(join(RAIZ, 'src', 'components'), { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('_'))
    .map((e) => e.name);
  let n = 0;
  for (const c of cats) if (writeReadmeCategory(c)) n++;
  return n;
}

if (import.meta.main ?? (process.argv[1] && process.argv[1].endsWith('component-readmes.mjs'))) {
  const n = writeReadmes();
  console.log(n ? n + ' README de categoria escritos' : 'README de categoria al dia');
}
