// @contexto INDICE.md · agents/tests/README.md
/**
 * icon-indice.test.ts — el icon-loader resuelve cada icono con el ÍNDICE de la base (`<base>icons.json`), sin sondear.
 *
 * QUÉ se prueba (caja negra, `fetch` simulado que registra cada petición):
 *   (a) un icono que solo tiene la base del segundo plugin se pide UNA vez, a esa base: ni un solo 404 en el camino;
 *   (b) un icono que ninguna base lista cae a la API de Iconify sin tocar las bases (ni 404 ni petición de más);
 *   (c) una base sin índice NO se toca: no publica iconos y no recibe ni una petición;
 *   (d) el índice de cada base se lee una sola vez por página;
 *   (e) `publicarBaseDeIconos` (el cargador de plugins) lee el índice de la base que publica y no repite la lectura.
 */
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { clearPersistedIcons, clearRawCache, resolveIconRaw } from '../../../src/core/icon-loader.ts';
import { publicarBaseDeIconos } from '../../../src/cdn/loader-plugin.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const KIT = 'https://cdn.example.test/gh/kit@a/src/assets/iconify/';
const DATA = 'https://cdn.example.test/gh/data@b/src/assets/iconify/';
const VIEJO = 'https://cdn.example.test/gh/viejo@c/src/assets/iconify/';
const SVG = (n: string) => `<svg xmlns="http://www.w3.org/2000/svg"><title>${n}</title></svg>`;

/** Mundo simulado: cada base con su índice (o sin él) y los SVG que de verdad tiene. */
function mundo(bases: Record<string, { indice?: string[], tiene: string[] }>) {
  const pedidos: { url: string, estado: number }[] = [];
  const f = (async (entrada: string | URL) => {
    const url = String(entrada);
    const respuesta = (): Response => {
      for (const [base, m] of Object.entries(bases)) {
        if (!url.startsWith(base)) continue;
        const resto = url.slice(base.length);
        if (resto === 'icons.json') return m.indice ? Response.json(m.indice) : new Response('no', { status: 404 });
        const id = resto.replace(/\.svg$/, '').replace('/', ':');
        return m.tiene.includes(id) ? new Response(SVG(id)) : new Response('no', { status: 404 });
      }
      if (url.startsWith('https://api.iconify.design/')) return new Response(SVG('api'));
      return new Response('no', { status: 404 });
    };
    const r = respuesta();
    pedidos.push({ url, estado: r.status });
    return r;
  }) as typeof fetch;
  return { f, pedidos };
}

async function conMundo<T>(bases: string[], m: ReturnType<typeof mundo>, cuerpo: () => Promise<T>): Promise<T> {
  const fetchOriginal = globalThis.fetch;
  const docOriginal = Object.getOwnPropertyDescriptor(globalThis, 'document');
  globalThis.fetch = m.f;
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { documentElement: { dataset: { icons: bases[0] } } } });
  (globalThis as { iswcIconBases?: string[] }).iswcIconBases = bases.slice(1);
  clearRawCache();
  clearPersistedIcons();
  try {
    return await cuerpo();
  } finally {
    globalThis.fetch = fetchOriginal;
    if (docOriginal) Object.defineProperty(globalThis, 'document', docOriginal);
    else delete (globalThis as { document?: unknown }).document;
    delete (globalThis as { iswcIconBases?: string[] }).iswcIconBases;
    clearRawCache();
    clearPersistedIcons();
  }
}

test('icon-indice (a): el icono del segundo plugin se pide a su base, sin un solo 404', async () => {
  const m = mundo({
    [KIT]: { indice: ['mdi:home'], tiene: ['mdi:home'] },
    [DATA]: { indice: ['mdi:broom', 'mdi:dock-left'], tiene: ['mdi:broom', 'mdi:dock-left'] },
  });
  await conMundo([KIT, DATA], m, async () => {
    assert.match(String(await resolveIconRaw('mdi', 'broom')), /<title>mdi:broom/);
    assert.match(String(await resolveIconRaw('mdi', 'home')), /<title>mdi:home/);
    assert.match(String(await resolveIconRaw('mdi', 'dock-left')), /<title>mdi:dock-left/);
  });
  assert.deepEqual(m.pedidos.filter((p) => p.estado >= 400), [], 'ninguna petición falló');
  const svgs = m.pedidos.filter((p) => p.url.endsWith('.svg')).map((p) => p.url);
  assert.deepEqual(svgs, [`${DATA}mdi/broom.svg`, `${KIT}mdi/home.svg`, `${DATA}mdi/dock-left.svg`], 'un SVG por icono, de la base que lo lista');
});

test('icon-indice (b): un icono que ninguna base lista va a la API sin tocar las bases', async () => {
  const m = mundo({ [KIT]: { indice: ['mdi:home'], tiene: ['mdi:home'] }, [DATA]: { indice: ['mdi:broom'], tiene: ['mdi:broom'] } });
  const avisos: string[] = [];
  const aviso = console.warn;
  console.warn = (...a: unknown[]) => { avisos.push(a.join(' ')); };
  try {
    await conMundo([KIT, DATA], m, async () => {
      assert.match(String(await resolveIconRaw('mdi', 'zzz')), /<title>api/);
    });
  } finally {
    console.warn = aviso;
  }
  assert.deepEqual(m.pedidos.filter((p) => p.estado >= 400), []);
  assert.equal(m.pedidos.filter((p) => p.url.endsWith('zzz.svg')).length, 1, 'solo la API pide el SVG');
  assert.equal(avisos.length, 1, 'un aviso «falta en local»');
});

test('icon-indice (c): una base sin índice no se toca (cero peticiones a esa carpeta)', async () => {
  const m = mundo({
    [KIT]: { indice: ['mdi:home'], tiene: ['mdi:home'] },
    [VIEJO]: { tiene: ['mdi:star'] },
  });
  const aviso = console.warn;
  console.warn = () => {};
  try {
    await conMundo([KIT, VIEJO], m, async () => {
      assert.match(String(await resolveIconRaw('mdi', 'star')), /<title>api/);
    });
  } finally {
    console.warn = aviso;
  }
  const sondeos = m.pedidos.filter((p) => p.url.endsWith('.svg') && !p.url.includes('api.iconify.design')).map((p) => p.url);
  assert.deepEqual(sondeos, [], 'una base sin índice no publica iconos: no se le pide ningún SVG');
  assert.deepEqual(m.pedidos.filter((p) => p.url === `${VIEJO}icons.json`).length, 1, 'su índice se lee una vez y basta');
});

test('icon-indice (d): cada índice se lee una sola vez por página', async () => {
  const m = mundo({ [KIT]: { indice: ['mdi:a', 'mdi:b', 'mdi:c'], tiene: ['mdi:a', 'mdi:b', 'mdi:c'] } });
  await conMundo([KIT], m, async () => {
    await Promise.all(['a', 'b', 'c'].map((n) => resolveIconRaw('mdi', n)));
  });
  assert.equal(m.pedidos.filter((p) => p.url === `${KIT}icons.json`).length, 1);
});

test('icon-indice (e): el cargador de plugins lee el índice de la base que publica, una sola vez', async () => {
  const g = globalThis as { iswcIconBases?: string[], __iswcIcons?: { indices?: Record<string, Promise<string[] | null>> } };
  const raiz = 'https://cdn.example.test/gh/data@b/dist/cdn/';
  const leidos: string[] = [];
  try {
    const leer = (base: string) => { leidos.push(base); return Promise.resolve(['mdi:broom']); };
    publicarBaseDeIconos(raiz, 'src/assets/iconify/', leer);
    publicarBaseDeIconos(raiz, 'src/assets/iconify/', leer);
    assert.deepEqual(g.iswcIconBases, [DATA]);
    assert.deepEqual(leidos, [DATA], 'una lectura, no dos');
    assert.deepEqual(await g.__iswcIcons!.indices![DATA], ['mdi:broom']);
  } finally {
    delete g.iswcIconBases;
    if (g.__iswcIcons) g.__iswcIcons.indices = {};
  }
});

export default lista();
