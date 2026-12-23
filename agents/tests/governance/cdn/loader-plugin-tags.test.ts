// @contexto INDICE.md · agents/tests/README.md
/**
 * loader-plugin-tags.test.ts — el loader carga un tag de PLUGIN por su tag (protocolo 17, sección 2).
 *
 *   (a) el REGISTRO del kit (`plugins.json`) dice qué plugin trae cada tag (repo, SHA y prefijo): lo que no está en
 *       el catálogo del kit sale de ahí;
 *   (b) `loadPlugin` acepta un plugin cuyos tags NO empiezan por su prefijo (los del ecosistema: `iswc-*`, que el
 *       kit no renombra): se declaran en `registra` y el enrutador los reconoce;
 *   (c) un plugin que no registra lo que el registro declara es un error (no un tag mudo);
 *   (d) el registro del kit es coherente: todo plugin con SHA tiene tags, y lo publicado en `dist/cdn/plugins.json`
 *       sale de `agents/scripts/quality/plugins.json`.
 *
 * Sin red: el registro se simula con un `fetch` doble y el import del loader del plugin, también.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';
import { type PluginInfo, type PluginLoaderApi } from '../../../../src/cdn/schemas.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const SHA = 'abcdef0123456789abcdef0123456789abcdef01';
const RAIZ_CDN = `https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@${SHA}/dist/cdn/`;

const Registry = {
  plugins: [
    { app: 'datos', repo: 'Jeff-Aporta/iswc-datos', sha: SHA, prefijo: 'iswdt-', tags: ['iswc-meta-list', 'iswc-ag-grid'] },
  ],
};

const ctx = {
  routeHref: (h: string) => h,
  raizPrimaria: () => RAIZ_CDN,
  cdnRoot: RAIZ_CDN,
  assetHref: (base: string, rel: string) => `${base.replace(/\/?$/, '/')}${rel}`,
};

/** Doble del loader: guarda lo que registra la capa. */
function simularLoader(): PluginLoaderApi & { registrado: Record<string, { href: string }>; cargados: string[] } {
  const registrado: Record<string, { href: string }> = {};
  const cargados: string[] = [];
  return {
    registrado, cargados,
    registerApp(map) { Object.assign(registrado, map); return this; },
    getAppComponents: () => registrado,
    load(...ids: string[]) { cargados.push(...ids); return Promise.resolve({}); },
  };
}

/** `importar` simulado: al importar el loader del plugin, este registra sus tags. */
function simularImport(L: ReturnType<typeof simularLoader>, tags: string[]) {
  const urls: string[] = [];
  return {
    urls,
    importar: async (url: string) => {
      urls.push(url);
      L.registerApp(Object.fromEntries(tags.map((t) => [t, { href: `${url}#${t}` }])));
    },
  };
}

/** `fetch` doble: devuelve el registro del kit. */
function simularFetch(registro: unknown = Registry) {
  const g = globalThis as Record<string, unknown>;
  const previo = g.fetch;
  const pedidos: string[] = [];
  g.fetch = async (url: string) => {
    pedidos.push(String(url));
    return { ok: true, json: async () => registro } as Response;
  };
  return { pedidos, restaurar: () => { g.fetch = previo; } };
}

test('gobernanza/loader-plugin-tags: el registro del kit dice que plugin trae cada tag', async () => {
  const { readRegistry, pluginOfTag } = await import('../../../../src/cdn/loader-plugin.ts');
  const registro = readRegistry(Registry);
  assert.equal(registro.length, 1);
  assert.equal(registro[0]!.app, 'datos');
  assert.equal(registro[0]!.sha, SHA);
  assert.deepEqual(registro[0]!.tags, ['iswc-meta-list', 'iswc-ag-grid']);
  assert.equal(pluginOfTag(registro, 'iswc-meta-list')?.app, 'datos');
  assert.equal(pluginOfTag(registro, 'iswc-button'), null, 'un tag del kit no es de ningún plugin');
  // Lo que no cumple el contrato se descarta (no tumba la página): SHA corto, sin tags, prefijo inválido.
  const roto = readRegistry({
    plugins: [
      { app: 'a', repo: 'x/y', sha: 'abc', prefijo: 'aa-', tags: ['iswc-x'] },
      { app: 'b', repo: 'x/y', sha: SHA, prefijo: 'bb-', tags: [] },
      { app: 'C', repo: 'x/y', sha: SHA, prefijo: 'cc-', tags: ['iswc-y'] },
      { app: 'd', repo: 'x/y', sha: SHA, prefijo: 'dd-', tags: ['iswc-z'] },
    ],
  });
  assert.deepEqual(roto.map((p) => p.app), ['d'], 'solo sobrevive la entrada que cumple el contrato');
});

test('gobernanza/loader-plugin-tags: loadPlugin acepta tags que no empiezan por el prefijo (registra)', async () => {
  const { loadExternalPlugin, reiniciarPlugins, validateOpts } = await import('../../../../src/cdn/loader-plugin.ts');
  const L = simularLoader();
  const im = simularImport(L, ['iswc-meta-list', 'iswc-ag-grid']);
  const plugins: PluginInfo[] = [];
  try {
    const info = await loadExternalPlugin(L, ctx, plugins, {
      app: 'datos', repo: 'Jeff-Aporta/iswc-datos', sha: SHA, prefijo: 'iswdt-', registra: ['iswc-meta-list', 'iswc-ag-grid'],
    }, im.importar);
    assert.deepEqual(info.tags, ['iswc-ag-grid', 'iswc-meta-list'], 'el plugin registra los tags declarados');
    assert.equal(info.prefijo, 'iswdt-');
    assert.deepEqual(im.urls, ['https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-datos@' + SHA + '/dist/cdn/iswdtLoader.min.mjs']);
  } finally {
    reiniciarPlugins(plugins);
  }
  // `registra` con un tag que el plugin no registra: error claro (no un tag mudo).
  const L2 = simularLoader();
  const im2 = simularImport(L2, ['iswc-meta-list']);
  const plugins2: PluginInfo[] = [];
  try {
    await assert.rejects(
      () => loadExternalPlugin(L2, ctx, plugins2, { app: 'datos', repo: 'Jeff-Aporta/iswc-datos', sha: SHA, prefijo: 'iswdt-', registra: ['iswc-meta-list', 'iswc-ag-grid'] }, im2.importar),
      /no registró iswc-ag-grid/,
    );
  } finally {
    reiniciarPlugins(plugins2);
  }
  // La validación: `registra` es una lista de tags y `tags` sale de ella o del prefijo.
  assert.deepEqual(validateOpts({ app: 'datos', repo: 'Jeff-Aporta/iswc-datos', sha: SHA, prefijo: 'iswdt-', registra: ['iswc-meta-list'] }).registra, ['iswc-meta-list']);
  assert.throws(() => validateOpts({ app: 'datos', repo: 'Jeff-Aporta/iswc-datos', sha: SHA, prefijo: 'iswdt-', registra: [] }), TypeError);
  assert.throws(() => validateOpts({ app: 'datos', repo: 'Jeff-Aporta/iswc-datos', sha: SHA, prefijo: 'iswdt-', registra: ['iswc-meta-list'], tags: ['iswc-otro'] }), TypeError);
});

test('gobernanza/loader-plugin-tags: pedir un tag de plugin carga su plugin (sin pedirlo a mano)', async () => {
  const { loadPluginOfTag, reiniciarPlugins } = await import('../../../../src/cdn/loader-plugin.ts');
  const L = simularLoader();
  const im = simularImport(L, ['iswc-meta-list', 'iswc-ag-grid']);
  const f = simularFetch();
  const plugins: PluginInfo[] = [];
  try {
    const info = await loadPluginOfTag(ctx, L, plugins, 'iswc-meta-list', im.importar);
    assert.ok(info, 'el tag del registro trae su plugin');
    assert.equal(info!.app, 'datos');
    assert.deepEqual(info!.tags, ['iswc-ag-grid', 'iswc-meta-list']);
    assert.deepEqual(f.pedidos, [`${RAIZ_CDN}plugins.json`], 'el registro se pide en la raíz del CDN del kit');
    assert.equal(plugins.length, 1, 'el plugin queda registrado en la página');
  } finally {
    reiniciarPlugins(plugins);
    f.restaurar();
  }
  // Un tag que no es de ningún plugin: no se carga nada (y no se rompe la página).
  const L2 = simularLoader();
  const f2 = simularFetch();
  const plugins2: PluginInfo[] = [];
  try {
    const info = await loadPluginOfTag(ctx, L2, plugins2, 'iswc-button', simularImport(L2, []).importar);
    assert.equal(info, null);
    assert.equal(plugins2.length, 0);
  } finally {
    reiniciarPlugins(plugins2);
    f2.restaurar();
  }
});

test('gobernanza/loader-plugin-tags: el registro del kit es coherente con lo publicado', () => {
  const fuente = JSON.parse(readFileSync(join(RAIZ, 'agents', 'scripts', 'quality', 'plugins.json'), 'utf8')) as {
    plugins: { app: string; sha?: string; tags?: string[]; prefijo?: string }[];
  };
  for (const p of fuente.plugins) {
    if (!p.sha) continue;
    assert.match(p.sha, /^[0-9a-f]{40}$/, `${p.app}: el SHA del pin es de 40 hex`);
    assert.ok(Array.isArray(p.tags) && p.tags.length > 0, `${p.app}: un plugin con SHA declara sus tags`);
    assert.match(p.prefijo ?? '', /^[a-z][a-z0-9]*-$/, `${p.app}: prefijo con guion final`);
  }
  const publicado = join(RAIZ, 'dist', 'cdn', 'plugins.json');
  if (!existsSync(publicado)) return;
  const dist = JSON.parse(readFileSync(publicado, 'utf8')) as { plugins: { app: string; sha: string; tags: string[] }[] };
  for (const p of dist.plugins) {
    const origen = fuente.plugins.find((x) => x.app === p.app);
    assert.ok(origen, `${p.app}: lo publicado no está en agents/scripts/quality/plugins.json`);
    assert.equal(p.sha, origen!.sha, `${p.app}: el SHA publicado es el del registro`);
    assert.deepEqual(p.tags, origen!.tags, `${p.app}: los tags publicados son los del registro`);
  }
});

export default list();
