// @contexto INDICE.md · tests/gobernanza/README.md
// tests/gobernanza/specs-sdd-carpeta.test.ts
//
// Meta-guardián: estructura de agents/specs/ SDD (mapa, enlaces, dominios citados).
// Layout-agnóstico: admite dominios como carpeta (`<dominio>/spec.md`) o como archivo
// plano en la raíz (`specs/<dominio>.md`).
//
// Alineado con el guardián canónico tests/gobernanza/specs-sdd.test.ts (E1–E4) y con
// agents/specs/plantillas/ + agents/specs/README.md («carpeta nueva bajo agents/specs/ si el dominio no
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
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import { destinosDe, enlazaA, enlaces, normaliza } from '../_shared/enlaces.ts';
import type { Enlace } from '../_shared/schemas/compartido.schemas.js';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('gobernanza/specs-sdd-carpeta', async () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const SPECS = join(root, 'agents', 'specs');
  const TESTS = join(root, 'tests');

/** La linea del texto que contiene la posicion `pos`. */
function lineaDe(texto: string, pos: number): string {
  const antes = texto.slice(0, pos);
  const i = antes.lastIndexOf('\n');
  const j = texto.indexOf('\n', pos);
  return texto.slice(i + 1, j === -1 ? texto.length : j);
}
  const failures = [];

  /**
   * Tests que vivían en el kit y se fueron a la LIB `iswc-ui` con los dominios de interfaz
   * (protocolo 17): las specs los siguen citando (el contrato sigue vigente), pero el fichero
   * ya no está en este repo: lo lleva la LIB, que los corre en su propia gate.
   */
  const TESTS_DE_LIBS = new Set([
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
  
  // Los guardianes viven en tests/<carpeta>/ (antes src/utils/health/<sub>/). Buscar por basename.
  function locateTest(name: string): string | null {
    const buscar = (dir: string): string | null => {
      for (const e of readdirSync(dir)) {
        const p = join(dir, e);
        if (statSync(p).isDirectory()) {
          const r = buscar(p);
          if (r) return r;
        }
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
    'plantillas/spec.template.md',
    'plantillas/tasks.template.md',
  ];
  
  const ENLACE_RE = /\[[^\]]*\]\(([^)\s]+)\)/g;
  
  function archivosMd(dir: string): string[] {
    const salida = [];
    for (const nombre of readdirSync(dir)) {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) salida.push(...archivosMd(ruta));
      else if (nombre.endsWith('.md')) salida.push(ruta);
    }
    return salida;
  }
  
  for (const rel of OBLIGATORIOS) {
    if (!existsSync(join(SPECS, rel))) failures.push(`falta agents/specs/${rel}`);
  }
  
  const sueltos = readdirSync(SPECS).filter((n) => n.startsWith('spec-') && n.endsWith('.md'));
  if (sueltos.length) failures.push(`spec-*.md sueltos en agents/specs/: ${sueltos.join(', ')}`);
  
  for (const archivo of archivosMd(SPECS)) {
    const rel = relative(SPECS, archivo);
    if (rel.split(/[\\/]/)[0] === 'plantillas') continue;
    const texto = readFileSync(archivo, 'utf8');
    for (const m of texto.matchAll(ENLACE_RE)) {
      const destino = m[1].split('#')[0];
      if (!destino || /^(https?:|mailto:)/.test(destino)) continue;
      const absoluto = resolve(dirname(archivo), destino);
      if (!existsSync(absoluto)) failures.push(`${rel} → enlace roto: ${destino}`);
    }
  }
  
  // Dominios: carpeta con spec.md, o MD plano de la raíz que no sea estructural.
  const ESTRUCTURALES = new Set([
    'README.md', 'flujo-sdd.md', 'constitution.md', 'constraints.md', 'adr.md', 'lessons.md', 'plantillas',
  ]);
  const readmePath = join(SPECS, 'README.md');
  const readme = readFileSync(readmePath, 'utf8');
  // Capa de cada doc según el mapa del README: `| Spec | [x.md](x.md) | … |` o su
  // equivalente en wikilink (`| Spec | [[…/x|x]] | … |`). Se mira el DESTINO del enlace,
  // no su forma: el mapa puede usar cualquiera de las dos.
  const capaDe = new Map();
  for (const linea of readme.split('\n')) {
    // La primera celda es la capa. El resto de la linea lleva los enlaces: se toma el
    // PRIMERO (la columna del destino). El wikilink usa `|` como separador, igual que la
    // tabla, asi que la celda de la capa se corta en su primer `|` y el destino se busca
    // entre los enlaces del resto.
    const fila = /^\|\s*([^|]+?)\s*\|/.exec(linea);
    if (!fila) continue;
    const capa = fila[1].trim();
    const primero = enlaces(linea.slice(fila[0].length))[0];
    if (!primero) continue;
    const nombre = nombreEnSpecs(primero);
    if (nombre) capaDe.set(nombre, capa);
  }
  // El nombre (dentro de agents/specs/) del doc al que apunta un enlace del mapa. Admite el
  // enlace relativo (`[cdn.md](cdn.md)`) y el wikilink (`[[…/specs/cdn|cdn]]`, con o sin
  // el prefijo del proyecto delante).
  function nombreEnSpecs(e: Enlace): string | null {
    for (const destino of destinosDe(e)) {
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
      const capa = capaDe.get(n);
      if (!capa) failures.push(`README no enlaza ${n}`);
      else if (capa === 'Spec') dominios.push(n);
    }
  }
  
  if (dominios.length === 0) failures.push('ningún dominio de spec bajo agents/specs/');
  
  for (const d of dominios) {
    // Que el mapa apunte a este spec (con enlace relativo o con wikilink).
    if (!enlazaA(readme, readmePath, root, `agents/specs/${d}`)) failures.push(`README no enlaza ${d}`);
    const spec = readFileSync(join(SPECS, ...d.split('/')), 'utf8');
    const citados = [
      ...spec.matchAll(/`tests\/(?:[a-z0-9-]+\/)*([a-z0-9-]+\.test\.[a-z]+)`/gi),
      ...spec.matchAll(/`src\/utils\/health\/(?:meta|diagrams|domain|e2e)\/([a-z0-9-]+\.test\.[a-z]+)`/gi),
    ]
      // Una cita en una linea anotada como del plugin de diagramas (`iswc-diagrams`) no vive en
      // este kit: el guardián de ese repo es el que la corre.
      .filter((m) => !lineaDe(spec, m.index).includes('(plugin'))
      .map((m) => m[1]);
    if (citados.length === 0) {
      failures.push(`${d} no cita ningún tests/**/*.test.ts`);
      continue;
    }
    for (const file of citados) {
      if (TESTS_DE_LIBS.has(file)) continue;
      if (!locateTest(file)) failures.push(`${d} cita ${file} inexistente en tests/`);
    }
  }
  
  if (failures.length) {
    console.error(`specs-sdd-carpeta.test.ts: FAIL — ${failures.length}\n`);
    for (const f of failures) console.error(`  - ${f}`);
    const salida = 1;
    if (salida) throw new Error(`salida ${salida}`);
    return;
  }
  
  console.log(
    `specs-sdd-carpeta.test.ts: PASS — ${OBLIGATORIOS.length} obligatorios, ${dominios.length} dominios, enlaces OK`,
  );
  return;
});

export default lista();
