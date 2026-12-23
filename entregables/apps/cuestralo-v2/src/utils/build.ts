// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
/**
 * build.ts — `deno task build` (después de `build:scss`): el conversor del kit `construirApp`, al MISMO SHA que el pin
 * (`deno task pin` mueve esta URL con el resto). `src/js/**` y `view/**` → `dist/cdn/*.min.mjs` con splitting, `boot.ts`
 * en IIFE, `?v=`, `deps.json`, registrador `m2Loader.min.mjs` y bloque `iswc:precarga` de cada HTML.
 * Guía: agents/skills/iswc-foundation/references/02-deno-y-build.md del kit.
 */
import { join } from 'node:path';
import { stop } from 'esbuild';
import { construirApp, vigilarApp } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@f54190a9c1467b14c016b0a6c5a60c1b1a796393/dist/cdn/build/construir-app.ts';
import { KIT_ARRANQUE, KIT_TAGS, mapaRutas, PREFIJO, SHELL_CRITICO, tagsArranque, VIEW_TAGS } from '../js/kit-tags.ts';

const fuente = (rel: string) => (rel.startsWith('js/') ? `src/${rel}` : rel).replace(/\.js$/, '.ts');
// El módulo que el HTML importa al arrancar (`import('./dist/cdn/js/kit-tags.min.mjs')`). Si la página lo
// precarga (aquí, con `app`), ese import() deja de ser un nivel de red: el módulo ya está en vuelo.
const MODULO_ARRANQUE = 'src/js/kit-tags.ts';
// Las vistas de QA (carrito, checkout, pedido, reserva, catálogo) montan el MISMO shell que la app
// (`<m2-app>`): por eso el shell entra en su lista de precarga.
const vista = (v: 'catalogo' | 'carrito' | 'checkout' | 'pedido' | 'reserva') => ({
  kit: [...SHELL_CRITICO],
  app: ['m2-app', ...VIEW_TAGS[v], MODULO_ARRANQUE],
});
const opts = {
  raiz: join(import.meta.dirname!, '..', '..'),
  prefijo: PREFIJO,
  planos: ['src/js/boot.ts'],
  tags: Object.fromEntries(Object.entries(mapaRutas()).map(([t, r]) => [t, fuente(r)])),
  html: [
    { archivo: 'index.html', kit: [...KIT_ARRANQUE], app: [...tagsArranque(), MODULO_ARRANQUE] },
    { archivo: 'view/catalogo/index.html', ...vista('catalogo') },
    { archivo: 'view/catalogo/demo/index.html', ...vista('catalogo') },
    { archivo: 'view/carrito/index.html', ...vista('carrito') },
    { archivo: 'view/carrito/demo/index.html', ...vista('carrito') },
    { archivo: 'view/checkout/index.html', ...vista('checkout') },
    { archivo: 'view/checkout/demo/index.html', ...vista('checkout') },
    { archivo: 'view/pedido/index.html', ...vista('pedido') },
    { archivo: 'view/pedido/demo/index.html', ...vista('pedido') },
    { archivo: 'view/reserva/index.html', ...vista('reserva') },
    { archivo: 'view/reserva/demo/index.html', ...vista('reserva') },
    { archivo: 'view/demo/index.html', kit: [...KIT_TAGS], app: ['view/demo/components/m2-galeria.ts', MODULO_ARRANQUE] },
  ],
};
await construirApp(opts);
if (Deno.args.includes('--watch')) await vigilarApp(opts, () => new Deno.Command(Deno.execPath(), { args: ['task', 'build:scss'], cwd: opts.raiz }).output());
else await stop();
