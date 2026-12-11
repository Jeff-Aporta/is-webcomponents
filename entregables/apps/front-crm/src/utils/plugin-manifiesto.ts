// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
/**
 * plugin-manifiesto.ts — completa el `plugin.json` que escribe `construirApp` con lo que el contrato
 * `iswc-plugin/v1` del CRM necesita y el build del kit todavia no recibe: `version`, `ruta` y `vistas`, más el
 * CONTRATO DE RENDIMIENTO (`deps`, `chunks`, `hashes`), que es lo que hace que otra app cargue el CRM con el
 * mismo arranque y la misma caché que el kit.
 *
 *   `deno task build` -> `construirApp` escribe `dist/cdn/plugin.json` (schema, app, repo, prefijo,
 *   loader, kit, tags y deps) -> esta funcion le agrega:
 *
 *     version   la del contrato publico (`src/js/consts/plugin.ts`), para que otra app sepa que monta;
 *     ruta      la carpeta publicada dentro del repo (`front-crm/dist/cdn/`): el repo es un monorepo;
 *     vistas    vista -> tags de esa vista, derivado de `kit-tags.ts` (una sola fuente: si un tag entra o
 *               sale, el manifiesto y la galeria cambian solos);
 *     deps      el cierre de CADA tag (sus chunks): quien carga el CRM los precarga de una vez, en vez de
 *               descubrirlos tag a tag (cascada);
 *     chunks    TODOS los chunks del CRM (una sola rafaga de `modulepreload`);
 *     hashes    el hash de contenido de lo que se publica (el `?v=`): sin hash no hay cache invalidable.
 *
 * Es ADITIVO y no reescribe nada de lo que ya trae el manifiesto. Cuando el build del kit acepte `version` y
 * `vistas` en `plugin`, esta funcion se borra y el build los pasa directo (ver specs/loader-plugin.md).
 */
import type { VistasPlugin } from "./schemas/plugin-manifiesto.schemas.js";
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashPorRuta } from '@jeff-aporta/iswc-base/build/hash.ts';
import { APP_TAGS, PREFIJO, VIEW_TAGS } from '../js/kit-tags.ts';
import { PLUGIN_RUTA, PLUGIN_VERSION } from '../js/consts/plugin.ts';

/** Vista -> tags de la vista; `app` agrupa los transversales (`crm-app`, `crm-acceso`, ...). */

/** Las vistas del manifiesto, derivadas del registro unico de tags (`kit-tags.ts`). */
export function vistasDelPlugin(): VistasPlugin {
  return {
    app: [...APP_TAGS],
    ...Object.fromEntries(Object.entries(VIEW_TAGS).map(([vista, tags]) => [vista, [...tags]])),
  };
}

/** Los hashes de contenido que el build ya calculo (`asset-hashes.json`): la fuente de verdad del `?v=`. */
function hashesDelBuild(salida: string): Record<string, string> {
  const ruta = join(salida, 'asset-hashes.json');
  if (!existsSync(ruta)) return {};
  const crudo = JSON.parse(readFileSync(ruta, 'utf8')) as { files?: Record<string, string> };
  return crudo.files ?? {};
}

/** El cierre de cada tag (sus chunks), del grafo que dejo el build (`deps.json`). */
function cierresPorTag(salida: string): Record<string, string[]> {
  const ruta = join(salida, 'deps.json');
  if (!existsSync(ruta)) return {};
  const crudo = JSON.parse(readFileSync(ruta, 'utf8')) as { tags?: Record<string, string[]> };
  const out: Record<string, string[]> = {};
  for (const [tag, cierre] of Object.entries(crudo.tags ?? {})) {
    out[tag] = (cierre ?? []).filter((r) => r.startsWith('_chunks/'));
  }
  return out;
}

/** El hash de contenido de un archivo publicado (el del kit: `hashPorRuta`); `null` si no esta. */
function hashDe(salida: string, rel: string): string | null {
  const abs = join(salida, rel);
  if (!existsSync(abs)) return null;
  return hashPorRuta(rel, readFileSync(abs, 'utf8'));
}

/**
 * Lee el `plugin.json` que dejo `construirApp` en `<raiz>/<salida>/plugin.json`, comprueba que las
 * vistas solo nombran tags que el manifiesto trae y lo reescribe con `version`, `ruta`, `vistas` y el
 * contrato de rendimiento (`deps`, `chunks`, `hashes`).
 * Lanza si falta el manifiesto o si un tag de una vista no esta publicado: un manifiesto que miente rompe a
 * quien monta el CRM.
 */
export function completarManifiesto(raiz: string, salida = 'dist/cdn'): void {
  const dir = join(raiz, salida);
  const ruta = join(dir, 'plugin.json');
  const previo = JSON.parse(readFileSync(ruta, 'utf8')) as Record<string, unknown> & {
    tags?: Record<string, string>;
    deps?: Record<string, string[]>;
    chunks?: string[];
    hashes?: Record<string, string>;
  };
  const tags = previo.tags ?? {};
  const vistas = vistasDelPlugin();
  const faltan: string[] = [];
  for (const [vista, lista] of Object.entries(vistas)) {
    for (const tag of lista) {
      if (!tag.startsWith(`${PREFIJO}-`)) throw new Error(`plugin-manifiesto: ${tag} de la vista ${vista} no lleva el prefijo ${PREFIJO}-`);
      if (!(tag in tags)) faltan.push(`${vista}: ${tag}`);
    }
  }
  if (faltan.length) throw new Error(`plugin-manifiesto: tags de vista sin manifiesto -> ${faltan.join(', ')}`);

  // El cierre de cada tag (R2): quien carga el CRM precarga entrada + chunks de una vez.
  const cierres = cierresPorTag(dir);
  const deps: Record<string, string[]> = {};
  for (const tag of Object.keys(tags)) deps[tag] = previo.deps?.[tag] ?? cierres[tag] ?? [];
  const chunks = [...new Set([...(previo.chunks ?? []), ...Object.values(deps).flat()])].sort();

  // El hash de contenido (R3/R4): el del build para lo que ya sello, y el del kit para lo demas (los chunks
  // y las paletas, que el build no sello porque se escriben despues).
  const delBuild = hashesDelBuild(dir);
  const hashes: Record<string, string> = { ...delBuild };
  const paletas = Array.isArray(previo.paletas) ? (previo.paletas as { ruta: string }[]) : [];
  for (const rel of [...Object.values(tags).map((t) => t.split('?')[0]!), ...chunks, ...paletas.map((p) => p.ruta)]) {
    if (hashes[rel]) continue;
    const h = hashDe(dir, rel);
    if (h) hashes[rel] = h;
  }
  // El hash sale del MISMO kit que el build (el pin): si no coinciden, el manifiesto mentiria.
  const control = Object.keys(delBuild).find((rel) => hashDe(dir, rel) !== null);
  if (control && hashDe(dir, control) !== delBuild[control]) {
    throw new Error(`plugin-manifiesto: el hash de ${control} no coincide con el del build: el algoritmo no es el del kit`);
  }

  writeFileSync(ruta, JSON.stringify({
    ...previo,
    version: PLUGIN_VERSION,
    ruta: PLUGIN_RUTA,
    vistas,
    deps,
    chunks,
    hashes: { ...hashes, ...(previo.hashes ?? {}) },
  }));
}
