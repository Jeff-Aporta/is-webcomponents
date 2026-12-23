// @contexto INDICE.md · agents/scripts/README.md
// sincronizar-ecosistema.mjs — escribe el bloque «Los md que cubre» en cada SKILL.md.
//
//   deno task skills:ecosistema
//
// El bloque sale de `agents/scripts/quality/ecosistema.json` (la misma fuente que usa INDICE.md): no se escribe
// a mano ni se duplica. Cada SKILL.md recibe entre `<!-- eco:inicio -->` y `<!-- eco:fin -->`:
//
//   ## Los md que cubre esta skill
//   - **En este repo**: [agents/specs/componentes.md](../../agents/specs/componentes.md) · ...
//   - **En el repo de ISWC Diagrams**: [agents/specs/README.md](https://raw.githubusercontent.com/...) · ...
//
// Los enlaces del repo son relativos a la carpeta de la skill (`../../`), los de otro repo son
// URLs (el md de otro repo no esta en este working tree). Es idempotente: correrlo dos veces da
// el mismo archivo.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bulletsMdOfSkill, readEcosistema } from './index-md.mjs';

const RAIZ = process.cwd();
const INICIO = '<!-- eco:inicio -->';
const FIN = '<!-- eco:fin -->';

/** Escribe el bloque entre los marcadores. Devuelve true si el archivo cambio. */
function writeBloque(route, lineas) {
  if (!existsSync(route)) return false;
  const antes = readFileSync(route, 'utf8');
  const bloque = [
    INICIO,
    '## Los md que cubre esta skill',
    '',
    'Que documentos hay que leer cuando el encargo es de este dominio. La lista sale de',
    '`agents/scripts/quality/ecosistema.json` (la misma fuente que el indice): no se escribe a mano.',
    '',
    ...lineas,
    FIN,
  ].join('\n');
  const re = new RegExp(INICIO + '[\\s\\S]*?' + FIN);
  const despues = re.test(antes)
    ? antes.replace(re, bloque)
    : antes.replace(/\s*$/, '\n') + '\n' + bloque + '\n';
  if (despues === antes) return false;
  writeFileSync(route, despues, 'utf8');
  return true;
}

/** El bloque del indice de skills: una fila por skill, sin repetir la lista entera. */
function bloqueIndexSkills(eco) {
  const lineas = [
    INICIO,
    '## Los md que cubre cada skill',
    '',
    'Cada skill dice que md cubre en su propio `SKILL.md` (bloque «Los md que cubre esta skill»).',
    'El mapa completo del ecosistema esta en [INDICE.md](../../INDICE.md) y su fuente de verdad es',
    '`agents/scripts/quality/ecosistema.json`.',
    '',
    '| Skill | Que cubre | Md que cubre |',
    '|---|---|---|',
  ];
  for (const [nombre, d] of Object.entries(eco.skills)) {
    const n = d.md.length;
    const extra = (d.mdExternos ?? []).reduce((a, e) => a + e.routes.length, 0);
    const fichas = d.componentes === 'todas' ? ' + las fichas de cada componente' : '';
    const partes = [];
    if (n) partes.push(n + ' del repo');
    if (extra) partes.push(extra + ' de otro repo');
    const donde = partes.length ? partes.join(' + ') : 'los md viven en el repo del proyecto';
    lineas.push('| `' + nombre + '` | ' + d.titulo + ' | [' + nombre + '/SKILL.md](' + nombre + '/SKILL.md) · ' + donde + fichas + ' |');
  }
  lineas.push(FIN);
  return lineas.join('\n');
}

const eco = readEcosistema();
if (!eco) {
  console.log('agents/scripts/quality/ecosistema.json no existe: nada que sincronizar');
} else {
  let cambios = 0;
  for (const nombre of Object.keys(eco.skills)) {
    const route = join(RAIZ, 'agents', 'skills', nombre, 'SKILL.md');
    const lineas = bulletsMdOfSkill(eco, nombre, '../../');
    if (writeBloque(route, lineas)) {
      cambios++;
      console.log('skill', nombre);
    }
  }
  // El indice de skills: que md cubre cada una (sin repetir la lista entera).
  const readme = join(RAIZ, 'agents', 'skills', 'README.md');
  if (existsSync(readme)) {
    const antes = readFileSync(readme, 'utf8');
    const re = new RegExp(INICIO + '[\\s\\S]*?' + FIN);
    const bloque = bloqueIndexSkills(eco);
    const despues = re.test(antes) ? antes.replace(re, bloque) : antes.replace(/\s*$/, '\n') + '\n' + bloque + '\n';
    if (despues !== antes) {
      writeFileSync(readme, despues, 'utf8');
      cambios++;
      console.log('agents/skills/README.md');
    }
  }
  console.log('bloques escritos: ' + cambios);
}
