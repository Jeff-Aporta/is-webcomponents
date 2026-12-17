// @contexto INDICE.md · agents/tests/README.md
/**
 * loader-fase-declarativa.test.ts — la FASE DE REGISTRO: cuando la página DECLARA sus plugins
 * (`<script type="application/json" data-iswc-plugin>`), su DECLARACIÓN manda sobre el REGISTRO del kit (que va
 * una ronda por detrás).
 *
 *   (a) el núcleo tiene la fase y la consulta ANTES de mirar el registro del kit;
 *   (b) la capa 2 avisa al núcleo cuando el plugin queda REGISTRADO (ok=true) y cuando su entrada se cierra sin
 *       registrar componentes (ok=false) — así la espera del núcleo no se cuelga;
 *   (c) las entradas declarativas se cargan EN PARALELO: el registro de una no puede depender de los componentes de
 *       otra (si A espera a B y B a A, se deadlockean);
 *   (d) una entrada rota no tumba la página: cierra su espera y queda en `errores`.
 *
 * Sin red: `fetchJson`, `importar` y `loadPlugin` son dobles inyectados.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { type PluginExternoDeps, type PluginInfo, type PluginOpts } from '../../../src/cdn/schemas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const CDN = join(import.meta.dirname ?? '.', '..', '..', '..', 'src', 'cdn');
const SHA = 'abcdef0123456789abcdef0123456789abcdef01';
const SHA2 = '0123456789abcdef0123456789abcdef01234567';
const raizDe = (sha: string) => `https://cdn.jsdelivr.net/gh/Jeff-Aporta/crm@${sha}/dist/cdn/`;
const PETICION = { usuario: 'Jeff-Aporta', repo: 'crm', sha: SHA };
const CLAVE = `jeff-aporta/crm@${SHA}`;

const MANIFIESTO = {
  schema: 'iswc-plugin/v1', app: 'crm', repo: 'Jeff-Aporta/crm', prefijo: 'crm-', titulo: 'CRM', version: '1.2.0',
  loader: 'crmLoader.min.mjs',
  kit: { repo: 'Jeff-Aporta/is-webcomponents', sha: SHA2 },
  tags: { 'crm-chat': 'js/components/crm/crm-chat.min.mjs' },
  paletas: [{ nombre: 'peligro', ruta: 'palettes/peligro.json' }],
};
const PALETA = { label: 'Peligro', mood: 'Naranja de aviso.', h: 35, s: '95%', b: '52%', tint: 0.6 };

type Aviso = [string, boolean];

/** Dobles de la capa 2: fetch, import y loadPlugin simulados; cuentan y anotan sus pedidos. */
function dobles(avisos: Aviso[], opciones: { esperaSegunda?: boolean } = {}) {
  const pedidos: string[] = [];
  const cargas: PluginOpts[] = [];
  const respuestas: Record<string, unknown> = {
    [`${raizDe(SHA)}plugin.json`]: MANIFIESTO,
    [`${raizDe(SHA2)}plugin.json`]: { ...MANIFIESTO, version: '2.0.0' },
    [`${raizDe(SHA)}palettes/peligro.json`]: PALETA,
    [`${raizDe(SHA2)}palettes/peligro.json`]: PALETA,
  };
  let abrir: (() => void) | null = null;
  const deps: PluginExternoDeps = {
    routeHref: (h) => h,
    fetchJson(url) {
      pedidos.push(url);
      if (opciones.esperaSegunda && url === `${raizDe(SHA)}plugin.json`) {
        // La primera entrada NO se resuelve hasta que la segunda pide su manifiesto: con carga secuencial, deadlock.
        return new Promise((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('las entradas NO se cargan en paralelo')), 2000);
          abrir = () => { clearTimeout(t); resolve(respuestas[url]); };
        });
      }
      if (url === `${raizDe(SHA2)}plugin.json`) abrir?.();
      return url in respuestas ? Promise.resolve(respuestas[url]) : Promise.reject(new Error('HTTP 404'));
    },
    importar(url) { return Promise.resolve({ ruta: url }); },
    loadPlugin(o) {
      cargas.push(o);
      const info: PluginInfo = { app: o.app, repo: o.repo, sha: o.sha, prefijo: o.prefijo, raiz: raizDe(o.sha), tags: ['crm-chat'], alias: {} };
      return Promise.resolve(info);
    },
    registro(clave, ok) { avisos.push([clave, ok]); },
  };
  return { pedidos, cargas, deps };
}

/** La capa 2 y el registro de paletas se reinician: cada prueba empieza limpio. */
async function modulos() {
  const ext = await import('../../../src/cdn/loader-plugin-externo.ts');
  const reg = await import('../../../src/styles/palette-registry.ts');
  ext.reiniciarExternos();
  reg.reiniciarPaletas();
  return { ext, reg };
}

test('gobernanza/loader-fase-declarativa: el nucleo consulta la fase de registro ANTES de mirar el registro del kit', () => {
  const nucleo = readFileSync(join(CDN, 'loader.ts'), 'utf8');
  assert.match(nucleo, /async function faseDeRegistro/, 'el nucleo tiene la fase de registro');
  assert.match(nucleo, /if \(await faseDeRegistro\(\)\)/, 'el fallback por tag consulta la fase');
  const iFase = nucleo.indexOf('if (await faseDeRegistro()');
  const iRegistro = nucleo.indexOf('cargarPluginDeTag');
  assert.ok(iFase > 0, 'la fase se usa en el bucle de tags');
  assert.ok(iRegistro > iFase, 'la fase se consulta ANTES de cargar el plugin del registro del kit');
  assert.match(nucleo, /let cargaDeclarativa: Promise<DeclarativosResultado> \| null/, 'la carga declarativa se memoiza (una sola vez por pagina)');
  assert.match(nucleo, /SELECTOR_DECLARATIVO = '\[data-iswc-plugin\]'/, 'el selector es el de la casa');
});

test('gobernanza/loader-fase-declarativa: la capa 2 avisa del REGISTRO (ok) y del cierre de una entrada sin componentes', async () => {
  const { ext } = await modulos();
  const avisos: Aviso[] = [];
  const w = dobles(avisos);
  const info = await ext.cargarPluginExterno({ ...PETICION, tags: ['crm-chat'] }, w.deps);
  assert.equal(info.cargado.componentes, true);
  assert.deepEqual(avisos, [[CLAVE, true]], 'el plugin con componentes avisa de su REGISTRO');
  ext.reiniciarExternos();
  const avisos2: Aviso[] = [];
  const w2 = dobles(avisos2);
  const paletas = await ext.cargarPluginExterno({ ...PETICION, tipo: 'paletas' }, w2.deps);
  assert.equal(paletas.cargado.componentes, false, 'una entrada de solo paletas no registra componentes');
  assert.deepEqual(avisos2, [[CLAVE, false]], 'la entrada se cierra (ok=false) para que la espera no se cuelgue');
});

test('gobernanza/loader-fase-declarativa: las entradas declarativas se cargan EN PARALELO', async () => {
  const { ext } = await modulos();
  const avisos: Aviso[] = [];
  const w = dobles(avisos, { esperaSegunda: true });
  const nodos = [
    { tagName: 'SCRIPT', texto: JSON.stringify({ ...PETICION, tipo: 'componentes', tags: ['crm-chat'] }), attr: null as string | null },
    { tagName: 'SCRIPT', texto: JSON.stringify({ ...PETICION, sha: SHA2, tipo: 'componentes', tags: ['crm-chat'] }), attr: null as string | null },
  ];
  const raiz = {
    querySelectorAll: (sel: string) => {
      assert.equal(sel, '[data-iswc-plugin]');
      return nodos.map((n) => ({ tagName: n.tagName, textContent: n.texto, getAttribute: () => n.attr }));
    },
  } as unknown as ParentNode;
  const r = await ext.cargarDeclarativos(w.deps, raiz);
  assert.equal(r.cargados.length, 2, 'las dos entradas se cargan');
  assert.equal(r.errores.length, 0);
  assert.equal(w.cargas.length, 4, 'cada entrada: REGISTRO + componentes');
});

test('gobernanza/loader-fase-declarativa: una entrada rota cierra su espera y no tumba la pagina', async () => {
  const { ext } = await modulos();
  const avisos: Aviso[] = [];
  const w = dobles(avisos);
  const nodos = [
    { tagName: 'SCRIPT', texto: JSON.stringify({ usuario: 'Jeff-Aporta', repo: 'crm', sha: 'corto' }), attr: null as string | null },
    { tagName: 'SCRIPT', texto: JSON.stringify({ ...PETICION, tipo: 'componentes', tags: ['crm-chat'] }), attr: null as string | null },
  ];
  const raiz = {
    querySelectorAll: () => nodos.map((n) => ({ tagName: n.tagName, textContent: n.texto, getAttribute: () => n.attr })),
  } as unknown as ParentNode;
  const r = await ext.cargarDeclarativos(w.deps, raiz);
  assert.equal(r.cargados.length, 1, 'la entrada buena se carga');
  assert.equal(r.errores.length, 1, 'la rota queda en errores');
  assert.match(r.errores[0].error.message, /sha: SHA de 40 hex/);
  assert.deepEqual(avisos[0], ['jeff-aporta/crm@corto', false], 'la entrada rota cierra su espera (ok=false)');
});

export default lista();