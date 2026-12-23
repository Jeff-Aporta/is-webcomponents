// @contexto INDICE.md · agents/tests/README.md
/**
 * icon-plugin-base.test.ts — la base de iconos de un plugin SOLO se usa si el plugin la declara.
 *
 * QUÉ se prueba (caja negra: la red simulada registra cada petición):
 *   (a) un plugin SIN declaración (`iconos` ausente en su manifiesto) NO publica iconos: el núcleo no pide
 *       NADA a su carpeta (ni el índice `icons.json` ni un SVG): cero 404;
 *   (b) un plugin CON declaración (`iconos: "src/assets/iconify/"`) publica su base y lee su índice una vez;
 *   (c) un ícono que la base declara se pide a ESA base (no a la API).
 *
 * Uso:  deno task test -- --solo=icon-plugin-base
 */
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { type PluginInfo, type PluginLoaderApi } from '../../../src/cdn/schemas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const SHA = 'abcdef0123456789abcdef0123456789abcdef01';
const RAIZ = `https://cdn.jsdelivr.net/gh/Jeff-Aporta/crm@${SHA}/dist/cdn/`;
const ICONS_BASE = `https://cdn.jsdelivr.net/gh/Jeff-Aporta/crm@${SHA}/src/assets/iconify/`;

/** Doble del loader: el import simulado "registra" un tag del plugin. */
function apiDoble(): PluginLoaderApi {
  const registrado: Record<string, { href: string }> = {};
  return {
    registerApp(map) { Object.assign(registrado, map); return this; },
    getAppComponents: () => registrado,
    load: () => Promise.resolve({}),
  };
}

/** Red simulada: cada URL pide 404 salvo la del índice y la del SVG que la base declara. */
function redSimulada(indice: string[] | null) {
  const requests: string[] = [];
  const f = (async (entrada: string | URL) => {
    const url = String(entrada);
    requests.push(url);
    if (url.endsWith('icons.json')) return indice ? Response.json(indice) : new Response('no', { status: 404 });
    if (url.endsWith('/mdi/home.svg')) return new Response('<svg xmlns="http://www.w3.org/2000/svg"><title>home</title></svg>');
    return new Response('no', { status: 404 });
  }) as typeof fetch;
  return { f, requests };
}

/** Carga un plugin (declarando o no sus iconos) y devuelve lo que el cargador hizo. */
async function loadFixture(iconos?: string): Promise<{ plugins: PluginInfo[], readBases: string[] }> {
  const { cargarPlugin, reiniciarPlugins } = await import('../../../src/cdn/loader-plugin.ts');
  reiniciarPlugins();
  const plugins: PluginInfo[] = [];
  const readBases: string[] = [];
  const api = apiDoble();
  const importar = (url: string): Promise<unknown> => {
    api.registerApp({ 'crm-chat': { href: `${url}#chat` } });
    return Promise.resolve({});
  };
  const readIndex = (base: string): Promise<string[] | null> => { readBases.push(base); return Promise.resolve(null); };
  await cargarPlugin(api, { routeHref: (h: string) => h }, plugins, {
    app: 'crm', repo: 'Jeff-Aporta/crm', sha: SHA, prefijo: 'crm-', ...(iconos ? { iconos } : {}),
  }, importar, readIndex);
  return { plugins, readBases };
}

test('componentes/icon-plugin-base: un plugin sin declaracion de iconos no genera peticiones a su carpeta', async () => {
  const { plugins, readBases } = await loadFixture();
  const g = globalThis as { iswcIconBases?: string[] };
  try {
    assert.equal(plugins.length, 1, 'el plugin se cargo');
    assert.deepEqual(readBases, [], 'no se lee ningun indice: el plugin no publica iconos');
    assert.deepEqual(g.iswcIconBases ?? [], [], 'no se publica ninguna base de iconos');
    // Y al pedir un icono, nada se pide a la carpeta del plugin.
    const { f, requests } = redSimulada(null);
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = f;
    try {
      const { clearRawCache, clearPersistedIcons, resolveIconRaw } = await import('../../../src/core/icon-loader.ts');
      clearRawCache();
      clearPersistedIcons();
      const aviso = console.warn;
      console.warn = () => {};
      try {
        await resolveIconRaw('mdi', 'home');
      } finally {
        console.warn = aviso;
      }
      assert.deepEqual(requests.filter((u) => u.includes('/src/assets/iconify/')), [], 'cero peticiones a la carpeta del plugin');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  } finally {
    delete g.iswcIconBases;
  }
});

test('componentes/icon-plugin-base: un plugin que declara iconos publica su base y lee su indice una vez', async () => {
  const g = globalThis as { iswcIconBases?: string[] };
  try {
    const { readBases } = await loadFixture('src/assets/iconify/');
    assert.deepEqual(g.iswcIconBases, [ICONS_BASE], 'la base declarada se publica');
    assert.deepEqual(readBases, [ICONS_BASE], 'su indice se lee una vez');
  } finally {
    delete g.iswcIconBases;
  }
});

test('componentes/icon-plugin-base: un icono que la base declara se pide a esa base', async () => {
  const g = globalThis as { iswcIconBases?: string[] };
  try {
    await loadFixture('src/assets/iconify/');
    const { f, requests } = redSimulada(['mdi:home']);
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = f;
    try {
      const { clearRawCache, clearPersistedIcons, resolveIconRaw } = await import('../../../src/core/icon-loader.ts');
      clearRawCache();
      clearPersistedIcons();
      const svg = await resolveIconRaw('mdi', 'home');
      assert.match(String(svg), /<title>home/);
      assert.deepEqual(requests, [`${ICONS_BASE}icons.json`, `${ICONS_BASE}mdi/home.svg`], 'el indice y el SVG, de la base que lo declara');
      assert.deepEqual(requests.filter((p) => p.includes('api.iconify.design')), [], 'no hace falta la API');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  } finally {
    delete g.iswcIconBases;
  }
});

export default lista();
