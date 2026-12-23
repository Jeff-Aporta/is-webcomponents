// @contexto INDICE.md · agents/tests/README.md
/**
 * catalog.test.ts — el CATÁLOGO AGLOMERADO sale del REGISTRO y lleva TODO (tags, vistas, layouts, rutas y URL
 * con el pin SHA dentro).
 *
 * Guardianes:
 *   C1. Todo plugin del registro con SHA de 40 hex y tags no vacíos está en el catálogo.
 *   C2. La raíz de CDN de cada plugin lleva el SHA dentro (es el pin: nunca `main`, nunca un SHA corto).
 *   C3. Cada tag con módulo conocido tiene su URL en el índice `tags`, y esa URL es la del plugin que lo trae.
 *   C4. Cada ruta apunta a una vista que existe, y la vista dice qué tags necesita.
 *   C5. Un tag lo trae UN solo plugin (si aparece dos veces, el catálogo no lo ambigua: el registro manda).
 *   C6. El catálogo publicado (`dist/cdn/catalogo.json`) sale del registro: mismos plugins, mismos SHA.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';
import { buildCatalogo } from '../../../../src/cdn/build/catalogo.ts';
import type { CatalogoOptions, Registry } from '../../../../src/cdn/build/catalogo.schemas.ts';

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const Registry = join(RAIZ, 'agents', 'scripts', 'quality', 'plugins.json');
const PUBLICADO = join(RAIZ, 'dist', 'cdn', 'catalogo.json');

const options: CatalogoOptions = {
  repoKit: 'Jeff-Aporta/is-webcomponents',
  shaKit: 'a'.repeat(40),
  cdnKit: 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/dist/cdn/',
  cdnBase: 'https://cdn.jsdelivr.net/gh/',
  tagsKit: { 'iswc-icon': 'media/icon.min.mjs' },
  generado: '2026-01-01T00:00:00Z',
};

const registro = (): Registry => JSON.parse(readFileSync(Registry, 'utf8')) as Registry;

/** El publicado tiene los mismos plugins con los mismos pines que el registro (el kit es el que pone su SHA). */
function coincidenPines(pines: Map<string, string>, publicado: { plugins?: { app: string; sha: string }[] }): boolean {
  for (const plugin of publicado.plugins ?? []) {
    if (plugin.app === 'iswc-base') continue;
    if (pines.get(plugin.app) !== plugin.sha) return false;
  }
  return true;
}

export default defineTests([
  {
    nombre: 'catalogo: todo plugin del registro está en el catálogo con su raíz de CDN pineada',
    categoria: 'what',
    correr({ expect, eq }) {
      const cat = buildCatalogo(registro(), options);
      const withPin = (registro().plugins ?? []).filter((p) => /^[0-9a-f]{40}$/.test(p.sha) && p.tags.length > 0);
      expect('hay plugins con pin en el registro', withPin.length > 0);
      for (const p of withPin) {
        const inCat = cat.plugins.find((x) => x.app === p.app);
        expect(`${p.app}: está en el catálogo`, inCat !== undefined);
        eq(`${p.app}: el repo`, inCat?.repo, p.repo);
        eq(`${p.app}: el pin`, inCat?.sha, p.sha);
        expect(`${p.app}: la raíz de CDN lleva el pin`, (inCat?.cdn ?? '').includes(p.sha));
        expect(`${p.app}: la raíz de CDN acaba en barra`, (inCat?.cdn ?? '').endsWith('/'));
        expect(`${p.app}: el manifiesto lleva el pin`, (inCat?.manifiesto ?? '').includes(p.sha));
      }
      expect('el kit también es un plugin del catálogo', cat.plugins.some((p) => p.app === 'iswc-base'));
    },
  },
  {
    nombre: 'catalogo: cada tag con módulo tiene su URL (con el pin) y la de su plugin',
    categoria: 'what',
    correr({ expect, eq }) {
      const cat = buildCatalogo(registro(), options);
      const withModule = (registro().plugins ?? []).filter((p) => Object.keys(p.modulos ?? {}).length > 0);
      expect('hay plugins con módulos declarados', withModule.length > 0);
      for (const p of withModule) {
        for (const [tag, modulo] of Object.entries(p.modulos ?? {})) {
          const url = cat.tags[tag]?.url;
          expect(`${tag}: tiene URL`, typeof url === 'string' && url.length > 0);
          expect(`${tag}: la URL lleva el pin`, (url ?? '').includes(p.sha));
          eq(`${tag}: el plugin que lo trae`, cat.tags[tag]?.plugin, p.app);
          eq(`${tag}: la URL acaba en el módulo`, (url ?? '').endsWith(modulo), true);
        }
      }
    },
  },
  {
    nombre: 'catalogo: cada ruta apunta a una vista que existe con sus tags',
    categoria: 'what',
    correr({ expect, eq }) {
      const cat = buildCatalogo(registro(), options);
      const routes = Object.entries(cat.routes);
      expect('hay rutas en el catálogo', routes.length > 0);
      for (const [route, entrada] of routes) {
        expect(`${route}: la ruta empieza por barra`, route.startsWith('/'));
        eq(`${route}: el plugin existe`, entrada.plugin, cat.plugins.find((p) => p.app === entrada.plugin)?.app);
        const vista = cat.vistas[`${entrada.plugin}/${entrada.vista}`];
        expect(`${route}: la vista existe`, vista !== undefined);
        expect(`${route}: la vista tiene tags`, Array.isArray(vista?.tags));
      }
    },
  },
  {
    nombre: 'catalogo: un tag lo trae un solo plugin',
    categoria: 'what',
    correr({ expect, eq }) {
      const cat = buildCatalogo(registro(), options);
      const duenios = new Map<string, string[]>();
      for (const plugin of cat.plugins) {
        for (const tag of Object.keys(plugin.tags)) duenios.set(tag, [...(duenios.get(tag) ?? []), plugin.app]);
      }
      const repetidos = [...duenios.entries()].filter(([, apps]) => apps.length > 1);
      eq('ningún tag lo traen dos plugins', repetidos.map(([t, a]) => `${t} (${a.join('/')})`).join(', '), '');
    },
  },
  {
    nombre: 'catalogo: el publicado sale del registro (mismos plugins y mismos pines)',
    categoria: 'how',
    correr({ expect, eq }) {
      if (!existsSync(PUBLICADO)) throw new Error('falta dist/cdn/catalogo.json: corre `deno task build`');
      const publicado = JSON.parse(readFileSync(PUBLICADO, 'utf8'));
      eq('el esquema del publicado', publicado.schema, 'iswc-catalogo/v1');
      const cat = buildCatalogo(registro(), options);
      const pines = new Map(cat.plugins.map((p) => [p.app, p.sha]));
      expect('los pines del publicado son los del registro', coincidenPines(pines, publicado));
    },
  },
]);
