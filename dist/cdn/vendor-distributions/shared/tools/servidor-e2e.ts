// @vendor 2026-12-13T00:00:00.000Z Jeff-Aporta/is-webcomponents@main src/vendor-distributions/shared/tools/servidor-e2e.ts
// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
/**
 * servidor-e2e.ts — autoservidor estático de una app para los e2e (convención de puertos del kit).
 *
 *   - `E2E_BASE_URL` fijada → no se levanta nada (servidor externo).
 *   - Si no, puerto `E2E_PORT` (default 8851; 8850+ = front e2e, 8800-8849 = APIs).
 *
 * El puerto solo se REUSA si el servidor vivo es de ESTE checkout: el servidor publica su SELLO
 * (la ruta absoluta de la raíz y un hash corto, distinto en cada checkout) en `/.e2e-raiz`. Si el
 * puerto lo tiene otro checkout (otra app, otro worktree, otro agente en la misma máquina), NO se
 * reusa: se levanta el servidor propio en el puerto siguiente. Nunca se mata un servidor ajeno.
 *
 * El sello se lee por SOCKET CRUDO (no con `fetch`): el proxy de la máquina responde 502 a los
 * puertos que no tienen nada, y `fetch` no distingue ese 502 de una respuesta de verdad.
 *
 * Esta es la implementación CANÓNICA (una sola, en el kit): las apps y los plugins la reciben
 * vendorizada en `src/vendor/iswc-base/tools/servidor-e2e.ts` al SHA de su pin. Si se cambia, se
 * cambia aquí y se vuelve a vendorizar (nunca en la app).
 *
 * Perfil: shared. Vendor: `dist/cdn/vendor-distributions/shared/tools/servidor-e2e.ts` → `tools/` del
 * consumidor (`tools/vendor.ts`; en las apps del estándar, `scripts/vendor/vendor-iswc-tools.mjs`).
 * Skill: agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
 * Doc: https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
 */
import { serveDir } from '@std/http/file-server';

/** La ruta donde el servidor publica su sello (qué raíz sirve). */
export const RUTA_SELLO = '/.e2e-raiz';

/** El sello de una raíz: la ruta absoluta y un hash corto (único por checkout). */
export async function selloDe(raiz: string): Promise<string> {
  const absoluta = await Deno.realPath(raiz);
  const resumen = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(absoluta));
  const corto = Array.from(new Uint8Array(resumen).slice(0, 8)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${absoluta}\n${corto}`;
}

/** El manejador del servidor con la ruta del sello por delante (el resto, el de la app). */
export function conSello(sello: string, manejador: (req: Request) => Response | Promise<Response>): (req: Request) => Response | Promise<Response> {
  return (req: Request) => {
    if (new URL(req.url).pathname === RUTA_SELLO) return new Response(sello, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    return manejador(req);
  };
}

/** El sello que publica el servidor de ese puerto (null si no hay servidor o no contesta). */
export const leerSello = async (puerto: number, ms = 800): Promise<string | null> => {
  let conn: Deno.Conn;
  try {
    conn = await Deno.connect({ hostname: '127.0.0.1', port: puerto });
  } catch {
    return null;
  }
  try {
    const limite = new Promise<null>((resolver) => setTimeout(() => resolver(null), ms));
    const peticion = (async () => {
      const writer = conn.writable.getWriter();
      await writer.write(new TextEncoder().encode(`GET ${RUTA_SELLO} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n`));
      const buf = new Uint8Array(4096);
      const leidos = await conn.read(buf);
      if (leidos === null) return null;
      const texto = new TextDecoder().decode(buf.subarray(0, leidos));
      const cuerpo = (texto.split('\r\n\r\n')[1] ?? '').trim();
      return cuerpo || null;
    })();
    return await Promise.race([peticion, limite]);
  } catch {
    return null;
  } finally {
    try { conn.close(); } catch { /* ya cerrada */ }
  }
};

export type Servidor = { base: string; apagar: () => Promise<void> };

export async function asegurarServidor(raiz: string): Promise<Servidor> {
  const externa = Deno.env.get('E2E_BASE_URL');
  if (externa) return { base: externa.replace(/\/?$/, '/'), apagar: async () => {} };
  const sello = await selloDe(raiz);
  const base0 = Number(Deno.env.get('E2E_PORT') ?? 8851);
  for (let port = base0; port <= base0 + 50; port++) {
    const url = `http://127.0.0.1:${port}/`;
    const servido = await leerSello(port);
    if (servido !== null) {
      // Hay un servidor vivo: si es de este checkout se reusa; si es de otro, se deja tranquilo.
      if (servido === sello) {
        console.log(`[e2e] reuso el servidor vivo de ESTE checkout en ${url} (no lo apago al final)`);
        return { base: url, apagar: async () => {} };
      }
      console.log(`[e2e] el puerto ${port} lo sirve otro checkout (${servido.split('\n')[0]}): no se reusa`);
      continue;
    }
    try {
      // El puerto se reserva antes de servir (si lo tiene otra cosa, salta al siguiente; nunca se mata).
      const reserva = Deno.listen({ port, hostname: '127.0.0.1' });
      reserva.close();
      const ac = new AbortController();
      const srv = Deno.serve({ port, hostname: '127.0.0.1', signal: ac.signal, onListen: () => {} }, conSello(sello, (req) => serveDir(req, { fsRoot: raiz, quiet: true })));
      console.log(`[e2e] servidor propio en ${url} (raiz ${sello.split('\n')[0]})`);
      return {
        base: url,
        apagar: async () => {
          ac.abort();
          await Promise.race([srv.finished, new Promise((resolver) => setTimeout(resolver, 2000))]);
        },
      };
    } catch (e) {
      /* puerto ocupado por otra cosa: el siguiente */
      console.log(`[e2e] el puerto ${port} no se pudo abrir: ${(e as Error).message}`);
    }
  }
  throw new Error(`[e2e] sin puerto libre entre ${base0} y ${base0 + 50}`);
}
