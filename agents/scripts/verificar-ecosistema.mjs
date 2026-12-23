// @contexto INDICE.md · agents/scripts/README.md
// verificar-ecosistema.mjs — comprueba que el mapa del ecosistema sigue siendo cierto.
//
//   deno task verificar:ecosistema
//
// El mapa vive en `agents/scripts/ecosistema.json` (fuente unica del indice y de las skills). Este
// script mira tres cosas:
//
//   V1 todo md que el mapa nombra en ESTE repo existe;
//   V2 todo md y demo que el mapa nombra en un repo HERMANO existe (si el checkout esta a mano);
//   V3 el indice y las skills estan sincronizados con el mapa (no hay md nuevo sin referencia).
//
// Salida: 0 ok · 1 error · 2 datos invalidos (el mapa no se puede leer). Imprime JSON con `--json`.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { bulletsMdDeSkill, contenidoIndice, leerEcosistema } from './indice-md.mjs';

const RAIZ = process.cwd();
const JSON_SALIDA = process.argv.includes('--json');

/**
 * La raiz del estudio (donde viven los repos hermanos), deducida de la carpeta del kit: el kit esta
 * en `<estudio>/transversales/iswc-full/base/is-webcomponents`, asi que el estudio es el abuelo del kit. Se puede forzar
 * con `RAIZ_ESTUDIO` (por si el kit vive en otro sitio).
 *
 * OJO: aqui NO se escribe ninguna ruta de maquina (`D:/...`, `/root/...`): el guardián `W-HERM-01`
 * prohibe que lo versionado nombre carpetas de trabajo. Las rutas son RELATIVAS a la raiz del estudio.
 */
const RAIZ_ESTUDIO = process.env.RAIZ_ESTUDIO || dirname(dirname(RAIZ));

/** Donde puede estar el checkout de cada repo hermano, RELATIVO a la raiz del estudio. */
const HERMANOS = {
  'iswc-data-kit': 'transversales/iswc-full/base/iswc-data-kit',
  'iswc-ui-kit': 'transversales/iswc-full/base/iswc-ui-kit',
  crm: 'projs/crm',
  cuestralo: 'projs/cuestralo',
  muestralo: 'transversales/muestralo-full/base/muestralo-cli',
};

const eco = leerEcosistema();
if (!eco) {
  console.error('agents/scripts/ecosistema.json no existe o no se puede leer');
  process.exit(2);
}

const errores = [];
const avisos = [];

// V1: los md del mapa que estan en este repo.
const enEsteRepo = [];
for (const d of Object.values(eco.skills)) {
  for (const m of d.md) enEsteRepo.push(m);
}
for (const r of Object.keys(eco.skillsPorComponente)) enEsteRepo.push(r);
for (const r of Object.values(eco.skillsPorCategoria)) enEsteRepo.push(r);
for (const g of [...eco.libs, ...eco.apps]) {
  if (g.skill) enEsteRepo.push(g.skill);
}
for (const m of enEsteRepo) {
  if (!existsSync(join(RAIZ, m))) errores.push('V1 · md del mapa que no existe en este repo: ' + m);
}

// V2: los md y demos de los repos hermanos (si el checkout esta a mano).
const proyectos = [...eco.libs, ...eco.apps];
for (const g of proyectos) {
  const rel = HERMANOS[g.id];
  const raiz = rel ? join(RAIZ_ESTUDIO, rel) : '';
  if (!rel || !existsSync(raiz)) {
    avisos.push('V2 · checkout no encontrado (no se comprueba): ' + g.id);
    continue;
  }
  for (const r of [...g.componentes, ...g.md, ...g.demos]) {
    if (!existsSync(join(raiz, r))) errores.push('V2 · ' + g.id + ': no existe ' + r + ' (' + rel + ')');
  }
}

// V3: el indice y las skills estan sincronizados con el mapa.
const indice = readFileSync(join(RAIZ, 'INDICE.md'), 'utf8');
for (const nombre of Object.keys(eco.skills)) {
  const skill = join(RAIZ, 'agents', 'skills', nombre, 'SKILL.md');
  if (!existsSync(skill)) {
    errores.push('V3 · falta la skill: agents/skills/' + nombre + '/SKILL.md');
    continue;
  }
  const texto = readFileSync(skill, 'utf8');
  if (!texto.includes('<!-- eco:inicio -->')) {
    errores.push('V3 · la skill no tiene el bloque del mapa: agents/skills/' + nombre + '/SKILL.md');
    continue;
  }
  const esperadas = bulletsMdDeSkill(eco, nombre, '../../');
  for (const l of esperadas) {
    if (!texto.includes(l)) errores.push('V3 · agents/skills/' + nombre + '/SKILL.md no coincide con el mapa');
  }
}
if (!indice.includes('## Mapa del ecosistema')) {
  errores.push('V3 · INDICE.md no tiene el mapa del ecosistema (falta `deno task indice`)');
}
if (!indice.includes('## Librerias del ecosistema (LIB)')) {
  errores.push('V3 · INDICE.md no tiene la seccion de libs (falta `deno task indice`)');
}
if (!indice.includes('## Aplicaciones del ecosistema (APP)')) {
  errores.push('V3 · INDICE.md no tiene la seccion de apps (falta `deno task indice`)');
}

// El indice tiene que estar al dia: se compara con lo que el generador produciria.
if (contenidoIndice() !== indice) {
  errores.push('V3 · INDICE.md esta viejo (falta `deno task indice`)');
}

const resumen = { ok: errores.length === 0, errores, avisos };
if (JSON_SALIDA) {
  console.log(JSON.stringify(resumen, null, 2));
} else {
  for (const a of avisos) console.log('aviso: ' + a);
  if (errores.length) {
    for (const e of errores) console.error('error: ' + e);
    console.error('verificar-ecosistema: FAIL — ' + errores.length + ' problema(s)');
  } else {
    console.log('verificar-ecosistema: OK — el mapa es cierto (' + enEsteRepo.length + ' md del repo, ' + proyectos.length + ' proyectos)');
  }
}
process.exit(errores.length ? 1 : 0);
