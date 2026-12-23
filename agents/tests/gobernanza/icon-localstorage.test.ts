// @contexto INDICE.md · agents/tests/README.md
// icon-localstorage.test.ts — QUÉ hace <iswc-icon> con localStorage (src/core/icon-loader.ts),
// caja negra sobre `resolveIconRaw` con red simulada. Cadena: memoria → localStorage → web publicada de
// la app (`data-icons`) → API de Iconify; todo SVG resuelto se persiste bajo `iswc:icon:`.
//   P1 un ícono resuelto por la API queda en localStorage y la siguiente página (memoria vacía) lo lee
//      de ahí sin ningún fetch.
//   P2 un ícono resuelto desde la web publicada también se persiste.
//   P3 un fallo (null) NO se persiste: la siguiente página vuelve a intentarlo.
//   P4 `clearPersistedIcons()` borra solo las claves `iswc:icon:*`.
//   P5 vida máxima 15 días: un SVG guardado hace 16 días no sirve (se vuelve a pedir y se renueva) y
//      `purgarIconosVencidos()` lo retira del storage.
//   P6 `clearIswcStorage()` (lo que usa <iswc-prefs-clear>) borra los íconos guardados Y la memoria:
//      la siguiente resolución vuelve a la red, como en la primera carga.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);



/** localStorage en memoria: el real de Deno se comparte entre archivos de test en paralelo. */
function storageEnMemoria(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
    clear: () => m.clear(),
  };
}
Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: storageEnMemoria() });
const llaves = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');

const pedidos: string[] = [];
const svg = (marca: string) => `<svg viewBox="0 0 24 24"><path d="${marca}"/></svg>`;
globalThis.fetch = (async (input: string | URL | Request) => {
  const url = String(input instanceof Request ? input.url : input);
  pedidos.push(url);
  // La base publica su índice: sin él no se le pide ningún SVG (cero 404).
  if (url === 'https://app.example/assets/iconify/icons.json') return Response.json(['mdi:home']);
  if (url === 'https://app.example/assets/iconify/mdi/home.svg') return new Response(svg('local-home'));
  if (url.startsWith('https://api.iconify.design/solar/')) return new Response(svg(`api:${url.slice(27)}`));
  return new Response('', { status: 404 });
}) as typeof fetch;
const g = globalThis as { document?: { documentElement: { dataset: Record<string, string> } } };
g.document = { documentElement: { dataset: { icons: 'https://app.example/assets/iconify/' } } };
const warnOriginal = console.warn;
console.warn = () => {}; // los avisos «falta en local» los cubre icon-registry

const { resolveIconRaw, clearRawCache, clearPersistedIcons, purgarIconosVencidos, LS_TTL_MS } = await import('../../../src/core/icon-loader.ts');
const { clearIswcStorage } = await import('../../../src/core/iswc-storage.ts');

denoTest('P1 lo que vino de la API queda en localStorage y luego no hay fetch', async () => {
  localStorage.clear();
  clearRawCache();
  pedidos.length = 0;
  const a = await resolveIconRaw('solar', 'bolt');
  assert(a?.includes('api:solar/bolt.svg'));
  assertEquals(JSON.parse(localStorage.getItem('iswc:icon:solar:bolt')!).s, a);
  clearRawCache(); // "otra página": memoria vacía, storage lleno
  pedidos.length = 0;
  assertEquals(await resolveIconRaw('solar', 'bolt'), a);
  assertEquals(pedidos, [], 'sin ningún fetch: sale de localStorage');
});

denoTest('P2 lo de la web publicada también se persiste', async () => {
  clearRawCache();
  const a = await resolveIconRaw('mdi', 'home');
  assert(a?.includes('local-home'));
  assertEquals(JSON.parse(localStorage.getItem('iswc:icon:mdi:home')!).s, a);
});

denoTest('P3 un fallo no se persiste', async () => {
  assertEquals(await resolveIconRaw('mdi', 'no-existe'), null);
  assertEquals(localStorage.getItem('iswc:icon:mdi:no-existe'), null);
  clearRawCache();
  pedidos.length = 0;
  await resolveIconRaw('mdi', 'no-existe');
  assert(pedidos.length > 0, 'otra página vuelve a intentarlo');
});

denoTest('P4 clearPersistedIcons borra solo iswc:icon:*', () => {
  localStorage.setItem('otra:clave', 'x');
  localStorage.setItem('iswc:app-cfg', '{}');
  clearPersistedIcons();
  assertEquals(llaves().filter((k) => k.startsWith('iswc:icon:')), []);
  assertEquals(localStorage.getItem('otra:clave'), 'x');
  assertEquals(localStorage.getItem('iswc:app-cfg'), '{}');
});

denoTest('P5 vida máxima de 15 días y purga', async () => {
  localStorage.clear();
  clearRawCache();
  const viejo = Date.now() - LS_TTL_MS - 24 * 60 * 60 * 1000; // 16 días
  localStorage.setItem('iswc:icon:solar:viejo', JSON.stringify({ t: viejo, s: svg('viejo') }));
  localStorage.setItem('iswc:icon:solar:fresco', JSON.stringify({ t: Date.now(), s: svg('fresco') }));
  pedidos.length = 0;
  const r = await resolveIconRaw('solar', 'viejo');
  assert(r?.includes('api:solar/viejo.svg'), 'vencido: se vuelve a pedir');
  assert(JSON.parse(localStorage.getItem('iswc:icon:solar:viejo')!).t > viejo, 'y se renueva la fecha');
  localStorage.setItem('iswc:icon:solar:viejo2', JSON.stringify({ t: viejo, s: svg('viejo2') }));
  assertEquals(purgarIconosVencidos(), 1);
  assertEquals(localStorage.getItem('iswc:icon:solar:viejo2'), null);
  assert(localStorage.getItem('iswc:icon:solar:fresco') !== null, 'lo fresco se queda');
});

denoTest('P6 clearIswcStorage deja los íconos como en la primera carga', async () => {
  // Estado propio (S-T7: cada caso corre solo; con cooldown los anteriores pueden no haber corrido).
  localStorage.clear();
  clearRawCache();
  localStorage.setItem('otra:clave', 'x');
  await resolveIconRaw('solar', 'sol');
  assert(localStorage.getItem('iswc:icon:solar:sol') !== null);
  const r = clearIswcStorage();
  assert(r.local.includes('iswc:icon:solar:sol'));
  assert(r.memorias >= 1, 'vació la caché en memoria del resolvedor');
  assertEquals(llaves().filter((k) => k.startsWith('iswc:')), []);
  assertEquals(localStorage.getItem('otra:clave'), 'x', 'lo ajeno al kit no se toca');
  pedidos.length = 0;
  await resolveIconRaw('solar', 'sol');
  assertEquals(pedidos.length, 2, 'vuelve a la red: el índice de la web publicada y luego la API (la base no lista el ícono: cero 404)');
  console.warn = warnOriginal;
  localStorage.clear();
});

export default lista();
