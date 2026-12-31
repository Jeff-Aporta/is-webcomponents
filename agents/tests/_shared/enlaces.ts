// @contexto INDICE.md · agents/tests/README.md
// enlaces.ts — resolver los enlaces de un markdown sea del formato que sea.
//
// Un markdown del kit puede enlazar de dos formas:
//
//   - enlace relativo:   `[la doc](../build-component/SKILL.md)`
//   - wikilink:          `[[transversales/iswc-full/base/is-webcomponents/agents/skills/build-component/SKILL|la skill]]`
//     (el destino es la ruta; el texto entre `|` es el alias)
//
// Un guardián tiene que vigilar el QUÉ (a donde apunta el enlace), no el COMO (con que
// forma esta escrito): si no, cambiar de formato rompe el gate sin que cambie nada de lo
// que el guardián vigila. Este helper resuelve un enlace a un fichero real del repo, sea
// del formato que sea.

import { readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/** Un enlace tal como sale del markdown, con su forma todavia sin resolver. */
type Enlace = { /** El destino tal cual sale en el markdown. */ destino: string; /** `markdown` para `[](...)`, `wikilink` para `[[...]]`. */ forma: 'markdown' | 'wikilink'; /** El alias de un wikilink (`[[destino|alias]]`): a veces es la ruta que se ve. */ alias?: string; }

/** Todos los enlaces de un markdown (los dos formatos), en orden de aparicion. */
export function enlaces(texto: string): Enlace[] {
  const salida: Enlace[] = [];
  for (const m of texto.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const destino = m[1]!;
    if (/^(https?:|mailto:|#)/.test(destino)) continue;
    // Un destino entre comillas invertidas es una muestra de sintaxis, no un enlace.
    if (destino.startsWith('`') || destino.endsWith('`')) continue;
    salida.push({ destino, forma: 'markdown' });
  }
  for (const m of texto.matchAll(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g)) {
    const destino = m[1]!.trim();
    if (!destino || /^(https?:|#)/.test(destino)) continue;
    const alias = m[2]?.trim();
    salida.push(alias ? { destino, forma: 'wikilink', alias } : { destino, forma: 'wikilink' });
  }
  return salida;
}

/** Ruta relativa al repo (con `/`) de una ruta absoluta dentro del repo; `null` si esta fuera. */
function relativa(abs: string, raiz: string): string | null {
  if (!abs.startsWith(raiz)) return null;
  return abs.slice(raiz.length + 1).replaceAll('\\', '/');
}

/**
 * Normaliza un destino a una ruta relativa al repo, o `null` si no se puede resolver
 * (una URL, un ancla o un wikilink con solo el nombre).
 *
 * - Los enlaces markdown son relativos al fichero que los contiene.
 * - Los wikilinks son rutas del repo. Pueden venir con el prefijo del proyecto delante
 *   (`transversales/iswc-full/base/is-webcomponents/...`): se busca la parte de la ruta que exista en el repo,
 *   de modo que el destino no depende de como se llame la carpeta del repo (un worktree
 *   se llama distinto que el repo). Un wikilink con solo el nombre (`[[playground]]`) no
 *   se puede resolver por ruta: lo resuelve el visor de docs.
 */
export function normaliza(
  destino: string,
  desde: string,
  raiz: string,
  forma: 'markdown' | 'wikilink' = 'markdown',
): string | null {
  if (!destino || /^(https?:|mailto:|#)/.test(destino)) return null;
  let d = destino.split('#')[0]!.trim();
  if (!d) return null;
  if (forma === 'markdown') {
    // Relativo al fichero que contiene el enlace (o a la raiz del repo si es absoluto).
    const abs = d.startsWith('/') ? resolve(raiz, d.slice(1)) : resolve(dirname(desde), d);
    return relativa(abs, raiz);
  }
  // Wikilink: ruta del repo, con el prefijo del proyecto delante si viene.
  if (!d.includes('/')) return null; // wikilink corto: se busca por nombre (ver `enlazaA`).
  if (d.startsWith('/')) d = d.slice(1);
  const partes = d.split('/');
  for (let i = 0; i < partes.length; i++) {
    const abs = resolve(raiz, partes.slice(i).join('/'));
    if (!existeEn(abs)) continue;
    return relativa(abs, raiz);
  }
  return null;
}

/** ¿La ruta existe como fichero o como carpeta (con o sin `.md`)? */
function existeEn(abs: string): boolean {
  try {
    if (statSync(abs).isFile()) return true;
    if (statSync(abs).isDirectory()) return true;
  } catch {
    // sigue
  }
  try {
    return statSync(`${abs}.md`).isFile();
  } catch {
    return false;
  }
}

/**
 * ¿El markdown `texto` (del fichero `desde`) enlaza al fichero `relativo` (relativo al repo)?
 *
 * `relativo` puede ser la ruta con o sin extension. Un wikilink corto (`[[playground]]`)
 * cuenta si el repo tiene un unico fichero con ese nombre.
 */
export function enlazaA(texto: string, desde: string, raiz: string, relativo: string): boolean {
  const objetivo = relativo.replace(/\.md$/, '');
  const conExt = `${objetivo}.md`;
  for (const e of enlaces(texto)) {
    // El alias de un wikilink puede ser la ruta que se ve (`[[constitution|agents/specs/constitution.md]]`):
    // se prueba como ruta antes que el destino.
    for (const destino of destinosDe(e)) {
      const rel = normaliza(destino, desde, raiz, e.forma);
      if (rel !== null) {
        if (rel === conExt || rel === objetivo) return true;
        continue;
      }
      // Wikilink corto: el repo puede tener un solo fichero con ese nombre.
      if (e.forma === 'wikilink' && !destino.includes('/')) {
        const candidatos = buscaPorNombre(raiz, destino);
        if (candidatos.length === 1 && candidatos[0] === conExt) return true;
      }
    }
  }
  return false;
}

/** Los destinos a probar de un enlace: el alias (si lleva ruta) y el destino. */
export function destinosDe(e: Enlace): string[] {
  if (e.forma === 'wikilink' && e.alias && e.alias.includes('/')) return [e.alias, e.destino];
  return [e.destino];
}

/** Los .md del repo cuyo nombre (sin extension) es `nombre`. */
function buscaPorNombre(raiz: string, nombre: string): string[] {
  const salida: string[] = [];
  // Carpetas que no son del repo: los worktrees, las caches y lo generado.
  // `.worktrees` es la carpeta donde viven los worktrees de los encargos (dentro del repo): si se recorre,
  // cada `.md` sale DOS veces (el del repo y el del worktree) y los guardianes de enlaces dejan de resolver.
  const fuera = new Set(['node_modules', '.git', 'dist', 'WT', 'worktrees', '.worktrees', '.tmp']);
  const rec = (dir: string) => {
    let entradas;
    try {
      entradas = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entradas) {
      if (fuera.has(e.name)) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) rec(p);
      else if (e.name === `${nombre}.md`) {
        const r = relativa(p, raiz);
        if (r) salida.push(r);
      }
    }
  };
  rec(raiz);
  return salida;
}
