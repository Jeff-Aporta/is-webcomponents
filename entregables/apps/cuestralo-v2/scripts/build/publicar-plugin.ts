// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
/**
 * publicar-plugin.ts — publica la app como PLUGIN de sí misma (contrato `iswc-plugin/v1` del kit).
 *
 * Corre DESPUÉS del build (`deno task build` → `scripts/build/build-app.ts`): `construirApp` borra `dist/cdn/`
 * antes de construir, así que lo que la app publica como plugin se escribe al final.
 *
 * Qué escribe en `dist/cdn/` (rutas fijas y homogéneas, las que lee `iswcLoader.cargarPlugin`):
 *
 *   plugin.json              el manifiesto: `app`, `repo`, `prefijo`, `loader`, `kit`, `tags`, `deps`, `chunks`,
 *                            `hashes` y `paletas`
 *   palettes/<nombre>.json   una paleta por archivo (las semillas de la marca de la app)
 *
 * El manifiesto lleva el CONTRATO DE RENDIMIENTO del kit (src/cdn/loader.md §CONTRATO de rendimiento):
 *
 *   deps     el cierre de CADA tag (sus chunks): quien carga el plugin sabe de antemano qué precargar, sin
 *            descubrirlo tag a tag (cascada).
 *   chunks   TODOS los chunks de la app: salen en una sola ráfaga, en paralelo con el loader del plugin.
 *   hashes   el hash de contenido de lo que se publica (el `?v=`): sin hash no hay caché invalidable.
 *
 * Con esto la app se puede consumir desde otra con `iswcLoader.cargarPlugin({ usuario, repo, sha, tipo })`:
 * el manifiesto y las paletas salen de `gh/<usuario>/<repo>@<sha>/dist/cdn/…`, sin rutas locales entre repos.
 */
import { hashPorRuta } from '@jeff-aporta/iswc-base/build/hash.ts';
import { AppConfigSchema, PaletaSchema, type AppConfig, type Paleta } from '../../src/js/consts/schemas/m2.schemas.ts';
import { ISWC_LOADER_HREF } from '../../src/js/iswc.ts';
import { mapaRutas, PREFIJO } from '../../src/js/kit-tags.ts';

const RAIZ = new URL('../../', import.meta.url);
const ruta = (rel: string) => new URL(rel, RAIZ);

/** El SHA de 40 hex con el que se construyó la app (el pin del kit). */
function pinDelKit(): string {
  const m = ISWC_LOADER_HREF.match(/@([0-9a-f]{40})/i);
  return m?.[1] ?? '';
}

/** Los hashes de contenido del build (`?v=`), para sellar las rutas como hace el registrador. */
async function hashes(): Promise<Record<string, string>> {
  try {
    const crudo = JSON.parse(await Deno.readTextFile(ruta('dist/cdn/asset-hashes.json'))) as { files?: Record<string, string> };
    return crudo.files ?? {};
  } catch {
    return {};
  }
}

/** El hash de contenido de un archivo publicado (el del kit: `hashPorRuta`); `null` si no está. */
function hashDe(rel: string): string | null {
  try {
    return hashPorRuta(rel, Deno.readTextFileSync(ruta(`dist/cdn/${rel}`)));
  } catch {
    return null;
  }
}

/**
 * El cierre de cada tag (sus chunks), del grafo que dejó el build (`deps.json`): el mapa del que el loader
 * saca el `modulepreload`. Sin esto, quien carga el plugin descubre los chunks al vuelo (cascada).
 */
function cierres(): Record<string, string[]> {
  try {
    const crudo = JSON.parse(Deno.readTextFileSync(ruta('dist/cdn/deps.json'))) as { tags?: Record<string, string[]> };
    const out: Record<string, string[]> = {};
    for (const [tag, cierre] of Object.entries(crudo.tags ?? {})) {
      out[tag] = (cierre ?? []).filter((r) => r.startsWith('_chunks/'));
    }
    return out;
  } catch {
    return {};
  }
}

/** La configuración de la app (ya horneada: trae la paleta con sus semillas). */
async function config(): Promise<AppConfig> {
  const crudo = JSON.parse(await Deno.readTextFile(ruta('app.config.json'))) as unknown;
  const r = AppConfigSchema.safeParse(crudo);
  if (!r.success) throw new Error('app.config.json no cumple AppConfigSchema');
  return r.data;
}

/** Las paletas de la app (`apps/palettes/<nombre>.json`). */
async function paletas(): Promise<Paleta[]> {
  const salida: Paleta[] = [];
  try {
    for (const nombre of Deno.readDirSync(ruta('apps/palettes'))) {
      if (!nombre.isFile || !nombre.name.endsWith('.json')) continue;
      const crudo = JSON.parse(await Deno.readTextFile(ruta(`apps/palettes/${nombre.name}`))) as unknown;
      const r = PaletaSchema.safeParse(crudo);
      if (!r.success) throw new Error(`apps/palettes/${nombre.name} no cumple PaletaSchema`);
      if (r.data.value !== nombre.name.slice(0, -5)) throw new Error(`la paleta ${nombre.name} declara value=${r.data.value}`);
      salida.push(r.data);
    }
  } catch (e) {
    if (e instanceof Deno.errors.NotFound) return [];
    throw e;
  }
  return salida;
}

/** Publica el manifiesto y las paletas. */
export async function publicarPlugin(): Promise<void> {
  const cfg = await config();
  const plugin = cfg.plugin;
  if (!plugin) {
    console.log('[plugin] la app no declara plugin: no se publica manifiesto');
    return;
  }
  const v = await hashes();
  const sello = (rel: string): string => (v[rel] ? `${rel}?v=${v[rel]}` : rel);
  const sinSello = (url: string): string => url.split('?')[0]!;

  // Las paletas: una por archivo, en la ruta fija `palettes/<nombre>.json`.
  await Deno.mkdir(ruta('dist/cdn/palettes/'), { recursive: true });
  const declaradas: { nombre: string; ruta: string }[] = [];
  for (const p of await paletas()) {
    await Deno.writeTextFile(ruta(`dist/cdn/palettes/${p.value}.json`), `${JSON.stringify(p, null, 2)}\n`);
    declaradas.push({ nombre: p.value, ruta: `palettes/${p.value}.json` });
  }

  // Los tags de la app: su ruta PUBLICADA (la del registrador, `…/<tag>.min.mjs`), sellada con el
  // `?v=` del build. OJO: la ruta del manifiesto es la que se pide por red, no la del código fuente.
  const tags: Record<string, string> = {};
  for (const [tag, rel] of Object.entries(mapaRutas())) {
    const publicado = rel.replace(/\.js$/, '.min.mjs');
    tags[tag] = sello(publicado);
  }

  // El CIERRE de cada tag y la lista de chunks (contrato de rendimiento): quien carga el plugin los
  // precarga de una vez (una ráfaga), en paralelo con su loader, y no los descubre tag a tag.
  const cierresPorTag = cierres();
  const deps: Record<string, string[]> = {};
  for (const tag of Object.keys(tags)) deps[tag] = cierresPorTag[tag] ?? [];
  const chunks = [...new Set(Object.values(deps).flat())].sort();

  // El HASH de contenido de lo que se publica: el del build (`asset-hashes.json`) para lo que ya selló, y
  // el del kit para lo que se escribió después (los chunks y las paletas).
  const hashesFinales: Record<string, string> = { ...v };
  for (const rel of [...Object.values(tags).map(sinSello), ...chunks, ...declaradas.map((p) => p.ruta)]) {
    if (hashesFinales[rel]) continue;
    const h = hashDe(rel);
    if (h) hashesFinales[rel] = h;
  }
  // El hash sale del MISMO kit que el build (el pin): si no coinciden, el manifiesto mentiría.
  const control = Object.keys(v).find((rel) => hashDe(rel) !== null);
  if (control && hashDe(control) !== v[control]) {
    throw new Error(`[plugin] el hash de ${control} (${hashDe(control)}) no coincide con el del build (${v[control]}): el algoritmo no es el del kit`);
  }

  const manifiesto = {
    schema: 'iswc-plugin/v1',
    app: plugin.repo,
    repo: `${plugin.usuario}/${plugin.repo}`,
    prefijo: `${PREFIJO}-`,
    titulo: cfg.nombre || plugin.repo,
    loader: `${PREFIJO}Loader.min.mjs`,
    kit: { repo: 'Jeff-Aporta/is-webcomponents', sha: pinDelKit() },
    tags,
    deps,
    ...(chunks.length ? { chunks } : {}),
    hashes: hashesFinales,
    ...(declaradas.length ? { paletas: declaradas } : {}),
  };
  await Deno.writeTextFile(ruta('dist/cdn/plugin.json'), `${JSON.stringify(manifiesto, null, 2)}\n`);
  console.log(`[plugin] ${manifiesto.repo} · ${Object.keys(tags).length} tags · ${chunks.length} chunks · ${declaradas.length} paletas · hash publicado`);
}

if (import.meta.main) {
  try {
    await publicarPlugin();
  } catch (e) {
    console.error(`[plugin] ERROR: ${e instanceof Error ? e.message : String(e)}`);
    Deno.exit(1);
  }
}
