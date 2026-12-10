// @contexto INDICE.md · agents/tests/README.md
// agentes-largo.test.ts — AGENTS.md es el indice corto, no el manual.
//
// El detalle vive en los documentos de dominio (agents/specs/). Este guardian vigila que
// AGENTS.md se mantenga corto, que sus enlaces existan y que nadie cite secciones
// suyas que ya no esten (las secciones se movieron al spec de su dominio).

import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { enlazaA } from '../_shared/enlaces.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const RAIZ = dirname(dirname(dirname(here)));
const LIMITE = 160;

/** Los .md de una carpeta, con su ruta relativa al repo. */
function mdsDe(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '.audit' || e.name === 'node_modules') continue;
      mdsDe(p, out);
    } else if (e.name.endsWith('.md')) {
      out.push(p.slice(RAIZ.length + 1).replaceAll('\\', '/'));
    }
  }
  return out;
}

test('gobernanza/agentes-largo: A1 AGENTS.md cabe en el limite de lineas', () => {
  const rel = join(RAIZ, 'AGENTS.md');
  assert.ok(existsSync(rel), 'falta AGENTS.md');
  // El indice maestro lo genera la herramienta (migrar-agents.mjs) y su tamano es variable por norma:
  // el limite de lineas es del TEXTO escrito a mano (el cerebro que lee el agente).
  const texto = readFileSync(rel, 'utf8');
  const generado = texto.match(/<!-- INICIO [\s\S]*?<!-- FIN \u00cdNDICE GENERADO POR migrar-agents\.mjs -->/);
  const lineas = (generado ? texto.replace(generado[0], '') : texto).split(/\r?\n/).length;
  assert.ok(lineas <= LIMITE, `AGENTS.md tiene ${lineas} lineas (limite ${LIMITE})`);
  assert.ok(lineas >= 40, `AGENTS.md tiene ${lineas} lineas: quedo vacio`);
});

test('gobernanza/agentes-largo: A2 los enlaces de AGENTS.md existen', () => {
  const texto = readFileSync(join(RAIZ, 'AGENTS.md'), 'utf8');
  const rotos: string[] = [];
  for (const m of texto.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const destino = m[1]!;
    if (/^(https?:|mailto:|#)/.test(destino)) continue;
    const limpio = destino.split('#')[0]!;
    if (!limpio) continue;
    if (!existsSync(resolve(RAIZ, limpio))) rotos.push(destino);
  }
  assert.deepEqual(rotos, [], `enlaces rotos:\n${rotos.join('\n')}`);
});

test('gobernanza/agentes-largo: A3 AGENTS.md lleva a los documentos clave', () => {
  const path = join(RAIZ, 'AGENTS.md');
  const texto = readFileSync(path, 'utf8');
  for (const doc of [
    'agents/specs/constitution.md',
    'agents/specs/constraints.md',
    'agents/specs/lessons.md',
    'agents/specs/testing.md',
    'agents/specs/repo/spec.md',
  ]) {
    // Se vigila el DESTINO del enlace, no su forma (relativo o wikilink).
    assert.ok(enlazaA(texto, path, RAIZ, doc), `AGENTS.md no enlaza ${doc}`);
  }
});

test('gobernanza/agentes-largo: A4 el dominio repo esta en el mapa de specs', () => {
  const spec = join(RAIZ, 'agents', 'specs', 'repo', 'spec.md');
  assert.ok(existsSync(spec), 'falta agents/specs/repo/spec.md');
  const mapaPath = join(RAIZ, 'agents', 'specs', 'README.md');
  const mapa = readFileSync(mapaPath, 'utf8');
  assert.ok(enlazaA(mapa, mapaPath, RAIZ, 'agents/specs/repo/spec.md'), 'agents/specs/README.md no lista el dominio repo');
});

test('gobernanza/agentes-largo: A5 nadie cita secciones de AGENTS.md', () => {
  const citas: string[] = [];
  for (const dir of ['agents/skills', 'agents/specs', 'src', 'agents/tests']) {
    for (const rel of mdsDe(join(RAIZ, dir))) {
      const texto = readFileSync(join(RAIZ, rel), 'utf8');
      if (/AGENTS\.md\s*§/.test(texto)) citas.push(rel);
    }
  }
  assert.deepEqual(citas, [], `referencias a secciones de AGENTS.md:\n${citas.join('\n')}`);
});

test('gobernanza/agentes-largo: A6 el detalle vive en agents/specs/', () => {
  // Lo que se movio fuera de AGENTS.md tiene que estar en un spec (no se pierde).
  const esperado: [string, string][] = [
    ['R2 Estructura', 'agents/specs/repo/spec.md'],
    ['R3 Comandos', 'agents/specs/repo/spec.md'],
    ['R5 Capas de composicion', 'agents/specs/repo/spec.md'],
    ['S-I6', 'agents/specs/iconos.md'],
    ['Entorno: PowerShell', 'agents/specs/lessons.md'],
    ['S-T8', 'agents/specs/testing.md'],
  ];
  const rotos: string[] = [];
  for (const [que, donde] of esperado) {
    const texto = readFileSync(join(RAIZ, donde), 'utf8').toLowerCase();
    if (!texto.includes(que.toLowerCase())) rotos.push(`${que} -> ${donde}`);
  }
  assert.deepEqual(rotos, [], `contenido movido que no aparece:\n${rotos.join('\n')}`);
});

export default lista();
