#!/usr/bin/env node
// @contexto INDICE.md · agents/scripts/README.md
// @ts-check
/**
 * Chequeo de las REGLAS DE FORMATO del autor (11-dic-2026), las tres primeras, que son las
 * obligatorias para TODO el código del ecosistema (`ts`, `js`, `mjs`):
 *
 *   1. `una-sentencia-por-linea` — una línea, una sentencia (la más importante).
 *   2. `un-type-por-linea` — un tipo por línea: cada declaración de tipo en su propia línea
 *      (y un tipo no se reparte en varias líneas).
 *   3. `type-en-vez-de-interface` — `type`, nunca `interface`.
 *
 * Fuente de las reglas: `ESTANDARES-FORMATO.md` (repo `dsh-agentes`). Sin dependencias: solo Node.
 *
 * Uso:
 *   node check-formato.mjs                       # barre la carpeta de trabajo actual
 *   node check-formato.mjs --raiz /root/work
 *   node check-formato.mjs --repo /root/work/projs/crm
 *   node check-formato.mjs --json
 *   node check-formato.mjs --salida informe.md   # escribe el informe (markdown)
 *
 * Salida: 0 si no hay violaciones; 1 si hay alguna. Cada violation se reporta como
 * `archivo:línea` (con la regla y el detalle).
 *
 * Como librería (lo usan las pruebas de cada repo):
 *   import { analizarRepo, analizarArchivo } from "./herramientas/check-formato.mjs";
 */

import { readdirSync, readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ES_MODULO = !process.argv[1] || fileURLToPath(import.meta.url) !== process.argv[1];

/** Carpetas que no se barren: código ajeno (vendor, node_modules, artefactos). */
const SALTAR = new Set([
  'node_modules', '.git', 'dist', 'vendor', 'build', 'coverage', '.deno', '.tmp',
  '_cuarentena-2026-12-05', 'WT', '_apartados', 'out', '.cache',
]);

/** Extensiones que se barren. */
const EXTENSIONES = new Set(['.ts', '.tsx', '.mts', '.js', '.mjs', '.cjs']);

/**
 * Carpetas con punto inicial que SÍ tienen código versionado de este repo.
 *
 * Por defecto el detector se salta toda carpeta que empieza por punto (`.git`, `.tmp`,
 * caches de herramientas). En este repo el motor de auditoría vive en
 * `agents/tests/.audit/` y es código versionado: sin esta lista, 25 ficheros del repo
 * quedaban SIN vigilar (y con 7 violaciones dentro).
 */
const PUNTO_CON_CODIGO = new Set(['.audit']);

/**
 * Quita de una línea lo que no es código (comentarios y cadenas), para que los detectores
 * no se-tripen con un `;` dentro de un texto.
 *
 * @param {string} linea
 * @returns {string} La línea con los comentarios y las cadenas enmascarados (misma longitud).
 */
const REGEX_PERMITIDA_ANTES = new Set(['(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '+', '-', '*', '%', '^', '~', '>', '<', '`']);
const PALABRAS_ANTES_DE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void', 'instanceof', 'else', 'do', 'await', 'yield', 'throw']);

/**
 * ¿Hay una `/` que CIERRE un regex en el resto de la línea? Sin ella, el `/` de una
 * división (`size / 2`) se tomaba por el inicio de un regex y enmascaraba el resto
 * de la línea (y hasta la siguiente línea): falsos positivos de sobra.
 *
 * @param {string} linea
 * @param {number} desde - Índice del `/` que abre el regex.
 * @returns {boolean}
 */
function cierraRegex(linea, desde) {
  let cita = '';
  for (let k = desde + 1; k < linea.length; k++) {
    const c = linea[k];
    if (cita) {
      if (c === cita) cita = '';
      continue;
    }
    if (c === '\\') {
      k++;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      cita = c;
      continue;
    }
    if (c === '/') return true;
  }
  return false;
}

/**
 * Un marco del enmascarado: en qué está la línea ahora mismo.
 * @typedef {{tipo: 'codigo'|'cadena'|'plantilla'|'interp'|'bloque', cita?: string, depth?: number}} Marco
 */

/**
 * Enmascara una línea. El estado se mantiene entre líneas (un comentario de bloque, una
 * plantilla o un regex pueden cruzar líneas).
 *
 * Las PLANTILLAS ANIDADAS se respetan: dentro de `${ … }` el enmascarado vuelve a
 * leer código (con sus cadenas y sus plantillas), y solo al cerrarse la interpolación
 * se vuelve a la plantilla. Sin esto, un `` `… ${x(`…`)} …` `` se rompía y las
 * reglas veían código donde solo hay texto.
 *
 * @param {string} linea - La línea original.
 * @param {{pila: Marco[]}} estado - El estado que viene de la línea anterior.
 * @returns {string} La línea enmascarada (MISMA longitud que la original).
 */
function enmascararLinea(linea, estado) {
  let out = '';
  let i = 0;
  /** @type {string} */
  let ultimoChar = '';
  /** @type {string} */
  let ultimaPalabra = '';
  const apoda = (/** @type {string} */ c) => {
    if (/[A-Za-z0-9_$]/.test(c)) ultimaPalabra += c;
    else ultimaPalabra = '';
    if (c !== ' ' && c !== '\t') ultimoChar = c;
  };
  const pila = estado.pila;
  while (i < linea.length) {
    const c = linea[i];
    const s = linea[i + 1];
    const marco = pila[pila.length - 1];
    const tipo = marco ? marco.tipo : 'codigo';
    // 1) Dentro de una cadena (o interpolación) que cruza líneas.
    if (tipo === 'cadena') {
      if (c === '\\') {
        out += '  ';
        i += 2;
        continue;
      }
      if (c === marco.cita) {
        out += ' ';
        i++;
        pila.pop();
        apoda(c);
        continue;
      }
      out += ' ';
      i++;
      continue;
    }
    // 2) Dentro de una plantilla.
    if (tipo === 'plantilla') {
      if (c === '\\') {
        out += '  ';
        i += 2;
        continue;
      }
      if (c === '`') {
        out += ' ';
        i++;
        pila.pop();
        apoda(c);
        continue;
      }
      if (c === '$' && s === '{') {
        out += '  ';
        i += 2;
        pila.push({ tipo: 'interp', depth: 0 });
        continue;
      }
      out += ' ';
      i++;
      continue;
    }
    // 3) Dentro de una interpolación `${ … }`: código normal (con sus cadenas).
    if (tipo === 'interp') {
      if (c === '{') {
        marco.depth = (marco.depth ?? 0) + 1;
        out += c;
        apoda(c);
        i++;
        continue;
      }
      if (c === '}') {
        if ((marco.depth ?? 0) === 0) {
          out += ' ';
          i++;
          pila.pop();
          continue;
        }
        marco.depth = (marco.depth ?? 0) - 1;
        out += c;
        apoda(c);
        i++;
        continue;
      }
      if (c === '"' || c === "'") {
        out += ' ';
        i++;
        pila.push({ tipo: 'cadena', cita: c });
        continue;
      }
      if (c === '`') {
        out += ' ';
        i++;
        pila.push({ tipo: 'plantilla' });
        continue;
      }
      if (c === '/' && s === '/') {
        out += ' '.repeat(linea.length - i);
        break;
      }
      if (c === '/' && s === '*') {
        out += '  ';
        i += 2;
        pila.push({ tipo: 'bloque' });
        continue;
      }
      if (c === '/' && (ultimoChar === '' || REGEX_PERMITIDA_ANTES.has(ultimoChar) || PALABRAS_ANTES_DE_REGEX.has(ultimaPalabra)) ) {
        out += ' ';
        i++;
        let cerrado = false;
        while (i < linea.length) {
          const rc = linea[i];
          if (rc === '\\') {
            out += '  ';
            i += 2;
            continue;
          }
          if (rc === '/') {
            out += ' ';
            i++;
            cerrado = true;
            break;
          }
          if (rc === '[') {
            out += ' ';
            i++;
            while (i < linea.length && linea[i] !== ']') {
              if (linea[i] === '\\') {
                out += '  ';
                i += 2;
                continue;
              }
              out += ' ';
              i++;
            }
            if (i < linea.length) {
              out += ' ';
              i++;
            }
            continue;
          }
          out += ' ';
          i++;
        }
        if (!cerrado) pila.push({ tipo: 'cadena', cita: '/' });
        apoda('/');
        continue;
      }
      out += c;
      apoda(c);
      i++;
      continue;
    }
    // 4) Dentro de un comentario de bloque.
    if (tipo === 'bloque') {
      if (c === '*' && s === '/') {
        out += '  ';
        i += 2;
        pila.pop();
        continue;
      }
      out += ' ';
      i++;
      continue;
    }
    // 5) Comentario de línea: el resto de la línea es comentario.
    if (c === '/' && s === '/') {
      out += ' '.repeat(linea.length - i);
      break;
    }
    // 6) Comentario de bloque.
    if (c === '/' && s === '*') {
      out += '  ';
      i += 2;
      pila.push({ tipo: 'bloque' });
      continue;
    }
    // 7) Expresión regular: hasta la `/` que la cierra (salvo escapes).
    if (c === '/' && (ultimoChar === '' || REGEX_PERMITIDA_ANTES.has(ultimoChar) || PALABRAS_ANTES_DE_REGEX.has(ultimaPalabra)) ) {
      out += ' ';
      i++;
      let cerrado = false;
      while (i < linea.length) {
        const rc = linea[i];
        if (rc === '\\') {
          out += '  ';
          i += 2;
          continue;
        }
        if (rc === '/') {
          out += ' ';
          i++;
          cerrado = true;
          break;
        }
        if (rc === '[') {
          out += ' ';
          i++;
          while (i < linea.length && linea[i] !== ']') {
            if (linea[i] === '\\') {
              out += '  ';
              i += 2;
              continue;
            }
            out += ' ';
            i++;
          }
          if (i < linea.length) {
            out += ' ';
            i++;
          }
          continue;
        }
        out += ' ';
        i++;
      }
      if (!cerrado) pila.push({ tipo: 'cadena', cita: '/' });
      apoda('/');
      continue;
    }
    // 8) Cadena o plantilla.
    if (c === '"' || c === "'") {
      out += ' ';
      i++;
      pila.push({ tipo: 'cadena', cita: c });
      apoda(c);
      continue;
    }
    if (c === '`') {
      out += ' ';
      i++;
      pila.push({ tipo: 'plantilla' });
      apoda(c);
      continue;
    }
    out += c;
    apoda(c);
    i++;
  }
  return out;
}

/**
 * Enmascara un fichero entero (o un bloque de líneas).
 *
 * @param {string[]} lineas
 * @returns {string[]} Las líneas enmascaradas (misma longitud, una a una).
 */
export function enmascararLineas(lineas) {
  /** @type {{pila: Marco[]}} */
  const estado = { pila: [] };
  return lineas.map((l) => enmascararLinea(l, estado));
}
/**
 * Una declaración de tipo: `type X = …` o `interface X …` (con `export`/`declare` opcionales).
 * Solo cuenta una DECLARACIÓN de tipo: el `type` va al principio de la sentencia (con `export`
 * o `declare` opcionales). Un `type` dentro de un `import { type X }` o de un `export { type X }`
 * NO es una declaración (por eso el `{` no vale como contexto previo).
 * @param {string} codigo
 */
const RE_DECL_TIPO = /(?:^|[;}])[ \t]*(?:export[ \t]+)?(?:declare[ \t]+)?(type|interface)[ \t]+([A-Za-z_$][\w$]*)/g;

/**
 * ¿La llave que se abre en `i` abre un BLOQUE de código o un LITERAL DE OBJETO (o el cuerpo
 * de un tipo, una clase o un `import`)?
 *
 * La diferencia importa para la regla 1: el `;` de un campo de objeto
 * (`type X = { a: string; b: number }`) NO es una sentencia, pero el `;` de un bloque
 * (`try { a(); b(); }`) SÍ lo es: dos sentencias en la misma línea.
 *
 * @param {string} codigo - La línea enmascarada.
 * @param {number} i - Índice de la llave.
 * @returns {'obj'|'bloque'}
 */
export function tipoDeLlave(codigo, i) {
  let j = i - 1;
  while (j >= 0 && /\s/.test(codigo[j])) j--;
  if (j < 0) return 'obj';
  const c = codigo[j];
  // tras un cierre de parentesis, de corchete o de angulo: bloque (`) {`, `=> {`)
  if (c === ')' || c === ']') return 'bloque';
  if (c === '>') {
    // `=> {` es un bloque, pero el cuerpo de un tipo (`type X = (n: N) => { … }`) NO lo es:
    // sus `;` son campos, no sentencias.
    const antes = codigo.slice(0, j);
    if (/(?:^|[;{}])\s*(?:export\s+)?(?:declare\s+)?(?:type|interface)\s+[A-Za-z_$][\w$]*[^=]*=/.test(antes)) return 'obj';
    return 'bloque';
  }
  if (c === ';') return 'bloque';
  // tras una asignacion, una coma, dos puntos o un parentesis: literal de objeto
  if (c === '=' || c === ',' || c === ':' || c === '(' || c === '[' || c === '|' || c === '&' || c === '?' || c === '`') return 'obj';
  // la palabra de delante decide: `else {`, `try {`, `catch {`, `finally {`, `do {`
  let ini = j;
  while (ini >= 0 && /[A-Za-z0-9_$]/.test(codigo[ini])) ini--;
  const palabra = codigo.slice(ini + 1, j + 1);
  if (palabra === 'else' || palabra === 'try' || palabra === 'catch' || palabra === 'finally' || palabra === 'do') return 'bloque';
  return 'obj';
}

/**
 * Analiza UN fichero y devuelve sus violaciones de formato.
 *
 * @param {string} ruta - Ruta del fichero.
 * @param {string} [raiz] - Raíz para las rutas relativas del informe.
 * @returns {{regla: string, archivo: string, linea: number, detalle: string}[]}
 */
function analizarArchivo(ruta, raiz = process.cwd()) {
  /** @type {{regla: string, archivo: string, linea: number, detalle: string}[]} */
  const out = [];
  let texto;
  try {
    texto = readFileSync(ruta, 'utf8');
  } catch { return out; }
  // El shebang se ENMASCARA (no se quita): si se quita, todas las líneas del fichero se
  // numeran una menos y el informe apunta a la línea equivocada.
  if (texto.startsWith('#!')) {
    const nl = texto.indexOf('\n');
    if (nl >= 0) texto = ' '.repeat(nl) + texto.slice(nl);
  }
  const lineas = texto.split(/\r?\n/);
  const archivo = relative(raiz, ruta).split(sep).join('/');
  // El enmascarado mantiene el estado entre líneas (un comentario de bloque o una plantilla
  // de texto empieza en una línea y sigue en la siguiente).
  /** @type {string[]} */
  const codigoLineas = enmascararLineas(lineas);

  // ---- Regla 1: una sentencia por línea -----------------------------------------------
  for (let n = 0; n < lineas.length; n++) {
    const codigo = codigoLineas[n];
    // DEFENSA: si el enmascarado no ha conservado la longitud de la línea, no se analiza (nunca partir a ciegas).
    if (codigo.length !== lineas[n].length) continue;

    let dentroParen = 0;
    /** @type {('obj'|'bloque')[]} */
    const llaves = [];
    let sentencias = 0;
    for (let i = 0; i < codigo.length; i++) {
      const c = codigo[i];
      if (c === '(' || c === '[') dentroParen++;
      else if (c === ')' || c === ']') dentroParen = Math.max(0, dentroParen - 1);
      else if (c === '{') llaves.push(tipoDeLlave(codigo, i));
      else if (c === '}') llaves.pop();
      else if (c === ';' && dentroParen === 0) {
        // el `;` de un literal de objeto o del cuerpo de un tipo NO es una sentencia
        if (llaves[llaves.length - 1] !== 'obj') sentencias++;
        if (sentencias >= 2) {
          out.push({
            regla: 'una-sentencia-por-linea',
            archivo,
            linea: n + 1,
            detalle: 'dos sentencias en la misma línea',
          });
          break;
        }
      }
    }
  }

  // ---- Reglas 2 y 3: tipos ------------------------------------------------------------
  // Estado: dentro de una declaración de tipo (`tipoAbierto`), para saber si el tipo se
  // reparte en varias líneas y si hay dos tipos en la misma línea.
  let enTipo = null;
  /** @type {{linea: number, tipos: number}[]} */
  const lineasTipo = [];
  for (let n = 0; n < lineas.length; n++) {
    const codigo = codigoLineas[n];
    if (codigo.length !== lineas[n].length) continue;
    let tiposEnLinea = 0;
    RE_DECL_TIPO.lastIndex = 0;
    let m;
    while ((m = RE_DECL_TIPO.exec(codigo)) !== null) {
      tiposEnLinea++;
      const palabra = m[1];
      const nombre = m[2];
      if (palabra === 'interface') {
        out.push({
          regla: 'type-en-vez-de-interface',
          archivo,
          linea: n + 1,
          detalle: `interface ${nombre} (se usa type ${nombre})`,
        });
      }
    }
    if (tiposEnLinea > 1) {
      out.push({
        regla: 'un-type-por-linea',
        archivo,
        linea: n + 1,
        detalle: `${tiposEnLinea} declaraciones de tipo en la misma línea`,
      });
    }
    // ¿el tipo se abre en esta línea y sigue en la siguiente?
    if (tiposEnLinea === 1 && /(^|[;}])\s*(export\s+)?(declare\s+)?type\s+[A-Za-z_$][\w$]*[^\n]*[={]\s*$/.test(codigo)) {
      // se abre: hay que ver si la línea siguiente sigue siendo del tipo
      const sig = n + 1 < codigoLineas.length ? codigoLineas[n + 1] : '';
      if (sig.trim() && !sig.trim().startsWith('}') && !/^\s*(export\s+)?(type|interface)\b/.test(sig)) {
        out.push({
          regla: 'un-type-por-linea',
          archivo,
          linea: n + 1,
          detalle: 'el tipo se reparte en varias líneas (un tipo por línea)',
        });
      }
    }
    lineasTipo.push({ linea: n + 1, tipos: tiposEnLinea });
  }

  return out;
}

/**
 * Lista los ficheros de código de un repo (los `.ts`/`.js`/`.mjs`).
 * @param {string} dir
 * @param {string[]} [acc]
 * @returns {string[]}
 */
export function ficherosCodigo(dir, acc = []) {
  let es;
  try {
    es = readdirSync(dir, { withFileTypes: true });
  } catch { return acc; }
  for (const e of es) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (SALTAR.has(e.name)) continue;
      if (e.name.startsWith('.') && !PUNTO_CON_CODIGO.has(e.name)) continue;
      if (existsSync(join(p, '.git'))) continue;
      ficherosCodigo(p, acc);
    } else if (EXTENSIONES.has(e.name.slice(e.name.lastIndexOf('.'))) && !e.name.endsWith('.d.ts')) {
      acc.push(p);
    }
  }
  return acc;
}

/**
 * Analiza UN repo entero.
 *
 * @param {string} repo - Carpeta del repo.
 * @returns {{repo: string, ficheros: number, violaciones: {regla: string, archivo: string, linea: number, detalle: string}[]}}
 */
export function analizarRepo(repo) {
  const ficheros = ficherosCodigo(repo);
  /** @type {{regla: string, archivo: string, linea: number, detalle: string}[]} */
  const violaciones = [];
  for (const f of ficheros) {
    try {
      if (statSync(f).size > 4e6) continue;
    } catch { continue; }
    violaciones.push(...analizarArchivo(f, repo));
  }
  return { repo: repo.split(sep).join('/'), ficheros: ficheros.length, violaciones };
}

/**
 * Repos de una base (carpetas con `.git`), sin los apartados ni los worktrees.
 * @param {string} dir
 * @param {number} [prof]
 * @param {string[]} [acc]
 * @returns {string[]}
 */
function repos(dir, prof = 4, acc = []) {
  if (prof < 0) return acc;
  let es;
  try {
    es = readdirSync(dir, { withFileTypes: true });
  } catch { return acc; }
  if (es.some((e) => e.name === '.git')) acc.push(dir);
  for (const e of es) {
    if (!e.isDirectory()) continue;
    if (SALTAR.has(e.name) || e.name.startsWith('_wt-') || e.name.startsWith('.')) continue;
    repos(join(dir, e.name), prof - 1, acc);
  }
  return acc;
}

// ---------------------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------------------
if (!ES_MODULO) {
  const args = process.argv.slice(2);
  const opt = (/** @type {string} */ n, /** @type {string} */ d) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : d;
  };
  const RAIZ = opt('--raiz', process.cwd());
  const JSON_OUT = args.includes('--json');
  const SALIDA = opt('--salida', '');
  const UN_REPO = opt('--repo', '');

  /** @type {{repo: string, ficheros: number, violaciones: any[]}[]} */
  const informe = [];
  if (UN_REPO) {
    informe.push(analizarRepo(UN_REPO));
  } else {
    for (const base of ['projs', 'transversales']) {
      const d = join(RAIZ, base);
      if (!existsSync(d)) continue;
      for (const repo of repos(d)) informe.push(analizarRepo(repo));
    }
  }

  const total = informe.reduce((n, r) => n + r.violaciones.length, 0);

  if (JSON_OUT) {
    console.log(JSON.stringify({ raiz: RAIZ, repos: informe, total }, null, 2));
  } else {
    for (const r of informe) {
      if (!r.violaciones.length) continue;
      console.log(`\n${r.repo} (${r.violaciones.length} violaciones en ${r.ficheros} ficheros)`);
      for (const v of r.violaciones) console.log(`  ${v.archivo}:${v.linea}  [${v.regla}] ${v.detalle}`);
    }
    console.log(`\nTOTAL: ${total} violaciones en ${informe.length} repos`);
  }

  if (SALIDA) {
    const md = [];
    md.push(`# Auditoría de formato (reglas 1-3 del autor, 11-dic-2026)`);
    md.push('');
    md.push(`Generado por \`herramientas/check-formato.mjs\` (raíz \`${RAIZ}\`).`);
    md.push('');
    md.push('| repo | ficheros | R1 una sentencia por línea | R2 un type por línea | R3 type en vez de interface | total |');
    md.push('|---|---|---|---|---|---|');
    for (const r of informe.sort((a, b) => b.violaciones.length - a.violaciones.length)) {
      const c = (/** @type {string} */ regla) => r.violaciones.filter((v) => v.regla === regla).length;
      md.push(`| ${r.repo} | ${r.ficheros} | ${c('una-sentencia-por-linea')} | ${c('un-type-por-linea')} | ${c('type-en-vez-de-interface')} | ${r.violaciones.length} |`);
    }
    md.push('');
    md.push(`**TOTAL: ${total} violaciones.**`);
    writeFileSync(SALIDA, md.join('\n') + '\n', 'utf8');
    console.log(`informe escrito en ${SALIDA}`);
  }

  process.exit(total > 0 ? 1 : 0);
}
