// @contexto INDICE.md · agents/tests/README.md
/**
 * loader-plugin-externo.test.ts — `iswcLoader.cargarPlugin({ usuario, repo, sha, tipo })` (capa 2 `loader-plugin-externo`)
 * y el registro de paletas de plugins (`styles/palette-registry`).
 *
 *   (a) el núcleo pide la capa con `import()`, el build la publica, la capa no importa el núcleo y el contrato (rutas fijas)
 *       está documentado en `loader.md`;
 *   (b) la petición se valida: SHA de 40 hex (nunca rama, main ni corto), usuario y repo sin barras, `host` http(s);
 *   (c) carga OK con un manifiesto falso servido por `fetch` simulado: rutas FIJAS (`dist/cdn/plugin.json`,
 *       `palettes.json`, un solo archivo), componentes por `loadPlugin`, paletas en el registro del selector y herramientas;
 *   (d) `tipo` carga solo lo pedido; caché por SHA (manifiesto, componentes, paletas, herramientas una sola vez) y otro SHA
 *       baja otro manifiesto;
 *   (e) un manifiesto o una paleta que no cumple falla con la lista de campos (Zod); colisiones de paletas;
 *   (f) paleta por defecto y cambio en caliente (con un `document` mínimo);
 *   (d2) `paletas` en la entrada: omitido = todas, `null` = ninguna (sin bajar el archivo), `[...]` = solo esas (y se
 *       enlaza la hoja de paletas del kit); prefijo del plugin; una del kit se republica con sus mismas semillas;
 *   (g) forma declarativa: el HTML declara el plugin (`[data-iswc-plugin]`) y el loader lo carga al arrancar; una
 *       entrada rota no tumba la página.
 *
 *   (h) por dirección de API (`{ api }`): relativa, https y http en localhost; http fuera y mezcla con `sha` se rechazan; con
 *       404, JSON roto o API caída la página sigue con las paletas del kit.
 *
 * Sin red: `fetchJson`, `importar` y `loadPlugin` son dobles inyectados.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { CAPAS_LOADER } from '../../../src/cdn/build/bundle-kit.ts';
import { type PluginExternoDeps, type PluginInfo, type PluginOpts } from '../../../src/cdn/schemas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const CDN = join(import.meta.dirname ?? '.', '..', '..', '..', 'src', 'cdn');
const SHA = 'abcdef0123456789abcdef0123456789abcdef01';
const SHA2 = '0123456789abcdef0123456789abcdef01234567';
const raizDe = (sha: string) => `https://cdn.jsdelivr.net/gh/Jeff-Aporta/crm@${sha}/dist/cdn/`;
const PETICION = { usuario: 'Jeff-Aporta', repo: 'crm', sha: SHA };

const MANIFIESTO = {
  schema: 'iswc-plugin/v1', app: 'crm', repo: 'Jeff-Aporta/crm', prefijo: 'crm-', titulo: 'CRM', version: '1.2.0', loader: 'crmLoader.min.mjs',
  kit: { repo: 'Jeff-Aporta/is-webcomponents', sha: SHA2 },
  tags: { 'crm-chat': 'js/components/crm/crm-chat.min.mjs' },
  herramientas: [{ nombre: 'exportar', ruta: 'js/tools/exportar.min.mjs' }],
  vistas: { app: ['crm-chat'] },
};
const PELIGRO = { label: 'Peligro 1', mood: 'Naranja de aviso.', h: 35, s: '95%', b: '52%', tint: 0.6 };
const SUSPENDIDA = { label: 'Suspendida', h: 0, s: '0%', b: '50%', tint: 0 };

type Mundo = ReturnType<typeof mundo>;

/** Fetch, import y loadPlugin simulados; cuentan sus pedidos. */
function mundo(manifiestos: Record<string, unknown> = { [SHA]: MANIFIESTO }) {
  const pedidos: string[] = [];
  const importados: string[] = [];
  const cargas: PluginOpts[] = [];
  const respuestas: Record<string, unknown> = {};
  for (const [sha, m] of Object.entries(manifiestos)) {
    respuestas[`${raizDe(sha)}plugin.json`] = m;
    respuestas[`${raizDe(sha)}palettes.json`] = [{ value: 'crm-peligro', ...PELIGRO }, { value: 'crm-suspendida', ...SUSPENDIDA }];
  }
  const deps: PluginExternoDeps = {
    routeHref: (h) => h,
    fetchJson(url) {
      pedidos.push(url);
      return url in respuestas ? Promise.resolve(respuestas[url]) : Promise.reject(new Error('HTTP 404'));
    },
    importar(url) { importados.push(url); return Promise.resolve({ ruta: url }); },
    loadPlugin(o) {
      cargas.push(o);
      const info: PluginInfo = { app: o.app, repo: o.repo, sha: o.sha, prefijo: o.prefijo, raiz: raizDe(o.sha), tags: ['crm-chat'], alias: {} };
      return Promise.resolve(info);
    },
  };
  return { pedidos, importados, cargas, respuestas, deps };
}

async function modulos() {
  const ext = await import('../../../src/cdn/loader-plugin-externo.ts');
  const reg = await import('../../../src/styles/palette-registry.ts');
  ext.reiniciarExternos();
  reg.reiniciarPaletas();
  return { ...ext, ...reg };
}

test('gobernanza/loader-plugin-externo: el nucleo pide la capa con import(); el build la publica; las rutas fijas estan documentadas', () => {
  const nucleo = readFileSync(join(CDN, 'loader.ts'), 'utf8');
  assert.match(nucleo, /import\('@jeff-aporta\/iswc-base\/cdn\/loader-plugin-externo\.js'\)/);
  assert.doesNotMatch(nucleo, /^import\s+(?!type\b)[^;]*from\s+['"][^'"]*loader-plugin-externo/m);
  assert.ok(CAPAS_LOADER.includes('plugin-externo'), 'CAPAS_LOADER debe incluir la capa plugin-externo');
  const capa = readFileSync(join(CDN, 'loader-plugin-externo.ts'), 'utf8');
  assert.doesNotMatch(capa, /from\s+['"][^'"]*\/loader(\.js|\.ts)?['"]/, 'la capa importa el núcleo (ciclo)');
  const md = readFileSync(join(CDN, 'loader.md'), 'utf8');
  for (const clave of ['L.cargarPlugin(', 'dist/cdn/plugin.json', 'palettes.json', 'fijarPaletaDefecto', 'cambiarPaleta', 'crm-peligro', 'crm-suspendida']) {
    assert.ok(md.includes(clave), `loader.md no documenta ${clave}`);
  }
});

test('gobernanza/loader-plugin-externo: validarPeticion exige SHA de 40 hex y usuario/repo sin barras', async () => {
  const { validarPeticion } = await modulos();
  assert.deepEqual(validarPeticion({ ...PETICION, sha: SHA.toUpperCase() }), { ...PETICION, tipo: 'todo' }, 'normaliza el SHA y por defecto carga todo');
  assert.deepEqual(validarPeticion({ ...PETICION, paletas: ['*'] }).paletas, ['*'], '["*"] = todas');
  assert.throws(() => validarPeticion({ ...PETICION, paletas: null }), /paletas/, 'null no es un valor: ninguna es [] u omitir');
  assert.deepEqual(validarPeticion({ ...PETICION, paletas: ['crm-peligro'] }).paletas, ['crm-peligro']);
  const malos: Array<[string, Record<string, unknown>, RegExp]> = [
    ['SHA corto', { sha: SHA.slice(0, 7) }, /sha: SHA de 40 hex/],
    ['main', { sha: 'main' }, /sha: SHA de 40 hex/],
    ['rama', { sha: 'refs/heads/main' }, /sha/],
    ['repo con usuario', { repo: 'Jeff-Aporta/crm' }, /repo/],
    ['usuario vacio', { usuario: '' }, /usuario/],
    ['tipo ajeno', { tipo: 'todos' }, /tipo/],
    ['paleta con mayusculas', { paletas: ['Delfin'] }, /paletas/],
    ['host no http', { host: 'file:///C:/x/' }, /host/],
  ];
  for (const [que, cambio, patron] of malos) assert.throws(() => validarPeticion({ ...PETICION, ...cambio }), patron, `debio rechazar: ${que}`);
  assert.throws(() => validarPeticion(null), /falta \{ usuario, repo, sha \}/);
});

test('gobernanza/loader-plugin-externo: rutas fijas — jsDelivr con el SHA, respaldo githack, host solo en desarrollo', async () => {
  const { raicesExternas } = await modulos();
  assert.deepEqual(raicesExternas({ ...PETICION }), [raizDe(SHA), `https://raw.githack.com/Jeff-Aporta/crm/${SHA}/dist/cdn/`]);
  assert.deepEqual(raicesExternas({ ...PETICION, host: 'http://localhost:4300/dist/cdn' }), ['http://localhost:4300/dist/cdn/']);
});

test('gobernanza/loader-plugin-externo: tipo todo carga componentes, paletas (al registro del selector) y herramientas', async () => {
  const m = await modulos();
  const w: Mundo = mundo();
  const avisos: string[][] = [];
  m.escucharPaletas((v) => avisos.push(v));
  const info = await m.cargarPluginExterno({ ...PETICION, tags: ['crm-chat'], paletas: ['*'] }, w.deps);
  assert.equal(w.pedidos[0], `${raizDe(SHA)}plugin.json`, 'el manifiesto sale de la ruta fija con el SHA');
  assert.deepEqual(w.pedidos.slice(1), [`${raizDe(SHA)}palettes.json`], 'las paletas: UN archivo de ruta fija');
  assert.equal(w.cargas[0]!.app, 'crm');
  assert.equal(w.cargas[0]!.repo, 'Jeff-Aporta/crm');
  assert.equal(w.cargas[0]!.prefijo, 'crm-');
  assert.equal(w.cargas[0]!.sha, SHA);
  assert.deepEqual(w.cargas[1]!.tags, ['crm-chat'], 'los tags pedidos se cargan de inmediato');
  assert.deepEqual(info.paletas, ['crm-peligro', 'crm-suspendida']);
  assert.deepEqual(m.paletasExternas().map((p) => p.value), ['crm-peligro', 'crm-suspendida'], 'quedan en el registro que lee el selector');
  const p1 = m.paletasExternas()[0]!;
  assert.deepEqual([p1.label, p1.family, p1.h, p1.s, p1.b, p1.tint], ['Peligro 1', 'CRM', 35, '95%', '52%', 0.6], 'el grupo por defecto es el título de la app');
  assert.deepEqual(avisos, [['crm-peligro', 'crm-suspendida']], 'el selector se entera del alta');
  assert.deepEqual(w.importados, [`${raizDe(SHA)}js/tools/exportar.min.mjs`]);
  assert.deepEqual(info.herramientas, { exportar: { ruta: `${raizDe(SHA)}js/tools/exportar.min.mjs` } });
  assert.deepEqual([info.nombre, info.version, info.prefijo, info.raiz], ['crm', '1.2.0', 'crm-', raizDe(SHA)]);
  assert.deepEqual(info.cargado, { componentes: true, paletas: true, herramientas: true });
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, tags: ['crm-nada'] }, w.deps), /no trae crm-nada/);
});

test('gobernanza/loader-plugin-externo: tipo carga solo lo pedido', async () => {
  const m = await modulos();
  const w: Mundo = mundo();
  const solo = await m.cargarPluginExterno({ ...PETICION, tags: [], paletas: ['*'] }, w.deps);
  assert.deepEqual([w.cargas.length, w.importados.length], [0, 0], 'paletas no importa loader ni herramientas');
  assert.deepEqual(solo.cargado, { componentes: false, paletas: true, herramientas: false });
  const w2: Mundo = mundo();
  m.reiniciarExternos();
  m.reiniciarPaletas();
  const comp = await m.cargarPluginExterno({ ...PETICION, tipo: 'componentes' }, w2.deps);
  assert.deepEqual(w2.pedidos, [`${raizDe(SHA)}plugin.json`], 'componentes no baja paletas');
  assert.equal(m.paletasExternas().length, 0);
  assert.deepEqual([comp.cargado.componentes, comp.tags], [true, ['crm-chat']]);
  const w3: Mundo = mundo();
  m.reiniciarExternos();
  const tools = await m.cargarPluginExterno({ ...PETICION, tipo: 'herramientas' }, w3.deps);
  assert.deepEqual([w3.cargas.length, w3.importados.length, tools.cargado.herramientas], [0, 1, true]);
});

test('gobernanza/loader-plugin-externo: cache por SHA — una sola bajada por pieza; otro SHA baja otro manifiesto', async () => {
  const m = await modulos();
  const w: Mundo = mundo({ [SHA]: MANIFIESTO, [SHA2]: { ...MANIFIESTO, version: '2.0.0' } });
  await m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps);
  const total = w.pedidos.length;
  await m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps);
  await m.cargarPluginExterno({ ...PETICION, sha: SHA.toUpperCase(), paletas: ['*'] }, w.deps);
  await m.cargarPluginExterno({ ...PETICION, tipo: 'herramientas' }, w.deps);
  assert.equal(w.pedidos.length, total, 'repetir (o pedir un tipo ya cargado) no vuelve a la red');
  assert.equal(w.importados.length, 1);
  assert.equal(w.cargas.length, 1);
  const otro = await m.cargarPluginExterno({ ...PETICION, sha: SHA2, paletas: ['*'] }, w.deps);
  assert.equal(otro.version, '2.0.0', 'otro SHA = otro manifiesto');
  assert.ok(w.pedidos.includes(`${raizDe(SHA2)}plugin.json`));
  assert.deepEqual(m.paletasExternas().map((p) => p.value), ['crm-peligro', 'crm-suspendida'], 'el mismo plugin reemplaza sus paletas sin chocar consigo mismo');
  // Un fallo no se cachea: tras reparar el manifiesto se reintenta.
  const w2: Mundo = mundo({});
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno(PETICION, w2.deps), /no se pudo bajar dist\/cdn\/plugin\.json/);
  const w3: Mundo = mundo();
  assert.ok((await m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w3.deps)).paletas.length === 2);
});

test('gobernanza/loader-plugin-externo: un manifiesto que no cumple falla con los campos (Zod)', async () => {
  const m = await modulos();
  const malos: Array<[string, unknown, RegExp]> = [
    ['esquema ajeno', { ...MANIFIESTO, schema: 'otro/v9' }, /schema/],
    ['prefijo del kit', { ...MANIFIESTO, prefijo: 'iswc-' }, /prefijo: iswc- es del kit/],
    ['prefijo sin guion', { ...MANIFIESTO, prefijo: 'crm' }, /prefijo/],
    ['loader con otro nombre', { ...MANIFIESTO, loader: 'x.min.mjs' }, /loader: debe ser crmLoader\.min\.mjs/],
    ['tag fuera del prefijo', { ...MANIFIESTO, tags: { 'iswc-button': 'x.mjs' } }, /tags\.iswc-button: el tag debe empezar por crm-/],
    ['herramienta con ..', { ...MANIFIESTO, herramientas: [{ nombre: 'x', ruta: '../x.mjs' }] }, /herramientas\.0\.ruta/],
    ['sin tags', { ...MANIFIESTO, tags: undefined }, /tags/],
  ];
  for (const [que, manifiesto, patron] of malos) {
    const w: Mundo = mundo({ [SHA]: manifiesto });
    m.reiniciarExternos();
    await assert.rejects(() => m.cargarPluginExterno(PETICION, w.deps), patron, que);
  }
  const ajeno: Mundo = mundo({ [SHA]: { ...MANIFIESTO, repo: 'otro/repo' } });
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno(PETICION, ajeno.deps), /declara el repo otro\/repo, no Jeff-Aporta\/crm/);
  const sinPaletas: Mundo = mundo();
  delete sinPaletas.respuestas[`${raizDe(SHA)}palettes.json`];
  m.reiniciarExternos();
  const todo = await m.cargarPluginExterno(PETICION, sinPaletas.deps);
  assert.deepEqual(todo.paletas, [], 'sin pedir paletas no se baja palettes.json (lo mínimo por defecto)');
  assert.ok(!sinPaletas.pedidos.some((u) => u.endsWith('palettes.json')), 'sin paletas pedidas no se toca palettes.json');
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, sinPaletas.deps), /no publica paletas/);
});

test('gobernanza/loader-plugin-externo: paletas invalidas o repetidas se rechazan', async () => {
  const m = await modulos();
  const w: Mundo = mundo();
  const archivo = (cambio: Record<string, unknown>) => [{ value: 'crm-peligro', ...PELIGRO, ...cambio }];
  w.respuestas[`${raizDe(SHA)}palettes.json`] = archivo({ h: 400 });
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps), /palettes\.json no cumple: 0\.h/);
  w.respuestas[`${raizDe(SHA)}palettes.json`] = archivo({ s: 'rojo' });
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps), /s: porcentaje/);
  w.respuestas[`${raizDe(SHA)}palettes.json`] = archivo({ value: 'peligro' });
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps), /la paleta peligro debe empezar por crm-/, 'sin el prefijo del plugin');
  // Choque con una paleta del kit (otras semillas).
  w.respuestas[`${raizDe(SHA)}palettes.json`] = archivo({ value: 'delfin' });
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps), /la paleta delfin ya es del kit/);
  // Choque con otro plugin.
  m.reiniciarExternos();
  m.reiniciarPaletas();
  m.registrarPaletas('otro/app', [{ value: 'crm-peligro', label: 'x', family: 'x', origin: '', mood: '', h: 1, s: '1%', b: '1%' }]);
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, mundo().deps), /ya la registró otro\/app/);
});

test('gobernanza/loader-plugin-externo: la entrada elige sus paletas — omitido o [] ninguna, ["*"] todas, lista solo esas', async () => {
  const m = await modulos();
  const w: Mundo = mundo();
  let hojas = 0;
  w.deps.hojaPaletas = () => { hojas++; };
  const info = await m.cargarPluginExterno({ ...PETICION, tags: ['crm-chat'], paletas: ['crm-suspendida'] }, w.deps);
  assert.deepEqual(w.pedidos.slice(1), [`${raizDe(SHA)}palettes.json`], 'baja el archivo único');
  assert.deepEqual(m.paletasExternas().map((p) => p.value), ['crm-suspendida'], 'el selector solo ve la pedida');
  assert.deepEqual(info.paletas, ['crm-suspendida']);
  assert.equal(hojas, 1, 'registrar paletas enlaza palettes.min.css (la capa que deriva los colores)');
  // Omitido: lo mínimo, ni el archivo ni la hoja.
  m.reiniciarExternos();
  m.reiniciarPaletas();
  const w2: Mundo = mundo();
  let hojas2 = 0;
  w2.deps.hojaPaletas = () => { hojas2++; };
  const nada = await m.cargarPluginExterno({ ...PETICION, tags: ['crm-chat'] }, w2.deps);
  assert.deepEqual(w2.pedidos, [`${raizDe(SHA)}plugin.json`], 'sin paletas no se baja palettes.json');
  assert.deepEqual([nada.cargado.componentes, nada.cargado.paletas, m.paletasExternas().length, hojas2], [true, false, 0, 0]);
  // Lista vacía: igual que omitirla.
  m.reiniciarExternos();
  const w3: Mundo = mundo();
  const vacia = await m.cargarPluginExterno({ ...PETICION, paletas: [] }, w3.deps);
  assert.deepEqual([vacia.paletas, m.paletasExternas().length, w3.pedidos.length], [[], 0, 1]);
  // ["*"]: todas (modo dev).
  m.reiniciarExternos();
  const todas = await m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, mundo().deps);
  assert.deepEqual(todas.paletas, ['crm-peligro', 'crm-suspendida']);
  // Una paleta que el plugin no publica.
  m.reiniciarExternos();
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['crm-nada'] }, mundo().deps), /no publica la paleta crm-nada/);
  // Pedidas a un plugin sin palettes.json.
  m.reiniciarExternos();
  const sin = mundo();
  delete sin.respuestas[`${raizDe(SHA)}palettes.json`];
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['crm-peligro'] }, sin.deps), /no publica paletas/);
});

test('gobernanza/loader-plugin-externo: una paleta del kit se republica solo con sus mismas semillas', async () => {
  const m = await modulos();
  const kit = JSON.parse(readFileSync(join(CDN, '..', 'styles', 'palettes.json'), 'utf8')) as Record<string, unknown>[];
  const { PaletaPluginSchema } = await import('../../../src/cdn/schemas.ts');
  const rotas = kit.filter((p) => !PaletaPluginSchema.safeParse(p).success).map((p) => p.value);
  assert.deepEqual(rotas, [], 'las 25 del kit cumplen el esquema de paleta de plugin (un plugin las republica tal cual)');
  const delfin = kit.find((p) => p.value === 'delfin')!;
  const w = mundo();
  w.respuestas[`${raizDe(SHA)}palettes.json`] = [delfin];
  const info = await m.cargarPluginExterno({ ...PETICION, paletas: ['delfin'] }, w.deps);
  assert.deepEqual(info.paletas, ['delfin'], 'copia exacta del kit: se registra');
  const p = m.paletasExternas()[0]!;
  assert.deepEqual([p.label, p.family], [delfin.label, delfin.family], 'conserva nombre y familia del kit');
  m.reiniciarExternos();
  m.reiniciarPaletas();
  w.respuestas[`${raizDe(SHA)}palettes.json`] = [{ ...delfin, h: 0 }];
  await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['delfin'] }, w.deps), /la paleta delfin ya es del kit/, 'otras semillas: no se redefine');
});

test('gobernanza/loader-plugin-externo: paleta por defecto y cambio en caliente', async () => {
  const g = globalThis as Record<string, unknown>;
  const original = g.document;
  const hoja = { dataset: {} as Record<string, string>, textContent: '', isConnected: true, remove() { this.isConnected = false; } };
  const eventos: string[] = [];
  g.document = {
    documentElement: { dataset: {} as Record<string, string> },
    head: { appendChild: (n: unknown) => n },
    createElement: () => hoja,
    dispatchEvent: (e: Event) => { eventos.push(e.type); return true; },
  };
  try {
    const m = await modulos();
    const raiz = (g.document as { documentElement: { dataset: Record<string, string> } }).documentElement.dataset;
    m.fijarPaletaDefecto('crm-peligro');
    assert.equal(m.paletaDefecto(), 'crm-peligro');
    assert.equal(raiz.palette, undefined, 'el plugin aún no llegó: no se pinta una paleta sin CSS');
    m.fijarPaletaDefecto('turquesa');
    assert.equal(raiz.palette, 'turquesa', 'una del kit se aplica ya (sin elección del usuario)');
    m.fijarPaletaDefecto('crm-peligro');
    const w: Mundo = mundo();
    await m.cargarPluginExterno({ ...PETICION, paletas: ['*'] }, w.deps);
    assert.equal(raiz.palette, 'crm-peligro', 'al llegar el plugin se aplica el defecto fijado antes');
    await m.cargarPluginExterno({ ...PETICION, paletas: ['*'], paletaDefecto: 'crm-suspendida' }, w.deps);
    assert.equal(m.paletaDefecto(), 'crm-suspendida');
    assert.equal(raiz.palette, 'crm-suspendida');
    assert.match(hoja.textContent, /\[data-palette="crm-peligro"\]\{--iswc-brand-h:35;--iswc-brand-s:95%;--iswc-brand-b:52%;--iswc-contrast-h:35;/);
    assert.match(hoja.textContent, /\[data-palette="crm-suspendida"\]\{--iswc-brand-h:0;--iswc-brand-s:0%;.*--iswc-tint:0;--iswc-font-tint:0\}/, 'tinte 0 = grises');
    assert.ok(eventos.includes('iswc-palettes-change'), 'el documento recibe el aviso');
    m.cambiarPaleta('crm-peligro');
    assert.equal(raiz.palette, 'crm-peligro', 'cambio en caliente');
    assert.throws(() => m.cambiarPaleta('Rojo Fuerte'), /value inválido/);
    await assert.rejects(() => m.cargarPluginExterno({ ...PETICION, paletas: ['*'], paletaDefecto: 'nada' }, w.deps), /no es del kit ni de este plugin/);
  } finally {
    if (original === undefined) delete g.document;
    else g.document = original;
  }
});

test('gobernanza/loader-plugin-externo: la forma declarativa carga lo que declara el HTML (una entrada rota no tumba)', async () => {
  const m = await modulos();
  const w: Mundo = mundo({ [SHA]: MANIFIESTO, [SHA2]: MANIFIESTO });
  const nodos = [
    { tagName: 'SCRIPT', texto: JSON.stringify({ ...PETICION, tags: ['crm-chat'], paletas: ['*'] }), attr: null as string | null },
    { tagName: 'SCRIPT', texto: JSON.stringify([{ ...PETICION, sha: SHA2, tags: [], paletas: ['*'] }]), attr: null as string | null },
    { tagName: 'SCRIPT', texto: '{ roto', attr: null as string | null },
    { tagName: 'DIV', texto: '', attr: JSON.stringify({ ...PETICION, sha: 'corto' }) },
  ];
  const raiz = {
    querySelectorAll: (sel: string) => {
      assert.equal(sel, '[data-iswc-plugin]', 'el loader lee los bloques declarativos por su atributo');
      return nodos.map((n) => ({
        tagName: n.tagName,
        textContent: n.texto,
        getAttribute: (a: string) => (a === 'data-iswc-plugin' ? n.attr : null),
      }));
    },
  } as unknown as ParentNode;
  const r = await m.cargarDeclarativos(w.deps, raiz);
  assert.equal(r.cargados.length, 2, 'las dos entradas válidas se cargan');
  assert.equal(r.errores.length, 2, 'el bloque roto y el SHA corto no tumban la página');
  assert.match(r.errores[0].error.message, /no es JSON válido/);
  assert.match(r.errores[1].error.message, /sha: SHA de 40 hex/);
  assert.deepEqual(r.cargados[0].cargado, { componentes: true, paletas: true, herramientas: true });
  assert.deepEqual(r.cargados[1].cargado, { componentes: false, paletas: true, herramientas: false }, 'la segunda entrada pide solo paletas');
  assert.deepEqual(r.cargados[0].paletas, ['crm-peligro', 'crm-suspendida']);
  assert.ok(w.pedidos.includes(`${raizDe(SHA)}plugin.json`) && w.pedidos.includes(`${raizDe(SHA2)}plugin.json`), 'cada entrada baja su manifiesto');
  // El núcleo arranca solo con los bloques declarados.
  const nucleo = readFileSync(join(CDN, 'loader.ts'), 'utf8');
  assert.match(nucleo, /data-iswc-plugin/, 'el núcleo busca los bloques declarativos');
  assert.match(nucleo, /cargarDeclarativos/, 'el núcleo los carga al arrancar');
});

test('gobernanza/loader-plugin-externo: la forma declarativa basta — el núcleo observa la página y enlaza la hoja de paletas', () => {
  const nucleo = readFileSync(join(CDN, 'loader.ts'), 'utf8');
  const arranque = nucleo.slice(nucleo.indexOf("if (!document.querySelector('[data-iswc-plugin]')) return;"));
  assert.match(arranque.slice(0, 400), /iswcLoader\.observar\(\)/, 'con bloque declarativo el autoloader arranca solo (sin script de la app)');
  assert.match(nucleo, /hojaPaletas: \(\) => \{ void injectCdnStylesheet\('palettes\.min\.css'\)/, 'registrar paletas enlaza palettes.min.css');
  assert.match(nucleo, /if \(doc && observadorDoc\) return observadorDoc;/, 'observar() del documento es uno por página');
  // Lo que el usuario elige (tema, paleta, Panda) persiste en TODA app: el núcleo lo aplica al arrancar.
  assert.match(nucleo, /import\('(?:\.\.\/core|@jeff-aporta\/iswc-base\/core)\/app-init\.js'\)\.then\(\(\{ leerAppCfg, initApp/, 'el núcleo restaura iswc:app-cfg al arrancar');
});

test('gobernanza/loader-plugin-externo: leerDeclarativos acepta un objeto o una lista y salta lo vacío', async () => {
  const m = await modulos();
  const raiz = {
    querySelectorAll: () => [
      { tagName: 'SCRIPT', textContent: JSON.stringify({ usuario: 'Jeff-Aporta' }), getAttribute: () => null },
      { tagName: 'SCRIPT', textContent: '   ', getAttribute: () => null },
      { tagName: 'SCRIPT', textContent: JSON.stringify([{ usuario: 'a' }, { usuario: 'b' }]), getAttribute: () => null },
    ],
  } as unknown as ParentNode;
  const leidas = m.leerDeclarativos(raiz);
  assert.equal(leidas.length, 3, 'el bloque vacío se salta; la lista se despliega');
  assert.deepEqual(leidas.map((l) => l.entrada), [{ usuario: 'Jeff-Aporta' }, { usuario: 'a' }, { usuario: 'b' }]);
  assert.equal(leidas[0].error, undefined);
});

const API = 'https://api.taller.co/api/cdn/';

/** `document` mínimo con la dirección de la página: la base de un `api` relativo. */
async function enPagina<T>(baseURI: string, fn: () => T | Promise<T>): Promise<T> {
  const g = globalThis as Record<string, unknown>;
  const original = g.document;
  g.document = { baseURI };
  try {
    return await fn();
  } finally {
    g.document = original;
  }
}

/** Raíz con bloques declarativos `<script data-iswc-plugin>`. */
const paginaCon = (...bloques: unknown[]) => ({
  querySelectorAll: () => bloques.map((b) => ({ tagName: 'SCRIPT', textContent: JSON.stringify(b), getAttribute: () => null })),
} as unknown as ParentNode);

test('gobernanza/loader-plugin-externo: api — relativa a la pagina, https, o http solo en localhost', async () => {
  const { validarPeticion, claveDeEntrada } = await modulos();
  const esperado = (api: string) => ({ api, usuario: '', repo: api, host: api, sha: '', tipo: 'todo' });
  await enPagina('https://taller.co/panel/index.html', () => {
    assert.deepEqual(validarPeticion({ api: '/api/cdn/' }), esperado('https://taller.co/api/cdn/'));
    assert.deepEqual(validarPeticion({ api: 'cdn' }), esperado('https://taller.co/panel/cdn/'), 'sin barra final se añade');
    assert.equal(claveDeEntrada({ api: '/api/cdn' }), claveDeEntrada({ api: 'https://taller.co/api/cdn/' }), 'la clave es la dirección normalizada');
  });
  assert.deepEqual(validarPeticion({ api: API }), esperado(API));
  assert.deepEqual(validarPeticion({ api: 'http://localhost:4300/api/cdn/' }), esperado('http://localhost:4300/api/cdn/'));
  await enPagina('https://taller.co/', () => {
    for (const mala of ['http://api.taller.co/api/cdn/', 'http://localhost.taller.co/', 'file:///C:/x/', 'data:text/plain,x', 'javascript:1']) {
      assert.throws(() => validarPeticion({ api: mala }), /api: solo https/, `debio rechazar ${mala}`);
      assert.equal(claveDeEntrada({ api: mala }), '', 'una entrada sin origen no se espera');
    }
  });
  assert.throws(() => validarPeticion({ api: '' }), /api/);
});

test('gobernanza/loader-plugin-externo: api no se mezcla con usuario, repo, sha, host ni ruta', async () => {
  const { validarPeticion } = await modulos();
  assert.throws(() => validarPeticion({ api: API, sha: SHA }), /api no se mezcla con sha/);
  assert.throws(() => validarPeticion({ api: API, ...PETICION }), /api no se mezcla con usuario, repo, sha/);
  assert.throws(() => validarPeticion({ api: API, host: API }), /host/);
  assert.throws(() => validarPeticion({ api: API, ruta: 'x/' }), /ruta/);
});

test('gobernanza/loader-plugin-externo: api — mismos archivos que un repo, una sola vez por direccion', async () => {
  const m = await modulos();
  const w: Mundo = mundo({});
  w.respuestas[`${API}plugin.json`] = MANIFIESTO;
  w.respuestas[`${API}palettes.json`] = [{ value: 'crm-peligro', ...PELIGRO }];
  const info = await m.cargarPluginExterno({ api: API, tags: ['crm-chat'], paletas: ['*'] }, w.deps);
  assert.deepEqual([info.api, info.raiz, info.sha, info.paletas], [API, API, '', ['crm-peligro']]);
  assert.deepEqual(info.cargado, { componentes: true, paletas: true, herramientas: true });
  assert.deepEqual([w.cargas[0]!.host, w.cargas[0]!.repo, w.cargas[0]!.sha], [API, API, ''], 'los componentes salen de la misma dirección');
  assert.deepEqual(w.importados, [`${API}js/tools/exportar.min.mjs`]);
  await m.cargarPluginExterno({ api: API.slice(0, -1), paletas: ['*'] }, w.deps);
  assert.deepEqual(w.pedidos.toSorted(), [`${API}palettes.json`, `${API}plugin.json`], 'sin barra es la misma dirección: no se repite');
});

test('gobernanza/loader-plugin-externo: api — se revalida por ETag, nunca force-cache; el SHA sigue en force-cache', async () => {
  const m = await modulos();
  const g = globalThis as { fetch: typeof fetch };
  const original = g.fetch;
  const modos: Record<string, string | undefined> = {};
  g.fetch = ((url: string, o?: RequestInit) => {
    modos[url] = o?.cache;
    return Promise.resolve(new Response(JSON.stringify(MANIFIESTO)));
  }) as typeof fetch;
  try {
    const { fetchJson: _sin, ...deps } = mundo().deps;
    await m.cargarPluginExterno({ api: API }, deps);
    await m.cargarPluginExterno(PETICION, deps);
  } finally {
    g.fetch = original;
  }
  assert.equal(modos[`${API}plugin.json`], 'no-cache');
  assert.equal(modos[`${raizDe(SHA)}plugin.json`], 'force-cache');
});

test('gobernanza/loader-plugin-externo: api — con 404, JSON roto o API caida la pagina sigue con las paletas del kit', async () => {
  const m = await modulos();
  const g = globalThis as { fetch: typeof fetch };
  const original = g.fetch;
  const casos: Array<[string, () => Promise<Response>, RegExp]> = [
    ['404', () => Promise.resolve(new Response('no', { status: 404 })), /404/],
    ['JSON roto', () => Promise.resolve(new Response('{ roto')), /plugin\.json/],
    ['caida', () => Promise.reject(new TypeError('Failed to fetch')), /Failed to fetch/],
  ];
  const { fetchJson: _sin, ...deps } = mundo().deps;
  try {
    for (const [que, responder, patron] of casos) {
      m.reiniciarExternos();
      const avisos: Array<[string, boolean]> = [];
      g.fetch = (() => responder()) as typeof fetch;
      const r = await m.cargarDeclarativos({ ...deps, registro: (c, ok) => { avisos.push([c, ok]); } }, paginaCon({ api: API, paletas: ['*'] }));
      assert.equal(r.cargados.length, 0, que);
      assert.match(r.errores[0]!.error.message, patron, `${que}: el fallo queda en errores`);
      assert.deepEqual(avisos, [[`${API}@`, false]], `${que}: se suelta la espera del registro`);
      assert.equal(m.paletasExternas().length, 0, `${que}: ninguna paleta a medias`);
      assert.ok(m.listarPaletas().includes('delfin'), `${que}: siguen las del kit`);
    }
  } finally {
    g.fetch = original;
  }
});

test('gobernanza/loader-plugin-externo: api — loadPlugin importa el registrador desde la direccion', async () => {
  const { cargarPlugin, reiniciarPlugins, validarOpts } = await import('../../../src/cdn/loader-plugin.ts');
  reiniciarPlugins();
  const importados: string[] = [];
  const registro: Record<string, { href: string }> = {};
  const api = { registerApp: () => undefined, getAppComponents: () => ({ ...registro }), load: () => Promise.resolve() };
  const opts = { app: 'crm', repo: API, sha: '', host: API, prefijo: 'crm-' };
  const info = await cargarPlugin(api, { routeHref: (h) => h }, [], opts, (u) => {
    importados.push(u);
    registro['crm-chat'] = { href: u };
    return Promise.resolve({});
  });
  assert.deepEqual(importados, [`${API}crmLoader.min.mjs`]);
  assert.deepEqual(info.tags, ['crm-chat']);
  assert.throws(() => validarOpts({ ...opts, host: undefined }), /repo/, 'sin host sigue exigiendo dueño/repo');
  assert.throws(() => validarOpts({ ...opts, repo: 'a/b' }), /sha/, 'un repo sigue exigiendo SHA');
  reiniciarPlugins();
});

export default lista();
