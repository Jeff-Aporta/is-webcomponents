// @contexto INDICE.md · scripts/README.md
// @ts-check
/**
 * tipado.mjs — guardián del estándar de tipado fuerte (agents/specs/typescript/spec.md).
 *
 * Comprueba, en TODO el código del repo, las reglas que no puede comprobar el
 * compilador (que solo ve `src/`):
 *
 *   any        — ni `any` implícito ni explícito (`: any`, `as any`, `<any>`, `any[]`)
 *   ts-comment — ni `@ts-ignore` ni `@ts-nocheck`
 *   asUnknown  — ni `as unknown` (el dato se estrecha con guardas o Zod, no con casts)
 *   retAwait   — ni `return await` (el `await` va dentro del `try`)
 *   multi      — ni dos sentencias en la misma línea
 *   tipos      — los `type`/`interface` viven SOLO en ficheros `*.schemas.ts`
 *
 * Los tipos de los ficheros `*.schemas.ts` (o `schemas.ts`) son legítimos: son el
 * sitio donde vive el contrato (Zod + `z.infer`), como manda el estándar.
 *
 * Uso: deno task tipado        (o `node scripts/tipado.mjs [--json] [--raiz .]`)
 * Salida: 0 si todo está en 0; 1 si queda algo.
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, basename } from 'node:path';

const args = process.argv.slice(2);
/** @param {string} n @param {string} d */
const opt = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 ? String(args[i + 1]) : d;
};
const RAIZ = opt('--raiz', process.cwd());
const JSON_OUT = args.includes('--json');
const SALTAR = new Set(['node_modules', '.git', 'dist', 'vendor', 'build', 'coverage', '.deno', '.tmp']);
/** Zonas con código del repo (las de `src/` y las de herramientas y pruebas). */
const ZONAS = ['src', 'tests', 'scripts', 'agents', 'labs', 'entregables'];

/**
 * `any` explícito: `: any` (parámetro o retorno), `as any`, `<any>`, `any[]`,
 * y los que van en una lista de tipos (`Record<string, any>`, `string | any`).
 * El lookbehind va sobre el propio `any` (no sobre el `:`), para que también
 * cuente `params: any` (un `any` detrás de un identificador).
 */
const RE_ANY = /(?::\s*any(?:\[\])?\b|\bas\s+any(?:\[\])?\b|<any(?:\[\])?>|,\s*any(?:\[\])?\b|\|\s*any(?:\[\])?\b|\bany\[\])/g;
const RE_IGN = /@ts-(?:ignore|nocheck)/g;
const RE_ASUNK = /\bas\s+unknown\b/g;
const RE_RETAW = /\breturn\s+await\b/g;
const RE_MULTI = /^(?!\s*for\s*\().*?;[ \t]+(?:const|let|var|if|for|while|return|await|throw|break|continue)\b.*$/gm;
const RE_TIPO = /^\s*(?:export\s+)?(?:declare\s+)?(?:type\s+[A-Z]\w*\s*(?:<[^>]*>)?\s*=|interface\s+[A-Z]\w*)/gm;
const RE_SCHEMAS = /^(?:.+\.)?schemas\.(?:ts|mts)$/;

/**
 * @param {string} dir
 * @returns {string[]}
 */
function fuentes(dir) {
  /** @type {string[]} */
  const out = [];
  /** @type {import('node:fs').Dirent[]} */
  let es;
  try {
    es = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of es) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (SALTAR.has(e.name) || e.name.startsWith('.')) continue;
      if (existsSync(join(p, '.git'))) continue;
      out.push(...fuentes(p));
    } else if (/\.(ts|tsx|mts)$/.test(e.name) && !/\.d\.(ts|mts)$/.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

/** @type {Record<string, Record<string, number>>} */
const porFichero = {};
const total = { any: 0, tsComment: 0, asUnknown: 0, returnAwait: 0, multi: 0, tiposFuera: 0 };
let ficheros = 0;

for (const zona of ZONAS) {
  const raizZona = join(RAIZ, zona);
  if (!existsSync(raizZona)) continue;
  for (const f of fuentes(raizZona)) {
    ficheros++;
    let t;
    try {
      if (statSync(f).size > 2e6) continue;
      t = readFileSync(f, 'utf8');
    } catch {
      continue;
    }
    const n = {
      any: (t.match(RE_ANY) || []).length,
      tsComment: (t.match(RE_IGN) || []).length,
      asUnknown: (t.match(RE_ASUNK) || []).length,
      returnAwait: (t.match(RE_RETAW) || []).length,
      multi: (t.match(RE_MULTI) || []).length,
      tiposFuera: RE_SCHEMAS.test(basename(f)) ? 0 : (t.match(RE_TIPO) || []).length,
    };
    const suma = Object.values(n).reduce((a, b) => a + b, 0);
    if (suma > 0) porFichero[relative(RAIZ, f)] = n;
    total.any += n.any;
    total.tsComment += n.tsComment;
    total.asUnknown += n.asUnknown;
    total.returnAwait += n.returnAwait;
    total.multi += n.multi;
    total.tiposFuera += n.tiposFuera;
  }
}

const suma = Object.values(total).reduce((a, b) => a + b, 0);
if (JSON_OUT) {
  console.log(JSON.stringify({ raiz: RAIZ, ficheros, ...total, porFichero }, null, 2));
} else {
  console.log('tipado: ficheros', ficheros, JSON.stringify(total));
  const filas = Object.entries(porFichero).sort((a, b) => Object.values(b[1]).reduce((x, y) => x + y, 0) - Object.values(a[1]).reduce((x, y) => x + y, 0));
  for (const [f, n] of filas.slice(0, 30)) console.log('  ', f, JSON.stringify(n));
  if (filas.length > 30) console.log(`   ... y ${filas.length - 30} ficheros más`);
}
if (suma > 0) {
  console.error(`tipado: FAIL — quedan ${suma} infracciones del estándar`);
  process.exit(1);
}
console.log('tipado: PASS');
