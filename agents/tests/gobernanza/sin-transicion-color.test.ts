// @contexto INDICE.md · agents/tests/README.md
// sin-transicion-color.test.ts — candado del contraste por contexto: ningún .scss del kit anima propiedades de color
// (color, background*, border-*-color, fill, stroke, outline-color…) ni usa `transition: all`.
// Por qué: los colores del kit son relativos a tokens (`oklch(from var(--…))`, bg2font, color-mix). Con una transición
// sobre ellos Chrome deja pintado el valor ANTERIOR al cambiar tema, paleta, panda, color o hover (letra blanca sobre
// fondo claro tras alternar el modo). Se animan transform, opacity, box-shadow, filter y medidas; los colores cambian al instante.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });
const KIT = join(import.meta.dirname!, '..', '..', '..');
const COLOR = /^(all|color|background|background-color|border-color|border-(top|right|bottom|left)-color|fill|stroke|outline-color|text-decoration-color|caret-color|accent-color)$/;

function scss(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (n !== 'node_modules' && !n.startsWith('.')) scss(p, out); } else if (n.endsWith('.scss')) out.push(p);
  }
  return out;
}

function partes(v: string): string[] {
  const out: string[] = []; let d = 0, cur = '';
  for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out.map((x) => x.trim()).filter(Boolean);
}

test('ningún scss del kit anima propiedades de color', () => {
  const faltas: string[] = [];
  for (const f of scss(join(KIT, 'src'))) {
    const s = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const m of s.matchAll(/(?<![\w-])transition(-property)?\s*:\s*([^;{}]+);/g)) {
      for (const p of partes(m[2])) {
        const nombre = m[1] ? p : p.split(/\s+/)[0];
        if (COLOR.test(nombre)) faltas.push(`${relative(KIT, f)}: ${nombre}`);
      }
    }
  }
  assert.deepEqual(faltas, [], `transiciones de color (Chrome deja el color anterior pintado):\n${faltas.join('\n')}`);
});

export default lista();
