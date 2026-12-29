// @contexto INDICE.md · agents/tests/README.md
// download-iconify.test.ts — QUÉ hace la herramienta de íconos de las apps (src/vendor-distributions/client/tools/download-iconify.ts),
// como caja negra: una app en disco + una API de Iconify simulada → los SVG en `assets/iconify/` (SIN mapa).
//   I1 descarga los ids reales que la app usa, más `extra` (lo que el barrido no ve: los del kit).
//   I2 descarta lo que no es un ícono (`node:fs`, set inexistente) y los ejemplos en comentarios.
//   I3 no escribe ningún mapa y retira un `assets/iconify.json` viejo.
//   I4 lo que ya está en disco no se vuelve a pedir.
//   I5 poda los SVG que ya nadie usa.
//   I6 un 429 se reintenta y no se confunde con «no existe»; un nombre que no existe se reporta.
//   I7 sin red no rompe: conserva lo que hay en disco y avisa; `offline` no toca la red.
//   I10 una API que acepta la conexión y no contesta (o corta a medias) vence y se reintenta: el build no se cuelga.
//   I9 escribe `icons.json` junto a los SVG (índice por set, estable) y lo mantiene al podar: el icon-loader lo lee en vez de sondear.
//   I8 un id escapado dentro de un string JSON (demo de una ficha) cuenta como usado: ni falta ni se poda.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { descargarIconos } from '../../../src/vendor-distributions/client/tools/download-iconify.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);


const SETS: Record<string, Record<string, string>> = {
  mdi: { home: '<path d="H"/>', close: '<path d="C"/>', 'chevron-down': '<path d="V"/>', star: '<path d="S"/>' },
  tabler: { heart: '<path d="T"/>' },
};

/** API de Iconify simulada: `collections` y `<set>.json?icons=`. Cuenta pedidos. */
function apiFalsa(opts: { caida?: boolean; limitar?: number } = {}) {
  const pedidos: string[] = [];
  let limite = opts.limitar ?? 0;
  const f = (async (input: string | URL | Request) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    pedidos.push(url.pathname + url.search);
    if (opts.caida) throw new TypeError('sin red');
    if (limite > 0) {
      limite--;
      return new Response('rate limited', { status: 429 });
    }
    if (url.pathname === '/collections') return Response.json(Object.fromEntries(Object.keys(SETS).map((k) => [k, {}])));
    const lote = url.pathname.match(/^\/([a-z0-9-]+)\.json$/);
    if (lote) {
      const set = SETS[lote[1]!];
      if (!set) return new Response('', { status: 404 });
      const pedidosN = (url.searchParams.get('icons') ?? '').split(',');
      const icons = Object.fromEntries(pedidosN.filter((n) => set[n]).map((n) => [n, { body: set[n] }]));
      return Response.json({ prefix: lote[1], width: 24, height: 24, icons, not_found: pedidosN.filter((n) => !set[n]) });
    }
    return new Response('', { status: 404 });
  }) as typeof fetch;
  return { f, pedidos };
}

function app(archivos: Record<string, string>): string {
  const raiz = Deno.makeTempDirSync({ prefix: 'iconify-app-' });
  for (const [rel, txt] of Object.entries(archivos)) {
    mkdirSync(dirname(join(raiz, rel)), { recursive: true });
    writeFileSync(join(raiz, rel), txt);
  }
  return raiz;
}

const BASE = {
  'deno.json': JSON.stringify({ name: 'demo-app', iswc: { host: 'https://demo.example/app' } }),
  'src/ap-panel.ts': [
    '/** Ejemplo en la doc: icon="mdi:alert" (no se usa) */',
    "import { x } from 'node:fs';",
    "const i = { icon: 'mdi:home' }; const j = 'nope:thing';",
  ].join('\n'),
  'src/ap-boton.ts': 'html`<iswc-icon icon="tabler:heart"></iswc-icon>`',
};
/** `extra`: los que pintan por dentro los componentes del kit (el aviso «falta en local» los nombra). */
const opciones = (raiz: string, f: typeof fetch) => ({ raiz, roots: ['src'], extra: ['mdi:chevron-down', 'mdi:close'], silencioso: true, fetch: f, api: 'https://api.test/' });
/** Lo que hay en disco, agrupado por set. */
const enDisco = (raiz: string): Record<string, string[]> => {
  const d = join(raiz, 'assets/iconify');
  if (!existsSync(d)) return {};
  return Object.fromEntries(readdirSync(d).sort().filter((set) => set !== 'icons.json').map((set) => [set, readdirSync(join(d, set)).map((n) => n.replace(/\.svg$/, '')).sort()]));
};
const TODOS = { mdi: ['chevron-down', 'close', 'home'], tabler: ['heart'] };

denoTest('download-iconify: I1-I3 lo usado + extra, sin ruido y sin mapa', async () => {
  const raiz = app({ ...BASE, 'assets/iconify.json': '{"v":1}' });
  const r = await descargarIconos(opciones(raiz, apiFalsa().f));
  assertEquals(enDisco(raiz), TODOS, 'I1 propios + extra; sin mdi:alert (comentario), sin node:fs ni nope:thing');
  assertEquals(r.encontrados, 4);
  assertEquals(r.carpeta, 'assets/iconify');
  const svg = Deno.readTextFileSync(join(raiz, 'assets/iconify/mdi/close.svg'));
  assert(svg.startsWith('<svg') && svg.includes('viewBox="0 0 24 24"') && svg.includes('<path d="C"/>'), 'I1 SVG de extra, local');
  assert(!existsSync(join(raiz, 'assets/iconify/mdi/alert.svg')));
  assert(!existsSync(join(raiz, 'assets/iconify.json')), 'I3 sin mapa: el viejo se retira');
});

denoTest('download-iconify: I4 no re-pide lo que hay; I5 poda lo que ya no se usa', async () => {
  const raiz = app(BASE);
  await descargarIconos(opciones(raiz, apiFalsa().f));
  const api2 = apiFalsa();
  const r2 = await descargarIconos(opciones(raiz, api2.f));
  assertEquals(r2.descargados, [], 'I4 nada nuevo');
  assertEquals(api2.pedidos.filter((p) => p !== '/collections'), [], 'I4 solo se consulta la lista de colecciones');

  writeFileSync(join(raiz, 'src/ap-boton.ts'), 'html`<span></span>`');
  const r3 = await descargarIconos(opciones(raiz, apiFalsa().f));
  assertEquals(r3.podados, ['tabler:heart'], 'I5 poda');
  assert(!existsSync(join(raiz, 'assets/iconify/tabler')), 'I5 carpeta vacía fuera');
  assertEquals(enDisco(raiz).tabler, undefined);
});

denoTest('download-iconify: I6 429 se reintenta; un nombre inexistente se reporta y no entra al mapa', async () => {
  const raiz = app({ ...BASE, 'src/ap-x.ts': "const a = 'mdi:no-existe';" });
  const r = await descargarIconos(opciones(raiz, apiFalsa({ limitar: 2 }).f));
  assertEquals(r.inexistentes, ['mdi:no-existe'], 'I6 inexistente reportado');
  assert(r.avisos.some((a) => a.includes('mdi:no-existe')));
  assertEquals(enDisco(raiz), TODOS, 'I6 los 429 no se pierden: se reintentó');
});

denoTest('download-iconify: I7 sin red conserva lo que hay y avisa; offline no toca la red', async () => {
  const raiz = app(BASE);
  await descargarIconos(opciones(raiz, apiFalsa().f));
  const r = await descargarIconos(opciones(raiz, apiFalsa({ caida: true }).f));
  assert(r.avisos.some((a) => /inaccesible/.test(a)), 'I7 aviso');
  assertEquals(r.podados, [], 'I7 sin veredicto completo no se poda');
  assertEquals(enDisco(raiz), TODOS, 'I7 lo que hay en disco se conserva');

  const muda = apiFalsa();
  await descargarIconos({ ...opciones(raiz, muda.f), offline: true });
  assertEquals(muda.pedidos, [], 'I7 offline: cero pedidos');
});

denoTest('download-iconify: I10 una API que no contesta vence, se avisa y se conserva lo que hay', async () => {
  const raiz = app(BASE);
  await descargarIconos(opciones(raiz, apiFalsa().f));
  let vencidas = 0;
  /** Solo termina si quien pide pone un límite; si no, la prueba lo delata a los 2 s. */
  const callada = (senal?: AbortSignal | null) => new Promise<never>((_, no) => {
    const tope = setTimeout(() => no(new Error('nadie puso límite')), 2000);
    senal?.addEventListener('abort', () => { clearTimeout(tope); vencidas++; no(senal.reason); });
  });
  const sinRespuesta = ((_u: unknown, init?: RequestInit) => callada(init?.signal)) as typeof fetch;
  const r = await descargarIconos({ ...opciones(raiz, sinRespuesta), limiteMs: 20 });
  assertEquals(vencidas, 4, 'I10 cada intento vence por su cuenta');
  assert(r.avisos.some((a) => /inaccesible/.test(a)), 'I10 aviso');
  assertEquals(enDisco(raiz), TODOS, 'I10 lo que hay en disco se conserva');

  vencidas = 0;
  const aMedias = ((_u: unknown, init?: RequestInit) => Promise.resolve(new Response(new ReadableStream({
    async pull(c) { await callada(init?.signal).catch((e) => c.error(e)); },
  })))) as typeof fetch;
  await descargarIconos({ ...opciones(raiz, aMedias), limiteMs: 20 });
  assertEquals(vencidas, 4, 'I10 el límite cubre también el cuerpo');
});

denoTest('download-iconify: I8 un id escapado en un string JSON cuenta como usado (no se poda)', async () => {
  const demo = JSON.stringify({ html: '<iswc-icon icon="mdi:star"></iswc-icon>' });
  const raiz = app({ ...BASE, 'src/ficha.json': demo, 'assets/iconify/mdi/star.svg': '<svg/>' });
  await descargarIconos(opciones(raiz, apiFalsa().f));
  assert(demo.includes('\\"mdi:star\\"'), 'el fixture lleva el id escapado, como en los JSON de previews');
  assert(enDisco(raiz).mdi?.includes('star'), 'I8 mdi:star (escapado en JSON) sigue en disco');
});

denoTest('download-iconify: I9 icons.json indexa lo que hay en disco, estable, y sigue a la poda', async () => {
  const raiz = app(BASE);
  await descargarIconos(opciones(raiz, apiFalsa().f));
  const ruta = join(raiz, 'assets/iconify/icons.json');
  assertEquals(JSON.parse(Deno.readTextFileSync(ruta)), ['mdi:chevron-down', 'mdi:close', 'mdi:home', 'tabler:heart'], 'I9 el índice lista todo y solo lo que hay');
  const antes = Deno.statSync(ruta).mtime;
  await new Promise((r) => setTimeout(r, 20));
  await descargarIconos(opciones(raiz, apiFalsa().f));
  assertEquals(Deno.statSync(ruta).mtime?.getTime(), antes?.getTime(), 'I9 sin cambios no se reescribe');
  writeFileSync(join(raiz, 'src/ap-boton.ts'), 'html`<span></span>`');
  await descargarIconos(opciones(raiz, apiFalsa().f));
  assertEquals(JSON.parse(Deno.readTextFileSync(ruta)), ['mdi:chevron-down', 'mdi:close', 'mdi:home'], 'I9 lo podado sale del índice');
});

denoTest('download-iconify: el kit sirve sus íconos en assets/iconify (sin mapa)', () => {
  assert(!existsSync('src/assets/iconify.json'), 'el mapa ya no existe');
  assert(existsSync('src/assets/iconify/mdi/close.svg'), 'el kit tiene mdi:close en local (iswc-dialog)');
});

export default lista();
