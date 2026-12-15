// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
// @contexto INDICE.md · agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
/**
 * detectar-vendor-controllers.ts — detector de controllers de DER vendorizados o importados en un front.
 *
 *   deno run -A src/vendor-distributions/shared/tools/detectar-vendor-controllers.ts --front ./front/src [--contrato <manifiesto|url>]
 *
 * Con `public-controllers` el front consume los módulos que sirve su API (`GET public-controllers`),
 * así que en el front NO debe quedar:
 *
 *   vendor-der          un archivo bajo `vendor/der/`;
 *   vendor-cliente      un archivo bajo `vendor/` que use el cliente de DER;
 *   import-der          un import directo del paquete de DER o de su CDN de jsDelivr;
 *   schemas-duplicados  un `*.schemas.ts` que redeclare entidades del contrato (`--contrato`).
 *
 * Sin `--contrato` la regla de schemas duplicados no se evalúa. La lista de entidades sale del
 * manifiesto de `public-controllers` (`entidades[]` con `singular` y `plural`), validado con Zod.
 *
 * La API es `detectarVendor(front, contrato)`: devuelve la lista de hallazgos (vacía = front limpio).
 * La CLI imprime un hallazgo por línea (tipo TAB archivo TAB detalle) y un resumen, y sale con
 * código 1 si hay hallazgos (0 si el front está limpio).
 *
 * Standalone: no importa nada de DER (el front no lo tiene). Solo APIs de Node/Deno y `zod`.
 * Skill: agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';
import { ZContratoMinimo } from './detectar-vendor-controllers.schemas.ts';
import type { HallazgoVendor } from './detectar-vendor-controllers.schemas.ts';

/** Carpetas que no se recorren. */
const IGNORAR: ReadonlySet<string> = new Set(['node_modules', '.git', 'dist', 'build', '.wrangler']);
/** Extensiones de código que se revisan. */
const CODIGO = /\.(ts|tsx|js|jsx|mjs|vue|svelte|html)$/;
/** Import directo de DER (el especificador del paquete o su CDN de jsDelivr). */
const IMPORT_DER = /from\s+["'](@Jeff-Aporta\/DER\/|https:\/\/cdn\.jsdelivr\.net\/gh\/Jeff-Aporta\/DER@)/;
/**
 * El cliente de DER (la fábrica de clientes y el controlador de cliente). El patrón se arma en
 * runtime para que este mismo archivo no se detecte a sí mismo cuando se escanea una app que lo
 * tiene vendorizado.
 */
const USA_CLIENTE_DER = new RegExp(`\\b(create${'Client'}|Client${'Controller'})\\b`);

/** Los archivos de un directorio, recursivo, con su ruta relativa (con `/`). */
async function archivos(raiz: string, rel = ''): Promise<string[]> {
  const out: string[] = [];
  const entradas = await readdir(join(raiz, rel), { withFileTypes: true });
  for (const e of entradas) {
    if (IGNORAR.has(e.name)) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) {
      const sub = await archivos(raiz, r);
      out.push(...sub);
    } else if (e.isFile()) {
      out.push(r);
    }
  }
  return out;
}

/** Los nombres de entidad del contrato (singular y plural) de un manifiesto, de archivo o URL. */
async function entidadesDe(contrato: string): Promise<Set<string>> {
  const texto = /^https?:/.test(contrato) ? await (await fetch(contrato)).text() : await readFile(contrato, 'utf8');
  const manifiesto = ZContratoMinimo.parse(JSON.parse(texto));
  const out = new Set<string>();
  for (const e of manifiesto.entidades) {
    if (e.singular) out.add(e.singular);
    if (e.plural) out.add(e.plural);
  }
  return out;
}

/** Lo que el detector encuentra en un front (lista vacía = front limpio). */
export async function detectarVendor(front: string, contrato: string | null = null): Promise<HallazgoVendor[]> {
  const entidades = contrato ? await entidadesDe(contrato) : new Set<string>();
  const hallazgos: HallazgoVendor[] = [];
  for (const rel of await archivos(front)) {
    const enVendor = /(^|\/)vendor\//.test(rel);
    if (/(^|\/)vendor\/der\//.test(rel)) {
      hallazgos.push({ tipo: 'vendor-der', archivo: rel, detalle: 'copia de DER en vendor/der' });
      continue;
    }
    if (!CODIGO.test(rel)) continue;
    const texto = await readFile(join(front, rel), 'utf8');
    if (enVendor && USA_CLIENTE_DER.test(texto)) {
      hallazgos.push({ tipo: 'vendor-cliente', archivo: rel, detalle: 'cliente de DER vendorizado' });
    } else if (!enVendor && IMPORT_DER.test(texto)) {
      hallazgos.push({ tipo: 'import-der', archivo: rel, detalle: 'import directo de DER: use los modulos de GET public-controllers' });
    }
    if ((rel.endsWith('.schemas.ts') || rel.endsWith('/schemas.ts')) && entidades.size > 0) {
      const repetidas = [...entidades].filter((n) => new RegExp(`["'\`]${n}["'\`]`).test(texto));
      if (repetidas.length > 0) hallazgos.push({ tipo: 'schemas-duplicados', archivo: rel, detalle: `redeclara ${repetidas.join(', ')}` });
    }
  }
  return hallazgos;
}

/** El valor de una opción `--nombre valor` (o `--nombre=valor`). */
function opcion(nombre: string): string | null {
  const argv = process.argv.slice(2);
  const i = argv.findIndex((a) => a === `--${nombre}` || a.startsWith(`--${nombre}=`));
  if (i < 0) return null;
  const a = argv[i] ?? '';
  if (a.includes('=')) return a.slice(a.indexOf('=') + 1);
  return argv[i + 1] ?? null;
}

/** ¿Este módulo es el programa principal? (igual que en `vendor.ts`: sin `Deno.*` ni `import.meta.main` a secas). */
function esPrincipal(url: string = import.meta.url, argv1: string | undefined = process.argv[1], main: boolean | undefined = (import.meta as { main?: boolean }).main): boolean {
  if (main === true) return true;
  if (!argv1) return false;
  if (url === argv1) return true;
  try {
    return url === pathToFileURL(argv1).href;
  } catch { return false; }
}

if (esPrincipal()) {
  const front = opcion('front') ?? '.';
  try {
    const hallazgos = await detectarVendor(front, opcion('contrato'));
    for (const h of hallazgos) console.log(`${h.tipo}\t${h.archivo}\t${h.detalle}`);
    console.log(hallazgos.length > 0 ? `detectar-vendor-controllers: ${hallazgos.length} hallazgo(s)` : 'detectar-vendor-controllers: limpio');
    process.exit(hallazgos.length > 0 ? 1 : 0);
  } catch (e) {
    console.error(`detectar-vendor-controllers: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(2);
  }
}
