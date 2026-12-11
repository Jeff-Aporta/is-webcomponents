// @vendor 2026-10-14T16:13:19.844Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/src/utils/build.ts
// @contexto INDICE.md · agents/skills/README.md
/**
 * build.ts — `deno task build` (después de `build:scss`): el conversor del kit `construirApp`, al MISMO SHA que el pin
 * (`deno task pin` mueve esta URL con el resto). `src/js/**` y `view/**` → `dist/cdn/*.min.mjs` con splitting, `boot.ts`
 * en IIFE, `?v=`, `deps.json`, registrador `__PREFIJO__Loader.min.mjs` y bloque `iswc:precarga` de cada HTML.
 * `plugin` publica `dist/cdn/plugin.json` (`iswc-plugin/v1`) y copia `src/palettes/*.json` a `dist/cdn/palettes/`: otra app
 * carga esta con `iswcLoader.cargarPlugin({ usuario, repo, sha })` (rutas fijas; ver references/15-spa-y-paginas-sueltas.md §3).
 * Guía: skills/iswc-foundation/references/02-deno-y-build.md del kit.
 */
import { join } from 'node:path';
import { stop } from 'esbuild';
import { construirApp, vigilarApp } from 'https://cdn.jsdelivr.net/gh/__REPO__@__SHA__/dist/cdn/build/construir-app.ts';
import { KIT_TAGS, mapaRutas, PREFIJO, SHELL_CRITICO, tagsArranque, VIEW_TAGS } from '../js/kit-tags.ts';

const fuente = (rel: string) => (rel.startsWith('js/') ? `src/${rel}` : rel).replace(/\.js$/, '.ts');
// El módulo que el HTML importa al arrancar (`import('./dist/cdn/js/kit-tags.min.mjs')`). Si la página lo precarga
// (aquí, con `app`), ese import() deja de ser un nivel de red: el módulo ya está en vuelo.
const MODULO_ARRANQUE = 'src/js/kit-tags.ts';
const hola = { kit: [...SHELL_CRITICO], app: [...VIEW_TAGS.hola, MODULO_ARRANQUE] };
const raiz = join(import.meta.dirname!, '..', '..');
const version = (JSON.parse(Deno.readTextFileSync(join(raiz, 'deno.json'))) as { version?: string }).version ?? '0.1.0';
const opts = {
  raiz,
  prefijo: PREFIJO,
  plugin: { app: '__APP__', repo: '__APP_REPO__', titulo: '__TITULO__', version, paletas: 'src/palettes' },
  planos: ['src/js/boot.ts'],
  // El playground (`demo/`) va en la RAÍZ del repo: sus módulos también se compilan.
  entradas: ['src/js', 'view', 'demo'],
  tags: Object.fromEntries(Object.entries(mapaRutas()).map(([t, r]) => [t, fuente(r)])),
  html: [
    { archivo: 'index.html', kit: [...SHELL_CRITICO], app: [...tagsArranque(), MODULO_ARRANQUE] },
    { archivo: 'view/hola/index.html', ...hola },
    // La vista aislada con datos de muestra: vive en el playground (`demo/`), en la raíz.
    { archivo: 'demo/hola/index.html', ...hola },
    // El playground: el shell compartido del kit (`iswc-doc-demo`) + el catálogo de la app (`demo/manifest.json`).
    { archivo: 'demo/index.html', kit: ['iswc-doc-demo', ...KIT_TAGS], app: ['demo/components/__PREFIJO__-galeria.ts', MODULO_ARRANQUE] },
  ],
};
await construirApp(opts);
if (Deno.args.includes('--watch')) await vigilarApp(opts, () => new Deno.Command(Deno.execPath(), { args: ['task', 'build:scss'], cwd: opts.raiz }).output());
else await stop();
