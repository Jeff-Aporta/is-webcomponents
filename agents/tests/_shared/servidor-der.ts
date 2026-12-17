// @contexto INDICE.md · agents/tests/README.md
/**
 * servidor-der.ts — un API DER de prueba REAL (HTTP de verdad) que sirve el endpoint
 * `GET {api}/public-controllers` como lo sirve DER: la versión es el sha256 del manifiesto, los
 * archivos llevan el hash de su contenido en el nombre, responden 304 con `if-none-match` y el
 * NÚCLEO es el `core.js` real de DER (pinado por SHA), así que el cliente que se carga es el de
 * verdad y sus peticiones salen por la red.
 */
import { fileURLToPath } from 'node:url';
const SHA_DER = '66caa75281b8a268adc352b2d497fa8b52afc90b';
/** La URL del núcleo real de DER (el `core.js` que el API sirve). */
const CORE_DER = `https://cdn.jsdelivr.net/gh/Jeff-Aporta/DER@${SHA_DER}/src/02-controllers/public-controllers/core.js`;

/** El sha256 de un texto, en hexadecimal (la versión y los nombres con hash). */
async function sha256(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  const dig = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(dig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** El módulo de prueba: el que el servidor publica (usa el núcleo real de DER). */
function codigoModulo(hashNucleo: string): string {
  return `import { createClient } from './core.${hashNucleo}.js';
const def = {
  name: 'prueba',
  entities: {
    cosas: {
      name: 'prueba.cosa',
      singular: 'prueba_cosa',
      plural: 'prueba_cosas',
      exposed: true,
      administrable: true,
      security: false,
      schema: { columns: { id: { type: 'int', pk: true }, nombre: { type: 'string', length: 60, nullable: false, listar: true } } },
    },
  },
};
export function crear(config) { return createClient(def, config); }
`;
}

/** Un servidor DER de prueba: sirve el manifiesto, el núcleo real y los módulos (como DER). */
type ServidorPrueba = { /** La base del API (con su `basePath`). */ base: string; /** Cuántas veces se pidió el manifiesto. */ manifiestos: number; /** Cuántas veces se pidieron los archivos con hash (núcleo y módulos). */ archivos: number; /** Cambia el módulo (y con él la versión): simula un despliegue del API. */ cambiaVersion(): Promise<void>; /** Apaga el servidor. */ para(): void; }

/** La raíz del repo (para servir el `dist` del kit en las pruebas de navegador). */
const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));

/** La página del navegador: carga el módulo PUBLICADO del kit y hace un `list()` real. */
const PAGINA = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>controllers</title></head><body>
<script type="module">
import { cargarControllers } from '/kit/core/cargar-controllers.min.mjs';
try {
  const control = await cargarControllers(location.origin + '/api');
  const cliente = control.conectar('prueba', { token: 'abc' });
  const lista = await cliente.controllers['cosas'].list();
  window.__resultado = { version: control.version, total: lista.length, nombre: lista[0]?.nombre ?? null };
} catch (e) {
  window.__resultado = { error: String(e) };
}
</script></body></html>`;

/** Levanta el servidor de prueba. */
export async function servidor(opciones: { kit?: boolean } = {}): Promise<ServidorPrueba> {
  const nucleo = await (await fetch(CORE_DER)).text();
  const hashNucleo = (await sha256(nucleo)).slice(0, 16);
  let modulo = codigoModulo(hashNucleo);
  let hashModulo = (await sha256(modulo)).slice(0, 16);
  const manifiesto = async () => {
    const base = { basePath: '/api', core: { url: `public-controllers/core.${hashNucleo}.js`, etag: `"${hashNucleo}"`, bytes: nucleo.length, der: SHA_DER, zod: '4.6.7' }, modulos: [{ nombre: 'prueba', url: `public-controllers/prueba.${hashModulo}.js`, tipos: `public-controllers/prueba.${hashModulo}.d.ts`, etag: `"${hashModulo}"`, bytes: modulo.length, entidades: ['prueba.cosa'], rutas: [], ops: [] }] };
    const canonico = JSON.stringify(base);
    return { version: await sha256(canonico), generado: new Date().toISOString(), ...base };
  };
  const estado = { manifiestos: 0, archivos: 0 };
  const handler = async (req: Request): Promise<Response> => {
    const url = new URL(req.url);
    const cors = { 'access-control-allow-origin': '*' };
    if (url.pathname === '/api/public-controllers') {
      estado.manifiestos++;
      const m = await manifiesto();
      const etag = `"${m.version}"`;
      if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: { etag, ...cors } });
      return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/json', etag, 'cache-control': 'no-cache', ...cors } });
    }
    if (url.pathname.startsWith('/api/public-controllers/')) {
      estado.archivos++;
      const nombre = url.pathname.slice('/api/public-controllers/'.length);
      if (nombre === `core.${hashNucleo}.js`) return new Response(nucleo, { headers: { 'content-type': 'text/javascript', 'cache-control': 'public, max-age=31536000, immutable', ...cors } });
      if (nombre === `prueba.${hashModulo}.js`) return new Response(modulo, { headers: { 'content-type': 'text/javascript', 'cache-control': 'public, max-age=31536000, immutable', ...cors } });
      return new Response('no encontrado', { status: 404 });
    }
    if (opciones.kit && url.pathname === '/') {
      return new Response(PAGINA, { headers: { 'content-type': 'text/html; charset=utf-8', ...cors } });
    }
    if (opciones.kit && url.pathname.startsWith('/kit/')) {
      const rel = url.pathname.slice('/kit/'.length);
      try {
        const bytes = await Deno.readFile(`${RAIZ}dist/cdn/${rel}`);
        const tipo = rel.endsWith('.css') ? 'text/css' : rel.endsWith('.mjs') || rel.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
        return new Response(bytes, { headers: { 'content-type': tipo, ...cors } });
      } catch {
        return new Response('no encontrado', { status: 404 });
      }
    }
    if (url.pathname === '/api/prueba_cosas') {
      return new Response(JSON.stringify([{ id: 1, nombre: 'limonada' }]), { headers: { 'content-type': 'application/json', ...cors } });
    }
    return new Response('no encontrado', { status: 404 });
  };
  // Puerto efímero (0 = que lo elija el sistema): las pruebas corren en paralelo y dos servidores
  // en el mismo puerto se pisan. El `deno.lock` no se ensucia porque el runner corre las pruebas
  // con `--no-lock` (ver `agents/tests/.audit/run.ts`).
  const server = Deno.serve({ port: 0, hostname: '127.0.0.1', onListen: () => undefined }, handler);
  const puerto = (server.addr as Deno.NetAddr).port;
  return {
    base: `http://127.0.0.1:${puerto}/api`,
    get manifiestos() {
      return estado.manifiestos;
    },
    get archivos() {
      return estado.archivos;
    },
    async cambiaVersion() {
      modulo = `${codigoModulo(hashNucleo)}\n// versión ${Date.now()}\n`;
      hashModulo = (await sha256(modulo)).slice(0, 16);
    },
    para() {
      server.shutdown();
    },
  };
}

