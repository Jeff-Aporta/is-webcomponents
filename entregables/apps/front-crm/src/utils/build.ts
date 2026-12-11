// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
/**
 * build.ts — `deno task build` (después de `build:scss`): el conversor del kit `construirApp`, al MISMO SHA que el pin
 * (`deno task pin` mueve esta URL con el resto). `src/js/**` y `view/**` → `dist/cdn/*.min.mjs` con splitting, `boot.ts`
 * en IIFE, `?v=`, `deps.json`, registrador `crmLoader.min.mjs` y bloque `iswc:precarga` de cada HTML.
 * Guía: agents/skills/iswc-foundation/references/02-deno-y-build.md del kit.
 */
import { join } from 'node:path';
import { stop } from 'esbuild';
import { construirApp, vigilarApp } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@09c03466c68fe6b57255eee086aca5759cfc73ac/dist/cdn/build/construir-app.ts';
import { KIT_TAGS, mapaRutas, PREFIJO, SHELL_CRITICO, tagsArranque, VIEW_TAGS } from '../js/kit-tags.ts';
import { completarManifiesto } from './plugin-manifiesto.ts';

const fuente = (rel: string) => (rel.startsWith('js/') ? `src/${rel}` : rel).replace(/\.js$/, '.ts');
// El módulo que el HTML importa al arrancar (`import('../../dist/cdn/js/kit-tags.min.mjs')`). Si la página lo
// precarga (aquí, con `app`), ese import() deja de ser un nivel de red: el módulo ya está en vuelo.
const MODULO_ARRANQUE = 'src/js/kit-tags.ts';
const vista = (v: keyof typeof VIEW_TAGS) => ({ kit: [...KIT_TAGS], app: [...VIEW_TAGS[v], MODULO_ARRANQUE] });
const opts = {
  raiz: join(import.meta.dirname!, '..', '..'),
  prefijo: PREFIJO,
  planos: ['src/js/boot.ts'],
  tags: Object.fromEntries(Object.entries(mapaRutas()).map(([t, r]) => [t, fuente(r)])),
  html: [
    { archivo: 'index.html', kit: [...SHELL_CRITICO], app: [...tagsArranque(), MODULO_ARRANQUE] },
    ...(Object.keys(VIEW_TAGS) as (keyof typeof VIEW_TAGS)[]).map((v) => ({ archivo: `view/${v}/index.html`, ...vista(v) })),
    { archivo: 'view/demo/index.html', kit: [...KIT_TAGS], app: ['view/demo/components/crm-galeria.ts', MODULO_ARRANQUE] },
  ],
  // Contrato de plugin (iswc-plugin/v1): otras apps cargan los `crm-*` con `iswcLoader.loadPlugin` (plugin.json + crmLoader.min.mjs).
  // `paletas`: la paleta de MARCA de la app (`src/palettes/*.json`) sale como paleta de plugin: otra app la carga
  // y la cachea igual que el resto. El prefijo `crm-` evita que choque con la de otra app de la misma marca.
  plugin: { app: 'crm', repo: 'Jeff-Aporta/crm', titulo: 'CRM conversacional', paletas: 'src/palettes' },
};
await construirApp(opts);
// El manifiesto iswc-plugin/v1 sale de construirApp; aca se le suman version, ruta (monorepo), vistas y el
// contrato de rendimiento (deps, chunks, hashes).
completarManifiesto(opts.raiz);
if (Deno.args.includes('--watch')) await vigilarApp(opts, () => new Deno.Command(Deno.execPath(), { args: ['task', 'build:scss'], cwd: opts.raiz }).output());
else await stop();
