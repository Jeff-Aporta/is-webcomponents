#!/usr/bin/env -S deno run -A
// @contexto INDICE.md · agents/scripts/README.md
/**
 * movimiento-reducido.mjs — con `prefers-reduced-motion: reduce`, ningún efecto decorativo anima
 * (agents/specs/diseno.md §4). Audita el SCSS de `src/` de cualquier repo ISWC (kit, plugin o app): cada hoja
 * que declara una animación (`animation:` distinta de `none`) trae también su bloque
 * `@media (prefers-reduced-motion: reduce)` que la apaga, la deja quieta o (un indicador de estado) la frena, o
 * la declara solo dentro de `@media (prefers-reduced-motion: no-preference)`.
 *
 * Fuera: las copias vendorizadas (`vendor/`), que se arreglan en su repo de origen.
 *
 * Uso: deno run -A agents/scripts/movimiento-reducido.mjs <raiz> [--json]
 * Salida: 0 todo respeta · 1 hay hojas sin bloque · 2 la raíz no tiene src/
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

/** Hojas SCSS bajo `dir` (sin vendor, node_modules ni cachés). */
function scss(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (!/^(node_modules|vendor|\.cache|\.tmp-scss|dist)$/.test(e)) out.push(...scss(p));
    } else if (e.endsWith('.scss')) out.push(p);
  }
  return out;
}

/** Quita los comentarios (conserva los saltos de línea). */
const sinComentarios = (t) =>
  t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));

/** ¿La hoja anima algo y no dice qué pasa con reducción de movimiento? Devuelve la primera línea que anima. */
export function sinReduccion(texto) {
  const limpio = sinComentarios(texto);
  if (/prefers-reduced-motion\s*:\s*(reduce|no-preference)/.test(limpio)) return null;
  const lineas = limpio.split('\n');
  for (let i = 0; i < lineas.length; i++) {
    const m = lineas[i].match(/(?:^|[\s;{])animation(?:-name)?\s*:\s*([^;}]+)/);
    if (m && !/^\s*(none|inherit|initial|unset)\s*(!important)?\s*$/.test(m[1])) return i + 1;
  }
  return null;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const raiz = args.find((a) => !a.startsWith('--')) ?? '.';
  const json = args.includes('--json');
  if (!existsSync(join(raiz, 'src'))) {
    console.log(json ? JSON.stringify({ raiz, error: 'sin src/' }) : `${raiz}: no tiene src/`);
    process.exit(2);
  }
  const pendientes = [];
  for (const f of scss(join(raiz, 'src'))) {
    const linea = sinReduccion(readFileSync(f, 'utf8'));
    if (linea) pendientes.push(`${relative(raiz, f).replaceAll('\\', '/')}:${linea}`);
  }
  if (json) console.log(JSON.stringify({ raiz, pendientes }));
  else console.log(pendientes.length ? `${pendientes.join('\n')}\nsin reducción de movimiento: ${pendientes.length}` : 'todas las animaciones respetan la reducción de movimiento');
  process.exit(pendientes.length ? 1 : 0);
}
