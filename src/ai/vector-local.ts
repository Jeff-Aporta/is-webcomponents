// @contexto INDICE.md · src/ai/README.md
/**
 * vector-local.ts — vectores de consultas en el navegador, para cualquier componente que busque. Usa el motor `embed`, así
 * que la herramienta y la búsqueda comparten modelo. Si el modelo no está (el usuario lo pospuso o no bajó), devuelve null y
 * quien llama sigue por palabra: la búsqueda nunca se rompe.
 */
import { openCorpus } from './aplanado.js';
import { herramienta } from './herramientas.js';
import { motor } from './motores.js';
import { ORDER_DEFECTO, sortAplanado } from './order.js';
import type { AjusteOrder, CorpusAplanado, CorpusAplanadoJson, Motor, OrderResult } from './schemas.ts';

/** Tope de memoria: una sesión de búsqueda no repite más consultas que esto. */
const TOPE_CACHE = 200;

let pospuesto = false;
const cache = new Map<string, Promise<Float32Array | null>>();
const corpora = new Map<string, Promise<CorpusAplanado>>();

/** Modelo listo, o null si no está: no se le vuelve a preguntar en esta visita. */
function preparar(): Promise<Motor | null> {
  if (pospuesto) return Promise.resolve(null);
  return motor({ ...herramienta('embed'), nombre: 'la búsqueda inteligente' }).catch(() => {
    pospuesto = true;
    return null;
  });
}

/** Vector normalizado de una consulta; null si el modelo no está. */
export async function vectorLocal(text: string): Promise<Float32Array | null> {
  const m = await preparar();
  if (!m?.vectorizar) return null;
  if (!cache.has(text)) {
    if (cache.size >= TOPE_CACHE) cache.delete(cache.keys().next().value!);
    cache.set(text, m.vectorizar([text]).then((v) => v[0] ?? null).catch(() => null));
  }
  return cache.get(text)!;
}

/** Carga (una vez por URL) un corpus horneado. */
export function loadCorpus<M = Record<string, unknown>>(url: string | URL): Promise<CorpusAplanado<M>> {
  const k = String(url);
  if (!corpora.has(k)) {
    const carga = fetch(k).then((r) => {
      if (!r.ok) throw new Error(`corpus ${k}: ${r.status}`);
      return r.json();
    }).then((j: CorpusAplanadoJson) => openCorpus(j));
    carga.catch(() => corpora.delete(k));
    corpora.set(k, carga);
  }
  return corpora.get(k)! as Promise<CorpusAplanado<M>>;
}

/** Ordena un corpus por significado. Null si el modelo no está: quien llama deja su orden por palabra. */
export async function sortPorSentido<M>(corpus: CorpusAplanado<M>, consulta: string, ajuste: AjusteOrder = ORDER_DEFECTO): Promise<OrderResult<M>[] | null> {
  const vector = await vectorLocal(consulta);
  return vector && sortAplanado(corpus, consulta, vector, ajuste);
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `loadCorpus` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarCorpus = loadCorpus;

/**
 * @deprecated Renombrado a `sortPorSentido` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ordenarPorSentido = sortPorSentido;
