// @contexto INDICE.md · agents/tests/README.md
// agents/tests/governance/quality/plugin-panel-4399.test.ts
//
// Guardián del plugin del panel del 4399 (QUÉ, no CÓMO): el panel se sirve como plugin del kit, con su
// vista, su layout (el armazón del plugin de interfaz del kit) y su ruta; el catálogo lo publica con el
// pin SHA dentro de la URL.
//
// Lo que se comprueba aquí:
//   - el REGISTRO del kit declara el plugin `cola-agentes` con su SHA de 40 hex, su tag, su vista, su
//     layout y su ruta;
//   - el CATÁLOGO publicado sale del registro: el plugin está con su raíz de CDN pineada, con la URL de
//     su vista (con el SHA dentro), con el layout y con la ruta que enruta el gateway.
//
// Lo que NO se comprueba aquí (lo corre la app en su propia gate): que la vista del panel funcione.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const Registry = join(ROOT, 'agents', 'scripts', 'quality', 'plugins.json');
const PUBLICADO = join(ROOT, 'dist', 'cdn', 'catalogo.json');

type Entrada = { app: string; sha: string; prefijo: string; tags: string[]; vistas?: Record<string, { route?: string; tags?: string[]; layout?: string }>; layouts?: Record<string, { tags?: string[] }>; routes?: Record<string, string>; };

type Catalogo = { plugins?: { app: string; sha: string; cdn: string; vistas?: Record<string, unknown>; layouts?: Record<string, unknown> }[]; routes?: Record<string, { plugin: string; vista: string }>; vistas?: Record<string, { plugin: string; url: string; tags: string[] }>; };

const registro = (): { plugins?: Entrada[] } => JSON.parse(readFileSync(Registry, 'utf8'));
const publicado = (): Catalogo => JSON.parse(readFileSync(PUBLICADO, 'utf8'));

export default defineTests([
  {
    nombre: 'panel 4399: el registro declara el plugin con su pin, su vista, su layout y su ruta',
    categoria: 'what',
    correr({ expect, eq }) {
      const entrada = (registro().plugins ?? []).find((p) => p.app === 'cola-agentes');
      expect('el plugin está en el registro', entrada !== undefined);
      expect('el pin es de 40 hex', /^[0-9a-f]{40}$/.test(entrada?.sha ?? ''));
      eq('el prefijo', entrada?.prefijo, 'cola-');
      eq('el tag que trae', entrada?.tags, ['cola-panel']);
      eq('la vista', entrada?.vistas?.panel?.route, 'view/panel/index.html');
      eq('el layout de la vista', entrada?.vistas?.panel?.layout, 'panel');
      eq('el armazón del layout', entrada?.layouts?.panel?.tags, ['iswc-app-shell']);
      eq('la ruta', entrada?.routes?.['/cola'], 'panel');
    },
  },
  {
    nombre: 'panel 4399: el catálogo publica el plugin con la URL de su vista (con el pin dentro)',
    categoria: 'what',
    correr({ expect, eq }) {
      if (!existsSync(PUBLICADO)) throw new Error('falta dist/cdn/catalogo.json: corre `deno task build`');
      const catalogo = publicado();
      const plugin = catalogo.plugins?.find((p) => p.app === 'cola-agentes');
      expect('el plugin está en el catálogo', plugin !== undefined);
      expect('la raíz de CDN lleva el pin', (plugin?.cdn ?? '').includes(plugin?.sha ?? ''));
      const vista = catalogo.vistas?.['cola-agentes/panel'];
      expect('la vista está en el catálogo', vista !== undefined);
      expect('la URL de la vista lleva el pin', (vista?.url ?? '').includes(plugin?.sha ?? ''));
      eq('los tags de la vista', vista?.tags, ['cola-panel']);
      eq('la ruta enruta al plugin', catalogo.routes?.['/cola']?.plugin, 'cola-agentes');
      eq('la ruta abre la vista', catalogo.routes?.['/cola']?.vista, 'panel');
      eq('la ruta del panel de datos la sigue sirviendo su app', catalogo.routes?.['/panel']?.plugin, 'iswc-data-kit');
    },
  },
  {
    nombre: 'panel 4399: un tag lo trae un solo plugin (el panel no se apropia de los del kit)',
    categoria: 'what',
    correr({ expect }) {
      const duenios = new Map<string, string[]>();
      for (const plugin of publicado().plugins ?? []) {
        for (const tag of Object.keys((plugin as { tags?: Record<string, string> }).tags ?? {})) {
          duenios.set(tag, [...(duenios.get(tag) ?? []), plugin.app]);
        }
      }
      const repetidos = [...duenios.entries()].filter(([, apps]) => apps.length > 1);
      expect(`ningún tag lo traen dos plugins: ${repetidos.map(([t, a]) => `${t} (${a.join('/')})`).join(', ')}`, repetidos.length === 0);
    },
  },
]);
