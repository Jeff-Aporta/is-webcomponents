// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
// contrato-rendimiento.test.ts — guardián del CONTRATO DE RENDIMIENTO del CRM (el del kit:
// `src/cdn/loader.md` §CONTRATO de rendimiento). El CRM se sirve con `construirApp` y además se publica como
// plugin: tiene que cumplir LO MISMO que el kit.
//
//   [W-PLAT-10] el manifiesto publica el cierre de cada tag (deps), la lista de chunks (chunks) y el hash de
//               contenido (hashes): sin eso, quien lo carga los descubre tag a tag (cascada) y no puede invalidar su caché
//   [W-PLAT-10] todo lo que el manifiesto declara está publicado, y el hash coincide con el archivo (no miente)
//   [W-PLAT-10] la paleta de MARCA de la app sale como paleta de plugin (se publica y se cachea con el resto)
//   [HS-PLAT-06] cada HTML precarga el cierre del kit y de la app, y ningún módulo de la app se carga por
//               <script> sin modulepreload previo (una cascada)
import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';
import { hashPorRuta } from '@jeff-aporta/iswc-base/build/hash.ts';
import { PREFIJO } from '../../src/js/kit-tags.ts';

const raiz = new URL('../../', import.meta.url);
const rutaCdn = new URL('dist/cdn/', raiz);
const MARCA_INICIO = '<template data-iswc="precarga:inicio"></template>';
const MARCA_FIN = '<template data-iswc="precarga:fin"></template>';

const leer = (url: URL): Promise<string | null> => Deno.readTextFile(url).catch(() => null);
const existe = (url: URL): Promise<boolean> => Deno.stat(url).then(() => true).catch(() => false);

type Manifiesto = { schema: string; app: string; repo: string; prefijo: string; version?: string; ruta?: string; loader?: string; tags: Record<string, string>; deps?: Record<string, string[]>; chunks?: string[]; hashes?: Record<string, string>; paletas?: { nombre: string; ruta: string }[]; vistas?: Record<string, string[]>; };

async function manifiesto(): Promise<Manifiesto> {
  const texto = await leer(new URL('plugin.json', rutaCdn));
  if (texto === null) throw new Error('falta dist/cdn/plugin.json: ejecuta deno task build');
  return JSON.parse(texto) as Manifiesto;
}

/** Los HTML de la app que llevan el bloque de precarga: la portada y las vistas (`view/**`). */
async function htmls(): Promise<{ rel: string; cuerpo: string }[]> {
  const salida: { rel: string; cuerpo: string }[] = [];
  const recorrer = async (prefijo: string, profundo: boolean) => {
    let entradas: Deno.DirEntry[];
    try {
      entradas = [...Deno.readDirSync(new URL(prefijo, raiz))];
    } catch {
      return;
    }
    for (const e of entradas) {
      if (!e.isFile || !e.name.endsWith('.html')) continue;
      const rel = prefijo ? `${prefijo}/${e.name}` : e.name;
      const cuerpo = await leer(new URL(rel, raiz));
      if (cuerpo !== null && cuerpo.includes(MARCA_INICIO)) salida.push({ rel, cuerpo });
    }
    if (!profundo) return;
    for (const e of entradas) {
      if (!e.isDirectory) continue;
      await recorrer(prefijo ? `${prefijo}/${e.name}` : e.name, true);
    }
  };
  await recorrer('', false);
  await recorrer('view', true);
  return salida;
}

export default definirPruebas([
  {
    nombre: 'plugin W-PLAT-10 el manifiesto publica el cierre de cada tag, los chunks y los hashes',
    categoria: 'how',
    async correr({ expect }) {
      const m = await manifiesto();
      const tags = Object.keys(m.tags);
      expect('deps', tags.filter((t) => !(t in (m.deps ?? {}))).join(', ') || 'ninguno', 'un tag sin cierre (deps)');
      expect('chunks', (m.chunks ?? []).length > 0 ? 'ok' : 'ninguno', 'el manifiesto no declara la lista de chunks');
      const hashes = m.hashes ?? {};
      const sinHash: string[] = [];
      if (m.loader && !hashes[m.loader]) sinHash.push(m.loader);
      for (const href of Object.values(m.tags)) if (!hashes[href.split('?')[0]!]) sinHash.push(href.split('?')[0]!);
      for (const p of m.paletas ?? []) if (!hashes[p.ruta]) sinHash.push(p.ruta);
      expect('hashes', sinHash.join(', ') || 'ninguno', 'ficheros sin hash de contenido');
    },
  },
  {
    nombre: 'plugin W-PLAT-10 todo lo declarado está publicado y el hash coincide con el archivo',
    categoria: 'how',
    async correr({ expect }) {
      const m = await manifiesto();
      const rutas = new Set<string>();
      for (const href of Object.values(m.tags)) rutas.add(href.split('?')[0]!);
      for (const lista of Object.values(m.deps ?? {})) for (const r of lista) rutas.add(r);
      for (const c of m.chunks ?? []) rutas.add(c);
      for (const p of m.paletas ?? []) rutas.add(p.ruta);
      const faltan: string[] = [];
      for (const r of rutas) if (r && !(await existe(new URL(r, rutaCdn)))) faltan.push(r);
      expect('rutas', faltan.join(', ') || 'ninguna', 'el manifiesto apunta a algo no publicado');
      const mentirosos: string[] = [];
      for (const [rel, hash] of Object.entries(m.hashes ?? {})) {
        const url = new URL(rel, rutaCdn);
        if (!(await existe(url))) continue;
        const cuerpo = (await leer(url)) ?? '';
        if (hashPorRuta(rel, cuerpo) !== hash) mentirosos.push(rel);
      }
      expect('hash', mentirosos.join(', ') || 'ninguno', 'el hash no coincide con el archivo publicado');
    },
  },
  {
    nombre: 'plugin W-PLAT-10 la paleta de marca de la app sale como paleta de plugin',
    categoria: 'how',
    async correr({ expect }) {
      const m = await manifiesto();
      const paletas = m.paletas ?? [];
      expect('paletas', paletas.length > 0 ? 'ok' : 'ninguna', 'el manifiesto no declara la paleta de marca');
      for (const p of paletas) {
        expect(`paleta ${p.nombre}`, await existe(new URL(p.ruta, rutaCdn)), `no existe dist/cdn/${p.ruta}`);
      }
    },
  },
  {
    nombre: 'plugin HS-PLAT-06 cada HTML precarga el cierre del kit y el de la app, sin cascadas',
    categoria: 'how',
    async correr({ expect }) {
      const paginas = await htmls();
      expect('html', paginas.length > 0 ? 'ok' : 'ninguno', 'ningún HTML lleva el bloque de precarga');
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
        expect(`${rel} app`, precargas.some((h) => h.includes('/dist/cdn/')), 'no precarga ningún módulo de la app');
        const scripts = [...cuerpo.matchAll(/<script\s[^>]*type="module"[^>]*src="([^"]+)"/g)].map((m) => m[1]!);
        const sinPreload = scripts.filter((s) => s.includes('/dist/cdn/') && !s.includes(`${PREFIJO}Loader.min.mjs`) && !precargas.includes(s));
        expect(`${rel} cascada`, sinPreload.join(', ') || 'ninguno', 'un módulo se carga sin modulepreload previo');
      }
    },
  },
]);
