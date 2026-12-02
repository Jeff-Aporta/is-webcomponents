// @contexto INDICE.md · tests/_shared/README.md
// enlaces.ts — resolver los enlaces de un markdown sea del formato que sea.
//
// Un markdown del kit puede enlazar de dos formas:
//
//   - enlace relativo:   `[la doc](../build-component/SKILL.md)`
//   - wikilink:          `[[transversales/iswc-base/skills/build-component/SKILL|la skill]]`
//     (el destino es la ruta; el texto entre `|` es el alias)
//
// Un guardián tiene que vigilar el QUÉ (a donde apunta el enlace), no el COMO (con que
// forma esta escrito): si no, cambiar de formato rompe el gate sin que cambie nada de lo
// que el guardián vigila. Este helper resuelve un enlace a un fichero real del repo, sea
// del formato que sea.

import { readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

/** Un enlace tal como sale del markdown, con su forma todavia sin resolver. */
export interface Enlace {
  /** El destino tal cual sale en el markdown. */
  destino: string;
  /** `markdown` para `[](...)`, `wikilink` para `[[...]]`. */
  forma: 'markdown' | 'wikilink';
}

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
  for (const m of texto.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
    const destino = m[1]!.trim();
    if (!destino || /^(https?:|#)/.test(destino)) continue;
    salida.push({ destino, forma: 'wikilink' });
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
 * - Los wikilinks son rutas del repo, y pueden venir con el prefijo del proyecto delante
 *   (`transversales/iswc-base/...`), que se quita. Un wikilink con solo el nombre
 *   (`[[playground]]`) no se puede resolver por ruta: lo resuelve el visor de docs.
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
    if (d.startsWith('/')) return relativa(resolve(raiz, d.slice(1)), raiz);
    return relativa(resolve(dirname(desde), d), raiz);
  }
  // Wikilink: ruta del repo, con el prefijo del proyecto delante si viene.
  const marca = `${basename(raiz)}/`;
  const i = d.lastIndexOf(marca);
  if (i >= 0) d = d.slice(i + marca.length);
  if (!d.includes('/')) return null; // wikilink corto: se busca por nombre (ver `enlazaA`).
  if (d.startsWith('/')) d = d.slice(1);
  return relativa(resolve(raiz, d), raiz);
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
    const rel = normaliza(e.destino, desde, raiz, e.forma);
    if (rel !== null) {
      if (rel === conExt || rel === objetivo) return true;
      continue;
    }
    // Wikilink corto: el repo puede tener un solo fichero con ese nombre.
    if (e.forma === 'wikilink' && !e.destino.includes('/')) {
      const candidatos = buscaPorNombre(raiz, e.destino);
      if (candidatos.length === 1 && candidatos[0] === conExt) return true;
    }
  }
  return false;
}

/** Los .md del repo cuyo nombre (sin extension) es `nombre`. */
function buscaPorNombre(raiz: string, nombre: string): string[] {
  const salida: string[] = [];
  const rec = (dir: string) => {
    let entradas;
    try {
      entradas = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entradas) {
      if (e.name === 'node_modules' || e.name === '.git' || e.name === 'dist') continue;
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

/** ¿Existe el fichero (relativo al repo)? */
export function existe(raiz: string, relativo: string): boolean {
  try {
    return statSync(join(raiz, relativo)).isFile();
  } catch {
    return false;
  }
}
