// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
/**
 * contrato-rendimiento.test.ts — guardián del CONTRATO DE RENDIMIENTO de la app (el del kit:
 * `src/cdn/loader.md` §CONTRATO de rendimiento). Una app que se sirve con `construirApp` y además se publica
 * como plugin tiene que cumplir LO MISMO que el kit:
 *
 *   - el manifiesto `plugin.json` publica el cierre de cada tag (`deps`), la lista de chunks (`chunks`) y el
 *     hash de contenido (`hashes`): sin eso, quien carga el plugin los descubre tag a tag (cascada) y no puede
 *     invalidar su caché;
 *   - todo lo que el manifiesto declara está publicado, y el hash coincide con el archivo (el manifiesto no miente);
 *   - cada HTML precarga el cierre de la app y del kit, y ningún módulo de la app se carga por `<script>` sin
 *     `modulepreload` previo (una cascada).
 *
 * Sin red y sin navegador: se mira lo publicado (`dist/cdn/`).
 */
import { hashPorRuta } from '@jeff-aporta/iswc-base/build/hash.ts';
import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';
import { mapaRutas, PREFIJO } from '../../src/js/kit-tags.ts';

const raiz = new URL('../../', import.meta.url);
const salida = new URL('dist/cdn/', raiz);
const MARCA_INICIO = '<template data-iswc="precarga:inicio"></template>';
const MARCA_FIN = '<template data-iswc="precarga:fin"></template>';

const texto = (rel: string): string | null => {
  try {
    return Deno.readTextFileSync(new URL(rel, raiz));
  } catch {
    return null;
  }
};

const existe = (rel: string): boolean => {
  try {
    Deno.statSync(new URL(rel, raiz));
    return true;
  } catch {
    return false;
  }
};

const json = <T>(rel: string): T | null => {
  const t = texto(rel);
  if (t === null) return null;
  try {
    return JSON.parse(t) as T;
  } catch {
    return null;
  }
};

/** Los HTML de la app que llevan el bloque de precarga: la portada y las vistas (`view/**`). */
function htmls(): { rel: string; cuerpo: string }[] {
  const salida: { rel: string; cuerpo: string }[] = [];
  const recorrer = (prefijo: string, profundo: boolean) => {
    let entradas: Deno.DirEntry[];
    try {
      entradas = [...Deno.readDirSync(new URL(prefijo, raiz))];
    } catch {
      return;
    }
    for (const e of entradas) {
      const rel = prefijo ? `${prefijo}/${e.name}` : e.name;
      if (e.isDirectory) {
        if (profundo) recorrer(rel, true);
        continue;
      }
      if (!e.name.endsWith('.html')) continue;
      const cuerpo = texto(rel);
      if (cuerpo !== null && cuerpo.includes(MARCA_INICIO)) salida.push({ rel, cuerpo });
    }
  };
  recorrer('', false);
  recorrer('view', true);
  return salida;
}

type Manifiesto = { schema?: string; app?: string; repo?: string; prefijo?: string; loader?: string; tags?: Record<string, string>; deps?: Record<string, string[]>; chunks?: string[]; hashes?: Record<string, string>; paletas?: { nombre: string; ruta: string }[]; };

const manifiesto = (): Manifiesto | null => json<Manifiesto>('dist/cdn/plugin.json');
const sinSello = (url: string): string => url.split('?')[0]!;

export default definirPruebas([
  {
    nombre: 'el manifiesto del plugin publica el cierre de cada tag, los chunks y los hashes',
    categoria: 'how',
    async correr({ expect }) {
      const m = manifiesto();
      expect('plugin.json', m !== null, 'no existe dist/cdn/plugin.json');
      if (!m) return;
      expect('schema', m.schema === 'iswc-plugin/v1', `schema "${m.schema}"`);
      expect('prefijo', m.prefijo === `${PREFIJO}-`, `prefijo "${m.prefijo}"`);
      expect('loader', m.loader === `${PREFIJO}Loader.min.mjs`, `loader "${m.loader}"`);
      const tags = Object.keys(m.tags ?? {});
      expect('tags', tags.length > 0, 'el manifiesto no declara tags');
      const deps = m.deps ?? {};
      const sinCierre = tags.filter((t) => !(t in deps));
      expect('deps', sinCierre.length === 0, `sin cierre (deps): ${sinCierre.join(', ')}`);
      expect('chunks', (m.chunks ?? []).length > 0, 'el manifiesto no declara la lista de chunks');
      const hashes = m.hashes ?? {};
      const sinHash: string[] = [];
      if (m.loader && !hashes[m.loader]) sinHash.push(m.loader);
      for (const t of tags) {
        const href = m.tags![t]!;
        if (!hashes[sinSello(href)]) sinHash.push(sinSello(href));
      }
      for (const p of m.paletas ?? []) if (!hashes[p.ruta]) sinHash.push(p.ruta);
      expect('hashes', sinHash.length === 0, `sin hash de contenido: ${sinHash.join(', ')}`);
    },
  },
  {
    nombre: 'todo lo que el manifiesto declara está publicado y su hash coincide',
    categoria: 'how',
    async correr({ expect }) {
      const m = manifiesto();
      if (!m) return;
      const rutas = new Set<string>();
      for (const href of Object.values(m.tags ?? {})) rutas.add(sinSello(href));
      for (const lista of Object.values(m.deps ?? {})) for (const r of lista) rutas.add(r);
      for (const c of m.chunks ?? []) rutas.add(c);
      for (const p of m.paletas ?? []) rutas.add(p.ruta);
      const faltan = [...rutas].filter((r) => r && !existe(`dist/cdn/${r}`));
      expect('rutas', faltan.length === 0, `no publicadas: ${faltan.join(', ')}`);
      const hashes = m.hashes ?? {};
      const mentirosos: string[] = [];
      for (const [rel, hash] of Object.entries(hashes)) {
        const cuerpo = texto(`dist/cdn/${rel}`);
        if (cuerpo === null) continue;
        if (hashPorRuta(rel, cuerpo) !== hash) mentirosos.push(rel);
      }
      expect('hash', mentirosos.length === 0, `el hash no coincide con el archivo: ${mentirosos.join(', ')}`);
    },
  },
  {
    nombre: 'la paleta de marca de la app se publica como paleta de plugin',
    categoria: 'how',
    async correr({ expect }) {
      const m = manifiesto();
      if (!m) return;
      const paletas = m.paletas ?? [];
      expect('paletas', paletas.length > 0, 'el manifiesto no declara paletas');
      for (const p of paletas) {
        expect(`paleta ${p.nombre}`, existe(`dist/cdn/${p.ruta}`), `no existe dist/cdn/${p.ruta}`);
      }
    },
  },
  {
    nombre: 'cada HTML precarga el cierre del kit y el de la app, sin cascadas',
    categoria: 'how',
    async correr({ expect }) {
      const paginas = htmls();
      expect('html', paginas.length > 0, 'ningún HTML lleva el bloque de precarga');
      for (const { rel, cuerpo } of paginas) {
        const ini = cuerpo.indexOf(MARCA_INICIO);
        const fin = cuerpo.indexOf(MARCA_FIN);
        if (ini < 0 || fin < ini) {
          expect(`${rel} bloque`, false, 'el bloque de precarga está incompleto');
          continue;
        }
        const bloque = cuerpo.slice(ini, fin);
        expect(`${rel} kit`, bloque.includes('core/loader.min.mjs'), 'no precarga el loader del kit');
        const precargas = [...bloque.matchAll(/<link\s[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)].map((m) => m[1]!);
        const deLaApp = precargas.filter((h) => h.includes('/dist/cdn/'));
        expect(`${rel} app`, deLaApp.length > 0, 'no precarga ningún módulo de la app');
        // Cascada: un módulo de la app cargado por <script> sin modulepreload previo.
        const scripts = [...cuerpo.matchAll(/<script\s[^>]*type="module"[^>]*src="([^"]+)"/g)].map((m) => m[1]!);
        const sinPreload = scripts.filter((s) => s.includes('/dist/cdn/') && !s.includes(`${PREFIJO}Loader.min.mjs`) && !precargas.includes(s));
        expect(`${rel} cascada`, sinPreload.length === 0, `módulo sin precarga: ${sinPreload.join(', ')}`);
      }
    },
  },
  {
    nombre: 'el registro de tags de la app y el del manifiesto son el mismo',
    categoria: 'how',
    async correr({ expect }) {
      const m = manifiesto();
      if (!m) return;
      const delRegistro = Object.keys(mapaRutas()).sort();
      const delManifiesto = Object.keys(m.tags ?? {}).sort();
      expect('tags', JSON.stringify(delRegistro) === JSON.stringify(delManifiesto), `registro ${delRegistro.length} · manifiesto ${delManifiesto.length}`);
    },
  },
]);
