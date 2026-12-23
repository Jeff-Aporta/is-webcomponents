// @contexto INDICE.md · agents/tests/README.md
// agents/tests/governance/structure/sdd-specs-folder.test.ts
//
// Meta-guardián: estructura de agents/specs/ SDD (mapa, enlaces, dominios citados).
// Layout-agnóstico: admite dominios como carpeta (`<dominio>/spec.md`) o como archivo
// plano en la raíz (`specs/<dominio>.md`).
//
// Alineado con el guardián canónico agents/tests/governance/structure/specs-sdd.test.ts (E1–E4) y con
// agents/specs/templates/ + agents/specs/README.md («carpeta nueva bajo agents/specs/ si el dominio no
// existe»): una carpeta `<dominio>/spec.md` con un único archivo ES válida
// (agents/specs/app-shell/, diagramas/, herramientas/). Antes este archivo la prohibía y
// contradecía al canónico; esa regla se quitó. Lo que añade sobre el canónico: los
// MD planos de la raíz que el mapa del README marca como «Spec» también son dominios
// (enlazados y con guardián citado). Los «Plan»/«Reporte» (iswc-refactor-*.md) son
// documentos de proceso, no dominios: no se les exige guardián.
// Uso: node tests/specs-sdd.test.ts

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';
import { destinationsOf, enlazaA, enlaces, normaliza } from '../../_shared/enlaces.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

test('gobernanza/specs-sdd-carpeta', async () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const SPECS = join(root, 'agents', 'specs');
  const TESTS = join(root, 'agents', 'tests');

/** La linea del texto que contiene la posicion `pos`. */
function lineaOf(text, pos) {
  const antes = text.slice(0, pos);
  const i = antes.lastIndexOf('\n');
  const j = text.indexOf('\n', pos);
  return text.slice(i + 1, j === -1 ? text.length : j);
}
  const failures = [];

  /**
   * Tests que vivían en el kit y se fueron a la LIB `iswc-ui` con los dominios de interfaz
   * (protocolo 17): las specs los siguen citando (el contrato sigue vigente), pero el fichero
   * ya no está en este repo: lo lleva la LIB, que los corre en su propia gate.
   */
  const TESTS_OF_LIBS = new Set([
    'app-shell.test.ts',
    'textos-f8.test.ts',
    'overlays-f8.test.ts',
    'a11y-axe.test.ts',
    'code-theme-native.test.ts',
    'gallery-sources-meta.test.ts',
    'button-events.test.ts',
    'button-color-appearance.test.ts',
    'em-scale-font-inherit.test.ts',
    'preview-controller.test.ts',
    'url-nav.test.ts',
    'gallery-boot.test.ts',
  ]);
  
  // Los guardianes viven en agents/tests/<carpeta>/ (antes src/utils/health/<sub>/). Buscar por basename.
  function locateTest(name) {
    const buscar = (dir) => {
      for (const e of readdirSync(dir)) {
        const p = join(dir, e);
        if (statSync(p).isDirectory()) { const r = buscar(p); if (r) return r; }
        else if (e === name) return p;
      }
      return null;
    };
    return buscar(TESTS);
  }
  
  const OBLIGATORIOS = [
    'README.md',
    'flujo-sdd.md',
    'constitution.md',
    'constraints.md',
    'adr.md',
    'lessons.md',
    'templates/spec.template.md',
    'templates/tasks.template.md',
  ];
  
  const ENLACE_RE = /\[[^\]]*\]\(([^)\s]+)\)/g;
  
  function filesMd(dir) {
    const salida = [];
    for (const nombre of readdirSync(dir)) {
      const route = join(dir, nombre);
      if (statSync(route).isDirectory()) salida.push(...filesMd(route));
      else if (nombre.endsWith('.md')) salida.push(route);
    }
    return salida;
  }
  
  for (const rel of OBLIGATORIOS) {
    if (!existsSync(join(SPECS, rel))) failures.push(`falta agents/specs/${rel}`);
  }
  
  const sueltos = readdirSync(SPECS).filter((n) => n.startsWith('spec-') && n.endsWith('.md'));
  if (sueltos.length) failures.push(`spec-*.md sueltos en agents/specs/: ${sueltos.join(', ')}`);
  
  for (const archivo of filesMd(SPECS)) {
    const rel = relative(SPECS, archivo);
    if (rel.split(/[\\/]/)[0] === 'templates') continue;
    const text = readFileSync(archivo, 'utf8');
    for (const m of text.matchAll(ENLACE_RE)) {
      const destino = m[1].split('#')[0];
      if (!destino || /^(https?:|mailto:)/.test(destino)) continue;
      const absoluto = resolve(dirname(archivo), destino);
      if (!existsSync(absoluto)) failures.push(`${rel} → enlace roto: ${destino}`);
    }
  }
  
  // Dominios: carpeta con spec.md, o MD plano de la raíz que no sea estructural.
  const ESTRUCTURALES = new Set([
    'README.md', 'flujo-sdd.md', 'constitution.md', 'constraints.md', 'adr.md', 'lessons.md', 'templates',
  ]);
  const readmePath = join(SPECS, 'README.md');
  const readme = readFileSync(readmePath, 'utf8');
  // Capa de cada doc según el mapa del README: `| Spec | [x.md](x.md) | … |` o su
  // equivalente en wikilink (`| Spec | [[…/x|x]] | … |`). Se mira el DESTINO del enlace,
  // no su forma: el mapa puede usar cualquiera de las dos.
  const layerOf = new Map();
  for (const linea of readme.split('\n')) {
    // La primera celda es la capa. El resto de la linea lleva los enlaces: se toma el
    // PRIMERO (la columna del destino). El wikilink usa `|` como separador, igual que la
    // tabla, asi que la celda de la capa se corta en su primer `|` y el destino se busca
    // entre los enlaces del resto.
    const fila = /^\|\s*([^|]+?)\s*\|/.exec(linea);
    if (!fila) continue;
    const layer = fila[1].trim();
    const primero = enlaces(linea.slice(fila[0].length))[0];
    if (!primero) continue;
    const nombre = nameInSpecs(primero);
    if (nombre) layerOf.set(nombre, layer);
  }
  // El nombre (dentro de agents/specs/) del doc al que apunta un enlace del mapa. Admite el
  // enlace relativo (`[cdn.md](cdn.md)`) y el wikilink (`[[…/specs/cdn|cdn]]`, con o sin
  // el prefijo del proyecto delante).
  function nameInSpecs(e) {
    for (const destino of destinationsOf(e)) {
      const rel = normaliza(destino, readmePath, root, e.forma);
      if (rel && rel.startsWith('agents/specs/')) {
        const dentro = rel.slice('agents/specs/'.length);
        if (dentro.endsWith('/spec')) return dentro.slice(0, -'/spec'.length) + '/spec.md';
        return dentro.endsWith('.md') ? dentro : dentro + '.md';
      }
      if (e.forma === 'wikilink' && !destino.includes('/')) {
        const cand = `agents/specs/${destino}.md`;
        if (existsSync(join(root, cand))) return destino + '.md';
      }
    }
    return null;
  }
  const dominios = [];
  for (const n of readdirSync(SPECS)) {
    const p = join(SPECS, n);
    if (statSync(p).isDirectory() && existsSync(join(p, 'spec.md'))) dominios.push(`${n}/spec.md`);
    else if (n.endsWith('.md') && !ESTRUCTURALES.has(n)) {
      const layer = layerOf.get(n);
      if (!layer) failures.push(`README no enlaza ${n}`);
      else if (layer === 'Spec') dominios.push(n);
    }
  }
  
  if (dominios.length === 0) failures.push('ningún dominio de spec bajo agents/specs/');
  
  for (const d of dominios) {
    // Que el mapa apunte a este spec (con enlace relativo o con wikilink).
    if (!enlazaA(readme, readmePath, root, `agents/specs/${d}`)) failures.push(`README no enlaza ${d}`);
    const spec = readFileSync(join(SPECS, ...d.split('/')), 'utf8');
    const citados = [
      ...spec.matchAll(/`(?:agents\/)?tests\/(?:[a-z0-9-]+\/)*([a-z0-9-]+\.test\.[a-z]+)`/gi),
      ...spec.matchAll(/`src\/utils\/health\/(?:meta|diagrams|domain|e2e)\/([a-z0-9-]+\.test\.[a-z]+)`/gi),
    ]
      // Una cita en una linea anotada como del plugin de diagramas (`iswc-diagrams`) no vive en
      // este kit: el guardián de ese repo es el que la corre.
      .filter((m) => !lineaOf(spec, m.index).includes('(plugin'))
      .map((m) => m[1]);
    if (citados.length === 0) {
      failures.push(`${d} no cita ningún agents/tests/**/*.test.ts`);
      continue;
    }
    for (const file of citados) {
      if (TESTS_OF_LIBS.has(file)) continue;
      if (!locateTest(file)) failures.push(`${d} cita ${file} inexistente en agents/tests/`);
    }
  }
  
  if (failures.length) {
    console.error(`sdd-specs-folder.test.ts: FAIL — ${failures.length}\n`);
    for (const f of failures) console.error(`  - ${f}`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  
  console.log(
    `sdd-specs-folder.test.ts: PASS — ${OBLIGATORIOS.length} obligatorios, ${dominios.length} dominios, enlaces OK`,
  );
  return;
});

export default list();
