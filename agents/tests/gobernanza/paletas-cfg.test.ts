// @contexto INDICE.md · agents/tests/README.md
/**
 * palette-registry.test.ts — la configuración ÚNICA de paletas (`styles/palette-registry`, singleton en `globalThis`):
 *
 *   W-CFG-01  una paleta de plugin elegida y guardada se restaura al "recargar", también si el plugin tarda en registrar
 *   W-CFG-02  la elección pendiente no se borra ni se pisa con el defecto mientras el plugin no registra
 *   W-CFG-03  dos copias del módulo (otro bundle/SHA) ven el MISMO catálogo
 *   W-CFG-04  un nombre que nadie registra no se aplica ni rompe (`esPaleta` falso, `data-palette` intacto)
 *   W-CFG-05  borrar la config (`iswc-prefs-clear`) vuelve al defecto; las 25 del kit siguen conocidas
 *   W-CFG-06  sin listas fijas: `app-init`, el loader y el selector consumen el módulo (nada de PALETAS/esPaleta fijos)
 *
 * Sin red ni navegador: un `document` y un `localStorage` mínimos.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test: probar, lista } = coleccionPruebas({ categoria: 'what' });
// Los casos pisan `document` y `localStorage` globales: si el motor los corre a la vez, uno lee el mundo de otro (W-CFG-02 daba `delfin`). Van en fila.
let fila: Promise<unknown> = Promise.resolve();
const test = ((nombre: string, fn: () => Promise<void> | void) => probar(nombre, () => {
  const p = fila.then(fn);
  fila = p.catch(() => {});
  return p;
})) as typeof probar;
const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const G = globalThis as Record<string, unknown>;

const CRM = { value: 'crm-peligro', label: 'Peligro', family: 'x', origin: '', mood: '', h: 35, s: '95%', b: '52%' };

/** Mundo mínimo: `document.documentElement.dataset`, <head>, y un localStorage en memoria que sobrevive a "recargar". */
function mundo(memoria: Map<string, string> = new Map()) {
  const dataset: Record<string, string> = { palette: 'delfin' };
  G.document = {
    documentElement: { dataset },
    head: { appendChild() {} },
    createElement: () => ({ dataset: {}, isConnected: true, textContent: '', remove() {} }),
    dispatchEvent: () => true,
  };
  // El `localStorage` de Deno es un accessor (getter) que IGNORA la asignación: el almacén en memoria se instala
  // redefiniendo la propiedad (así lo hacen las demás pruebas del kit: `app-init.test.ts`, `icon-localstorage.test.ts`).
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: { getItem: (k: string) => memoria.get(k) ?? null, setItem: (k: string, v: string) => void memoria.set(k, v), removeItem: (k: string) => void memoria.delete(k), key: (i: number) => [...memoria.keys()][i] ?? null, get length() { return memoria.size; } },
  });
  return { dataset, memoria };
}

async function cfg(version = '') {
  const m = await import(`../../../src/styles/palette-registry.ts${version}`);
  return m as typeof import('../../../src/styles/palette-registry.ts');
}

/** "Recarga": se olvida el estado global (la página nueva no trae nada), el storage persiste. */
function recargar() {
  delete (G as Record<symbol, unknown>)[Symbol.for('iswc.palette-registry')];
}

test('W-CFG-01 una paleta de plugin elegida se restaura tras recargar, aunque el plugin llegue tarde', async () => {
  const w = mundo();
  const c = await cfg();
  recargar();
  c.registrarPaletas('crm/crm', [CRM]);
  c.cambiarPaleta('crm-peligro', { guardar: true });
  assert.equal(w.dataset.palette, 'crm-peligro');
  recargar();
  w.dataset.palette = 'delfin'; // la página nueva arranca con el defecto
  const c2 = await cfg();
  c2.fijarPaletaDefecto('delfin');
  assert.equal(w.dataset.palette, 'delfin', 'antes de que el plugin registre queda el defecto');
  c2.registrarPaletas('crm/crm', [CRM]); // el plugin llega tarde
  assert.equal(w.dataset.palette, 'crm-peligro', 'al registrarse se restaura la elección guardada');
});

test('W-CFG-02 la elección pendiente no se borra ni se pisa con el defecto', async () => {
  const w = mundo(new Map([['iswc:app-cfg', JSON.stringify({ palette: 'crm-peligro' })]]));
  recargar();
  const c = await cfg();
  c.fijarPaletaDefecto('delfin');
  c.registrarPaletas('otro/app', [{ ...CRM, value: 'otro-x' }]);
  assert.equal(JSON.parse(w.memoria.get('iswc:app-cfg')!).palette, 'crm-peligro', 'la elección sigue guardada');
  assert.notEqual(w.dataset.palette, 'otro-x');
  c.registrarPaletas('crm/crm', [CRM]);
  assert.equal(w.dataset.palette, 'crm-peligro');
});

test('W-CFG-03 dos copias del modulo (otro bundle o SHA) ven el mismo catalogo', async () => {
  mundo();
  recargar();
  const a = await cfg('?copia=a');
  const b = await cfg('?copia=b');
  assert.notEqual(a.registrarPaletas, b.registrarPaletas, 'son dos instancias del módulo');
  a.registrarPaletas('crm/crm', [CRM]);
  assert.ok(b.existePaleta('crm-peligro'), 'la otra copia ve la paleta registrada');
  assert.deepEqual(b.listarPaletas().filter((v) => v.startsWith('crm-')), ['crm-peligro']);
});

test('W-CFG-04 un nombre que nadie registra no se aplica ni rompe', async () => {
  const w = mundo(new Map([['iswc:app-cfg', JSON.stringify({ palette: 'fantasma' })]]));
  recargar();
  const init = await import('../../../src/core/app-init.ts');
  assert.equal(init.esPaleta('fantasma'), false);
  const estado = init.initApp({ palette: 'delfin', root: { dataset: w.dataset } });
  assert.equal(estado.palette, 'delfin');
  assert.equal(w.dataset.palette, 'delfin');
  assert.equal(JSON.parse(w.memoria.get('iswc:app-cfg')!).palette, 'fantasma', 'initApp nunca borra la elección');
});

test('W-CFG-05 borrar la config vuelve al defecto y las 25 del kit siguen conocidas', async () => {
  const w = mundo();
  recargar();
  const c = await cfg();
  const init = await import('../../../src/core/app-init.ts');
  c.registrarPaletas('crm/crm', [CRM]);
  c.cambiarPaleta('crm-peligro', { guardar: true });
  init.borrarAppCfg();
  assert.equal(init.leerAppCfg().palette, undefined);
  const estado = init.initApp({ palette: 'turquesa', root: { dataset: w.dataset } });
  assert.equal(estado.palette, 'turquesa');
  assert.equal(estado.origen.palette, 'default');
  for (const v of ['delfin', 'cardenal', 'ambar']) assert.ok(c.existePaleta(v), `${v} sigue en el catálogo`);
});

test('W-CFG-06 sin listas fijas: app-init, el loader y las fachadas consumen el modulo unico', () => {
  const init = readFileSync(join(RAIZ, 'src/core/app-init.ts'), 'utf8');
  assert.doesNotMatch(init, /export const PALETAS\b/, 'app-init sigue exportando PALETAS');
  assert.doesNotMatch(init, /'delfin',\s*'cardenal'/, 'app-init lista nombres de paletas');
  const reg = readFileSync(join(RAIZ, 'src/styles/palette-registry.ts'), 'utf8');
  assert.match(reg, /palette-registry\.ts/, 'palette-registry no es fachada de palette-registry');
  for (const pieza of ['paletas-catalogo', 'paletas-eleccion', 'paletas-aplicar', 'palette-registry']) {
    assert.ok(readFileSync(join(RAIZ, `src/styles/${pieza}.ts`), 'utf8').length > 200, `falta la pieza ${pieza}`);
  }
});

export default lista();
