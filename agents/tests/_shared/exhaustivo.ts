// @contexto INDICE.md · agents/tests/README.md
/**
 * exhaustivo.ts — utilidades compartidas por los tests exhaustivos.
 *
 * Solo queda lo que los tests siguen usando: `extraerObservados` (los
 * atributos observados de un módulo, siguiendo la cadena `extends` y las
 * factorías). El resto de ayudas se fueron con los tests que las usaban.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rutaDeEspecificador } from './alias.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
/** Raíz del repo (3 niveles arriba desde agents/tests/_shared/). */
const ROOT = join(__dirname, '..', '..', '..');

function read(rel: string): string {
  if (isAbsolute(rel)) return readFileSync(rel, 'utf8');
  return readFileSync(join(ROOT, rel), 'utf8');
}

function exists(rel: string): boolean {
  if (isAbsolute(rel)) return existsSync(rel);
  return existsSync(join(ROOT, rel));
}

/** Inicio de la lista de observados: `static observed = [` (molde) o `static get observedAttributes() { return [`. */
const RE_OBS_LITERAL = /(?:static\s+get\s+observedAttributes[\s\S]*?return|static\s+(?:override\s+)?observed\s*(?::[^=\n]*)?=)\s*\[/;
/** Observados por constante: `static observed = OBSERVED` o `return OBSERVED;`. */
const RE_OBS_CONST = /(?:static\s+get\s+observedAttributes[\s\S]*?return|static\s+(?:override\s+)?observed\s*(?::[^=\n]*)?=)\s+([A-Z_$][\w$]*)/;

/** Alias: algunos tests importan `extraerObservados` en vez de
 *  usar `extraerMetaComponente` directamente. Acepta tanto la ruta
 *  del módulo como el código fuente ya leído (string). Devuelve
 *  un array de strings con los nombres de los atributos
 *  (compatible con `.includes()`).
 *
 *  Si el módulo declara `extends DiagramElementBase` (u otra base
 *  class) y no tiene sus propios observados, busca los atributos
 *  observados del padre. */
export function extraerObservados(rutaOContenido: string): string[] {
  // Acepta tanto una ruta como el código fuente directamente.
  let src: string;
  let ruta: string | null = null;
  if (isAbsolute(rutaOContenido) && exists(rutaOContenido)) {
    // Path absoluto que existe.
    ruta = rutaOContenido;
    src = read(rutaOContenido);
  } else if (exists(rutaOContenido)) {
    // Path relativo que existe.
    ruta = rutaOContenido;
    src = read(rutaOContenido);
  } else if (exists(join(process.cwd(), rutaOContenido))) {
    // Path relativo desde CWD.
    ruta = join(process.cwd(), rutaOContenido);
    src = read(ruta);
  } else {
    src = rutaOContenido;
  }
  const set = new Set<string>();

  // 1. Array literal en observedAttributes (ignorando matches dentro de comentarios).
  //    Quitamos los comentarios `/* ... */` antes de buscar.
  const srcSinComentarios = src
    .replace(/\/\*[\s\S]*?\*\//g, '')     // block comments
    .replace(/^\s*\/\/.*$/gm, '');        // line comments
  const obsStart = srcSinComentarios.match(RE_OBS_LITERAL);
  if (obsStart) {
    // Re-mapear el índice al src original.
    const startInSrc = src.indexOf(obsStart[0].slice(0, -1));
    // Buscamos el último `return [` antes del final del bloque (medido por la primera `}`).
    const idxEnSrc = startInSrc >= 0 ? startInSrc + obsStart[0].length - 1 : -1;
    if (idxEnSrc >= 0) {
      let depth = 0;
      let end = idxEnSrc;
      for (let i = idxEnSrc; i < src.length; i++) {
        if (src[i] === '[') depth++;
        else if (src[i] === ']') { depth--; if (depth === 0) {
          end = i;
          break;
        } }
      }
      const literal = src.substring(idxEnSrc + 1, end);
      for (const m of literal.matchAll(/['"`]([a-zA-Z0-9-]+)['"`]/g)) set.add(m[1]);
      for (const m of literal.matchAll(/\.\.\.\s*([A-Za-z_$][\w$\.]*)/g)) {
        const alias = m[1];
        // Caso especial: `...super.observedAttributes` o `...super.attrNames`.
        // El atributo viene del base class (ya leído arriba en paso 3).
        // Ya tenemos los attrs del base en `set` — nada que hacer aquí.
        if (alias.startsWith('super.')) continue;
        let aliasMatch = src.match(new RegExp(`(?:const|let|var)\\s+${alias}\\s*(?::[^=\\n]*)?=\\s*(?:Object\\.freeze\\()?\\[([\\s\\S]*?)\\]\\)?`));
        if (!aliasMatch && ruta) {
          // Buscar como import: `import { X } from '...'` y leer el archivo.
          const importMatch = src.match(new RegExp(`import\\s*\\{[^}]*\\b${alias}\\b[^}]*\\}\\s*from\\s*['"]([^'"]+)['"]`));
          if (importMatch) {
            const impPath = importMatch[1];
            const dir = dirname(ruta);
            let target = rutaDeEspecificador(dir, impPath) ?? join(dir, impPath);
            if (!exists(target)) target = target.replace(/\.js$/, '.ts');
            if (exists(target)) {
              const impSrc = read(target);
              aliasMatch = impSrc.match(new RegExp(`(?:const|let|var)\\s+${alias}\\s*(?::[^=\\n]*)?=\\s*(?:Object\\.freeze\\()?\\[([\\s\\S]*?)\\]\\)?`));
            }
          }
        }
        if (aliasMatch) {
          for (const mm of aliasMatch[1].matchAll(/['"`]([a-zA-Z0-9-]+)['"`]/g)) set.add(mm[1]);
        }
      }
    }
  }

  // 1b. Variante: `return OBSERVED;` (constante sin spread).
  //     Caso típico: `const OBSERVED = [...]` seguido de
  //     `static get observedAttributes() { return OBSERVED; }`.
  //     También funciona con nombres como `BOARD_OBSERVED`, etc.
  if (set.size === 0) {
    const obsConst = srcSinComentarios.match(RE_OBS_CONST);
    if (obsConst) {
      const alias = obsConst[1];
      // Buscar el array en el source completo (no solo sin comentarios).
      // La regex es lazy pero con flag `g` y un matchAll iteramos todas
      // las ocurrencias.
      const re = new RegExp(`(?:const|let|var)\\s+${alias}\\s*(?::[^=\\n]*)?=\\s*\\[([\\s\\S]*?)\\]`, 'g');
      for (const m of src.matchAll(re)) {
        for (const mm of m[1].matchAll(/['"`]([a-zA-Z0-9-]+)['"`]/g)) set.add(mm[1]);
      }
    }
  }

  // 2. styleAttrs (heredado de ElementBase).
  //    Quitamos comentarios para no confundir `// ...` con keys.
  const styleStart = srcSinComentarios.search(/static\s+styleAttrs\s*(?::\s*[A-Za-z_$<>[\]|. ,]+\s*)?=\s*\{/);
  if (styleStart >= 0) {
    const openIdx = src.indexOf('{', styleStart);
    let depth = 0;
    let endIdx = openIdx;
    for (let i = openIdx; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') { depth--; if (depth === 0) {
        endIdx = i;
        break;
      } }
    }
    const body = src.substring(openIdx + 1, endIdx);
    for (const m of body.matchAll(/['"`]([a-zA-Z0-9-]+)['"`]\s*:|([a-zA-Z][a-zA-Z0-9-]*)\s*:/g)) {
      set.add(m[1] ?? m[2]);
    }
  }

  // 3. Herencia del base class (DiagramElementBase, ElementBase, etc.).
  //    Siempre añadimos los attrs del base, no solo cuando el wrapper tiene
  //    pocos. Esto cubre diagramas que extienden DiagramElementBase y
  //    exponen `color`/`open-on-click` solo via el base.
  if (ruta) {
    const extMatch = srcSinComentarios.match(/extends\s+([A-Z][A-Za-z0-9_]*Base)\b/);
    if (extMatch) {
      const baseName = extMatch[1];
      const kebab = baseName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
      const modDir = dirname(ruta);
      // Primero: la ruta real del `import { Base } from '...'` del wrapper
      // (sigue al módulo aunque se mueva de carpeta, p. ej. _shared → utils).
      const desdeImport: string[] = [];
      const impBase = src.match(new RegExp(`import\\s*\\{[^}]*\\b${baseName}\\b[^}]*\\}\\s*from\\s*['"]([^'"]+)['"]`));
      if (impBase) {
        const t = join(modDir, impBase[1]);
        desdeImport.push(t.replace(/\.js$/, '.ts'), t);
      }
      const candidates = [
        ...desdeImport,
        join(modDir, '..', '_shared', `${kebab}.ts`),
        join(modDir, '..', '_shared', `${baseName}.ts`),
        join(modDir, `${kebab}.ts`),
        join(modDir, `${baseName}.ts`),
      ];
      for (const cand of candidates) {
        if (exists(cand)) {
          const baseSrc = read(cand);
          const baseSinComentarios = baseSrc
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          // Caso 1: array literal `return [...]`.
          const baseObsStart = baseSinComentarios.match(RE_OBS_LITERAL);
          if (baseObsStart) {
            // Se recorre el texto SIN comentarios: un ejemplo en el JSDoc de la base no debe tomarse por la lista real.
            const idx = (baseObsStart.index ?? -1) >= 0 ? baseObsStart.index! + baseObsStart[0].length - 1 : -1;
            if (idx >= 0) {
              let depth = 0;
              let end = idx;
              for (let i = idx; i < baseSinComentarios.length; i++) {
                if (baseSinComentarios[i] === '[') depth++;
                else if (baseSinComentarios[i] === ']') { depth--; if (depth === 0) {
                  end = i;
                  break;
                } }
              }
              const literal = baseSinComentarios.substring(idx + 1, end);
              for (const mm of literal.matchAll(/['"`]([a-zA-Z0-9-]+)['"`]/g)) set.add(mm[1]);
            }
          }
          // Caso 2: `return CONST_NAME;` (const reference, e.g. ModalBase).
          const baseObsConst = baseSinComentarios.match(RE_OBS_CONST);
          if (baseObsConst) {
            const alias = baseObsConst[1];
            for (const m of baseSrc.matchAll(new RegExp(`(?:const|let|var)\\s+${alias}\\s*(?::[^=\\n]*)?=\\s*\\[([\\s\\S]*?)\\]`, 'g'))) {
              for (const mm of m[1].matchAll(/['"`]([a-zA-Z0-9-]+)['"`]/g)) set.add(mm[1]);
            }
          }
          break;
        }
      }
    }
  }

  // 4. Atributos usados vía `hasAttribute('xxx')` / `getAttribute('xxx')` /
  //    `:host([xxx])`. Estos atributos se leen en runtime pero quizás no
  //    están declarados en `observedAttributes`. Si los encontramos en el
  //    source del wrapper o de sus archivos relacionados (incluido el
  //    base), los añadimos (mejor falso positivo que faltante).
  const usedAttrRegex = /(?:hasAttribute|getAttribute|:host\(\[\s*|getElementsByTagName)\(\s*['"`]([a-zA-Z][a-zA-Z0-9-]*)['"`]/g;
  const srcParaAttrs = src + (ruta ? read(ruta) : '');
  for (const m of srcParaAttrs.matchAll(usedAttrRegex)) {
    if (m[1].length >= 2 && !m[1].startsWith('on') && m[1] !== 'data' && m[1] !== 'class' && m[1] !== 'style' && m[1] !== 'id') {
      set.add(m[1]);
    }
  }
  return [...set];
}

