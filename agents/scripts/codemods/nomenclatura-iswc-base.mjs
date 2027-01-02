// @contexto INDICE.md · agents/scripts/README.md
// nomenclatura-iswc-base.mjs — un solo nombre para el kit: `iswc-base`.
//
//   deno run -A agents/scripts/codemods/nomenclatura-iswc-base.mjs [--dry-run] [--raiz=<ruta>]
//
// `--raiz=<ruta>`: barre OTRO proyecto (un consumidor del kit, p. ej. una app que aún cita el nombre histórico en su
// `candidato` de `reuso`, en su carpeta vendor o en sus URLs) en vez del kit. Mismas reglas; los `git mv` corren con
// `cwd` en esa raíz. En un consumidor no se reescribe el TEXTO de lo que está bajo una carpeta `vendor/` (son copias
// del kit: se re-vendorizan), pero sí se mueven las rutas (`src/vendor/<nombre histórico>/` → `src/vendor/iswc-base/`).
// Sin `--raiz`, la raíz es este repo.
//
// Regla (specs/plan-carga-modular.md §D11, fase F1b; agents/specs/adr.md «ADR nomenclatura iswc-base, 2026-11-04»):
//   - `iswc-root` (nombre de un repo que nunca existió en GitHub) desaparece:
//       · en el hueco del repo de una URL (`Jeff-Aporta/iswc-root`, `jeff-aporta.github.io/iswc-root`, `iswc-root@…`)
//         pasa al nombre REAL del repo hoy, `is-webcomponents` (las URLs con `iswc-root` daban 404; también con las
//         barras escapadas de una regex, `Jeff-Aporta\/…`);
//       · en la prosa de las llaves de storage (`iswc-root[tag]`, `iswc-root.iswc-x`, `localStorage['iswc-root']`)
//         pasa a la llave vigente `iswc:root`;
//       · en todo lo demás (texto, rutas, nombres de archivo y carpeta) pasa a `iswc-base`.
//   - `is-webcomponents` fuera del hueco del repo de una URL (prosa, `<title>`, rutas locales) pasa a `iswc-base`.
//     Se conserva en URLs de GitHub/jsDelivr/githack/raw/Pages, en el slug `Jeff-Aporta/is-webcomponents`, tras `@`
//     (paquete de jsDelivr) y en un campo `repo` (`"repo": "is-webcomponents"`).
//   - Una línea que enumera los nombres como alternativa (`iswc-root|is-webcomponents`) es un reconocedor de alias:
//     no se toca.
//   - Las rutas con `iswc-root` en el nombre se mueven con `git mv` (p. ej. `skills/iswc-root/` → `agents/skills/iswc-base/`).
//
//   - En archivos de código (js/mjs/ts…) los literales de regex (`/…/flags`) no se tocan: son patrones del consumidor.
//   - En un consumidor, `agents/scripts/**/*.mjs` se barre aunque esté bajo `agents/scripts/vendor/` (son scripts propios).
//
// Excepciones (EXCEPCIONES): archivos que citan los nombres viejos a propósito (historia, alias, llaves de storage en
// producción que se migran en código). El guardián `agents/tests/gobernanza/nomenclatura.test.ts` usa la misma lista.
//
// Idempotente: una segunda corrida no encuentra nada que reescribir.
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/**
 * Carpetas que no se barren (por nombre, en cualquier nivel).
 * `WT` y `.workspaces`: los worktrees scratch del repo (estrategia admin-is-dsh). Son copia local de otra
 * rama: el `.gitignore` ya los declara "nunca versionar", y el barrido tiene que saltarlos igual que
 * salta `dist/` (si no, el codemod y el guardián de otra rama se tachan a si mismos por citar los
 * nombres viejos a propósito).
 */
export const SALTAR_CARPETAS = new Set(['node_modules', '.git', 'dist', '.shots', '.iswc-render-tmp', 'WT', '.workspaces']);

/** Carpeta de los worktrees de los encargos (`dsh/<id>`): el trabajo de otro encargo no es fuente del kit. */
const WORKTREES_FOLDER = '.worktrees';

/** Archivos o carpetas (ruta desde la raíz, con `/`) que citan los nombres viejos a propósito. */
export const EXCEPCIONES = {
  'agents/scripts/codemods/nomenclatura-iswc-base.mjs': 'este codemod: define las reglas con los nombres viejos',
  'agents/tests/gobernanza/nomenclatura.test.ts': 'el guardián: busca los nombres viejos',
  'agents/specs/lessons.md': 'historia: cita iswc-root como nombre histórico',
  'agents/specs/adr.md': 'historia: cita iswc-root como nombre histórico',
  'src/vendor-distributions/shared/tools/pin-update.mjs': 'mapa ALIAS: reescribe pines con nombres viejos al real',
  'agents/tests/gobernanza/pin-update.test.ts': 'prueba el mapa ALIAS con pines de nombres viejos',
  'src/core/iswc-storage.ts': 'llave de storage en producción `iswc-root` (se migra a `iswc:root`)',
  'src/core/prefs.ts': 'llave de storage en producción `is-webcomponents` (root legacy que se migra)',
  'agents/tests/gobernanza/iswc-storage.test.ts': 'prueba la migración de la llave `iswc-root`',
  'agents/tests/componentes/prefs-contract.test.ts': 'prueba la migración del root legacy `is-webcomponents`',
  'scripts/migrations/': 'migraciones históricas ya corridas (listas PRESERVE con el nombre del repo)',
};

const barras = (ruta) => ruta.replaceAll('\\', '/');

/** true si la ruta (desde la raíz, con `/`) es una excepción. */
export function esExcepcion(rel) {
  for (const clave of Object.keys(EXCEPCIONES)) {
    if (clave.endsWith('/') ? rel.startsWith(clave) : rel === clave) return true;
  }
  return false;
}

/** true si la carpeta no se barre. */
export function saltarCarpeta(nombre) {
  // `.worktrees` se salta por NOMBRE y no solo por `.gitignore`: el repo puede no declarar esa regla
  // (el `main` de otra máquina) y el barrido entraría al worktree de otro agente vivo.
  return SALTAR_CARPETAS.has(nombre) || nombre === WORKTREES_FOLDER || nombre.startsWith('.tmp');
}

/** true si el archivo no se barre (salidas de auditoría, el `.git` cuando es FICHERO). */
export function saltarArchivo(rel) {
  // `.git` es carpeta en un clon normal (ya la salta `saltarCarpeta`), pero en un worktree o en un
  // submódulo es un FICHERO con la ruta del repo: si se barre, el guardián lee la ruta y marca el
  // nombre real del repo como si fuera fuente. No es fuente: no se barre.
  return /^\.audit\/last/.test(rel) || rel === '.git' || rel.endsWith('/.git');
}

/** Línea que enumera los nombres del repo como alternativa (reconocedor de alias). */
export const LINEA_ALIAS = /(?:iswc-root|is-webcomponents|iswc-base)\|(?:iswc-root|is-webcomponents|iswc-base)/;
/** Hueco del repo: lo que va justo antes del nombre en una URL o slug del repo. */
const HUECO = /(?:jeff-aporta\\?\/|jeff-aporta\\?\.github\\?\.io\\?\/)$/i;
/** Campo `repo` con el nombre del repo como valor. */
const CAMPO_REPO = /\brepo["']?\s*[:=]\s*["']$/;

/** Reescribe una línea; devuelve `[nueva, cambios]`. */
export function transformarLinea(linea) {
  if (LINEA_ALIAS.test(linea)) return [linea, 0];
  let n = 0;
  let out = linea.replace(/(localStorage\[\s*['"])iswc-root(['"])/g, (_, a, b) => { n++; return `${a}iswc:root${b}`; });
  out = out.replace(/iswc-root(?=\[|\.iswc-)/g, () => { n++; return 'iswc:root'; });
  out = out.replace(/iswc-root/g, (m, i, s) => {
    n++;
    return HUECO.test(s.slice(0, i)) || s[i + m.length] === '@' ? 'is-webcomponents' : 'iswc-base';
  });
  out = out.replace(/is-webcomponents/g, (m, i, s) => {
    const antes = s.slice(0, i);
    if (HUECO.test(antes) || s[i + m.length] === '@' || CAMPO_REPO.test(antes)) return m;
    n++;
    return 'iswc-base';
  });
  return [out, n];
}

/** Extensiones de código JS/TS: en ellas los literales de regex no se reescriben. */
const EXT_CODIGO = /\.(?:[cm]?[jt]s|[jt]sx)$/;
/** Palabras tras las que un `/` abre una regex (no una división). */
const PALABRAS_ANTES_REGEX = /(?:^|[^\w$.])(?:return|typeof|case|in|of|delete|void|throw|new|else|do|yield|await)$/;

/**
 * Tokenizador sencillo de una línea de JS/TS: reemplaza cada literal de regex (`/…/flags`) por un marcador para que
 * las reglas de nombres no lo toquen. Salta cadenas y comentarios. `estado.bloque` sigue un comentario de bloque entre líneas.
 * Devuelve `[línea con marcadores, literales]`.
 */
export function protegerRegex(linea, estado = { bloque: false }) {
  const guardados = [];
  let out = '';
  let i = 0;
  const n = linea.length;
  const previo = () => out.replace(/\s+$/, '');
  while (i < n) {
    const c = linea[i];
    if (estado.bloque) {
      const fin = linea.indexOf('*/', i);
      if (fin < 0) { out += linea.slice(i); break; }
      out += linea.slice(i, fin + 2);
      i = fin + 2;
      estado.bloque = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && linea[j] !== c) j += linea[j] === '\\' ? 2 : 1;
      if (j >= n) { out += linea.slice(i); break; } // sin cierre en la línea: no es cadena (prosa), se deja tal cual
      out += linea.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === '/' && linea[i + 1] === '/') { out += linea.slice(i); break; }
    if (c === '/' && linea[i + 1] === '*') { estado.bloque = true; out += '/*'; i += 2; continue; }
    if (c === '/') {
      const p = previo();
      const ultimo = p.slice(-1);
      const permite = p === '' || '(,=:[!&|?{};+-*%<>~^'.includes(ultimo) || PALABRAS_ANTES_REGEX.test(p);
      if (permite) {
        let j = i + 1;
        let clase = false;
        while (j < n && (clase || linea[j] !== '/')) {
          if (linea[j] === '\\') j += 2;
          else {
            if (linea[j] === '[') clase = true;
            else if (linea[j] === ']') clase = false;
            j += 1;
          }
        }
        if (j < n && j > i + 1) {
          let f = j + 1;
          while (f < n && /[a-z]/i.test(linea[f])) f += 1;
          out += `\u0001${guardados.length}\u0002`;
          guardados.push(linea.slice(i, f));
          i = f;
          continue;
        }
      }
    }
    out += c;
    i += 1;
  }
  return [out, guardados];
}

/** Reescribe un texto; devuelve `[nuevo, cambios]`. `esCodigo`: JS/TS (los literales de regex quedan intactos). */
export function transformar(texto, esCodigo = false) {
  let total = 0;
  const estado = { bloque: false };
  const lineas = texto.split('\n').map((l) => {
    if (!esCodigo) {
      const [nueva, n] = transformarLinea(l);
      total += n;
      return nueva;
    }
    const [protegida, regex] = protegerRegex(l, estado);
    const [nueva, n] = transformarLinea(protegida);
    total += n;
    return nueva.replace(/\u0001(\d+)\u0002/g, (_, k) => regex[Number(k)]);
  });
  return [lineas.join('\n'), total];
}

function esTexto(buf) {
  const n = Math.min(buf.length, 8000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return false;
  return true;
}

/**
 * true si `rel` (desde la raíz de un CONSUMIDOR) está bajo una carpeta `vendor/`: copias del kit, no se reescriben.
 * Excepción: los `.mjs` de `agents/scripts/` (p. ej. `scripts/vendor/vendor-iswc-tools.mjs`) son del consumidor y sí se barren.
 */
export function esVendorDeConsumidor(rel) {
  if (/^scripts\/.*\.mjs$/.test(rel)) return false;
  return /(?:^|\/)vendor\//.test(rel);
}

/** Ignorados por git, cacheados por raíz (una consulta al repo, no una por directorio). */
const IGNORADOS = new Map();

/**
 * Rutas (relativas a la raíz) que GIT IGNORA (`.gitignore`: `WT/`, `dist/`, `node_modules/`…).
 *
 * El barrido solo mira lo versionado: un worktree de trabajo (`WT/`), una copia de otro repo o un `.gitignore`
 * del consumidor no son fuente del kit y no pueden reprobar al guardián.
 *
 * UNA consulta al repo (`git ls-files --others --ignored --exclude-standard --directory`, con las carpetas
 * ignoradas plegadas): preguntar carpeta por carpeta tardaba 7 s en el barrido del kit. Si no hay git (o no es
 * un repo), no se ignora nada: se barre todo.
 */
export function ignoradasPorGit(raiz = RAIZ) {
  if (IGNORADOS.has(raiz)) return IGNORADOS.get(raiz);
  let set = new Set();
  try {
    const salida = execFileSync('git', ['ls-files', '--others', '--ignored', '--exclude-standard', '--directory'], {
      cwd: raiz,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 32 * 1024 * 1024,
    });
    set = new Set(salida.split('\n').map((s) => s.trim()).filter(Boolean));
  } catch {
    set = new Set(); // sin git: no se ignora nada.
  }
  IGNORADOS.set(raiz, set);
  return set;
}

/**
 * Archivos de texto a barrer (rutas absolutas). `raiz` es la raíz del proyecto barrido (default: el kit); en otra
 * raíz (consumidor) se saltan los archivos bajo `vendor/`.
 */
export function listar(dir = RAIZ, salida = [], raiz = RAIZ) {
  const consumidor = resolve(raiz) !== RAIZ;
  const ignoradas = ignoradasPorGit(raiz);
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    const rel = barras(relative(raiz, ruta));
    // ¿La ruta (o alguna carpeta que la contiene) está en la lista de ignoradas?
    if (ignoradas.has(rel) || ignoradas.has(`${rel}/`)) continue;
    const st = statSync(ruta);
    if (st.isDirectory()) {
      if (!saltarCarpeta(nombre) && !esExcepcion(`${rel}/`)) listar(ruta, salida, raiz);
    } else if (!saltarArchivo(rel) && !esExcepcion(rel) && !(consumidor && esVendorDeConsumidor(rel)) && st.size < 8_000_000) {
      salida.push(ruta);
    }
  }
  return salida;
}

function rastreado(ruta, raiz) {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', ruta], { cwd: raiz, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** Mueve carpetas y archivos con `iswc-root` en el nombre (de arriba abajo: tras mover una carpeta se entra en el destino). */
function renombrar(seco, raiz = RAIZ, dir = raiz, hechos = []) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    const rel = barras(relative(raiz, ruta));
    const st = statSync(ruta);
    if (st.isDirectory() && (saltarCarpeta(nombre) || esExcepcion(`${rel}/`))) continue;
    if (nombre.includes('iswc-root')) {
      const destino = join(dir, nombre.replaceAll('iswc-root', 'iswc-base'));
      hechos.push(`${rel} → ${barras(relative(raiz, destino))}`);
      if (!seco) {
        if (existsSync(destino)) throw new Error(`destino ya existe: ${destino}`);
        if (rastreado(ruta, raiz)) execFileSync('git', ['mv', ruta, destino], { cwd: raiz, stdio: 'inherit' });
        else renameSync(ruta, destino);
      }
      if (st.isDirectory()) renombrar(seco, raiz, seco ? ruta : destino, hechos);
      continue;
    }
    if (st.isDirectory()) renombrar(seco, raiz, ruta, hechos);
  }
  return hechos;
}

/** `--raiz=<ruta>` de la línea de órdenes (absoluta o relativa al cwd); sin ella, el kit. */
export function raizDeArgs(argv) {
  const arg = argv.find((a) => a.startsWith('--raiz='));
  if (!arg) return RAIZ;
  const raiz = resolve(arg.slice('--raiz='.length));
  if (!existsSync(raiz) || !statSync(raiz).isDirectory()) throw new Error(`--raiz: no es una carpeta: ${raiz}`);
  return raiz;
}

function main() {
  const seco = process.argv.includes('--dry-run');
  const raiz = raizDeArgs(process.argv);
  if (raiz !== RAIZ) console.log(`raíz: ${raiz} (consumidor: lo que está bajo vendor/ solo se mueve, no se reescribe)`);
  const movidos = renombrar(seco, raiz);
  const porCarpeta = {};
  let total = 0;
  let tocados = 0;
  for (const archivo of listar(raiz, [], raiz)) {
    const buf = readFileSync(archivo);
    if (!esTexto(buf)) continue;
    const previo = buf.toString('utf8');
    const [nuevo, n] = transformar(previo, EXT_CODIGO.test(archivo));
    if (!n) continue;
    const rel = barras(relative(raiz, archivo));
    const carpeta = rel.includes('/') ? rel.split('/')[0] : '(raíz)';
    porCarpeta[carpeta] = (porCarpeta[carpeta] ?? 0) + n;
    total += n;
    tocados++;
    if (!seco) writeFileSync(archivo, nuevo);
  }
  for (const m of movidos) console.log(`mv ${m}`);
  for (const [carpeta, n] of Object.entries(porCarpeta).sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(5)}  ${carpeta}`);
  console.log(`${seco ? '[dry-run] ' : ''}${total} menciones en ${tocados} archivos; ${movidos.length} rutas movidas`);
}

if (import.meta.main) main();
