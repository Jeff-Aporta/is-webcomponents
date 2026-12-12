// @contexto INDICE.md · agents/tests/README.md
/**
 * manifest-plugins.test.ts — el INVENTARIO del kit (src/manifest.ts) cubre todo lo que publica el
 *ecosistema como LIB (los plugins del kit) y no miente sobre de quién es cada tag.
 *
 * Guardiánes:
 *   M1. Todo tag que publica una LIB del kit (el REGISTRO `agents/scripts/plugins.json`) está en el
 *       inventario del kit, con su categoría.
 *   M2. Todo item del inventario marcado como «plugin» lo publica ese plugin (el REGISTRO lo dice:
 *       lo que un plugin publica son sus módulos, de ahí sale la URL del catálogo).
 *   M3. No hay tags duplicados en el inventario.
 *
 * Las APPS del ecosistema (el CRM, la app de pedidos) no son LIBs del kit: sus tags los enruta el
 * gateway, no el inventario del kit, y por eso no se exigen aquí.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { definirPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import type { Registro } from '../../../src/cdn/build/catalogo.schemas.ts';

const RAIZ = join(import.meta.dirname, '..', '..', '..');
const REGISTRO = join(RAIZ, 'agents', 'scripts', 'plugins.json');
const MANIFEST = join(RAIZ, 'src', 'manifest.ts');

/** Una LIB del kit es un plugin cuyo repo es de la familia `iswc-*` (las APPS del ecosistema no). */
const esLibDelKit = (repo: string): boolean => /^Jeff-Aporta\/iswc-[\w-]+$/.test(repo);

/**
 * Plugins registrados cuyos tags todavía NO están en el inventario, con la fecha y el motivo.
 * Puente mínimo: cuando sus tags entren en el inventario, esta fila se borra.
 */
const PENDIENTES: Record<string, string> = {
  // `iswc-docs-kit` todavía no está registrado como plugin (encargo `docs-kit-plugin`, 12-dic-2026):
  // cuando se registre, sus tags tienen que entrar en el inventario y esta fila se borra.
  'iswc-docs-kit': 'aún sin registrar en el REGISTRO (encargo docs-kit-plugin): sus tags faltan en el inventario',
};

const registro = (): Registro => JSON.parse(readFileSync(REGISTRO, 'utf8')) as Registro;

/** Tags del inventario del kit, con su categoría y su plugin. */
function inventario(): Array<{ tag: string; title: string; category: string; plugin?: string }> {
  const texto = readFileSync(MANIFEST, 'utf8');
  const items: Array<{ tag: string; title: string; category: string; plugin?: string }> = [];
  for (const linea of texto.split('\n')) {
    const tag = linea.match(/tag:\s*'([^']+)'/)?.[1];
    if (!tag) continue;
    const title = linea.match(/title:\s*'([^']*)'/)?.[1] ?? '';
    const category = linea.match(/category:\s*'([^']*)'/)?.[1] ?? '';
    const plugin = linea.match(/plugin:\s*\{\s*repo:\s*'([^']+)'/)?.[1];
    items.push({ tag, title, category, ...(plugin ? { plugin } : {}) });
  }
  return items;
}

export default definirPruebas([
  {
    nombre: 'manifest-plugins: todo tag de una LIB del kit está en el inventario del kit',
    categoria: 'what',
    correr({ expect, eq }) {
      const inv = new Map(inventario().map((i) => [i.tag, i]));
      const faltan: string[] = [];
      for (const plugin of registro().plugins ?? []) {
        if (!esLibDelKit(plugin.repo)) continue;
        if (PENDIENTES[plugin.app]) continue;
        for (const tag of plugin.tags ?? []) {
          const item = inv.get(tag);
          if (!item) {
            faltan.push(`${tag} (${plugin.app})`);
            continue;
          }
          expect(`${tag}: tiene categoría`, item.category.length > 0);
          expect(`${tag}: lo trae ${plugin.app}`, item.plugin === plugin.repo);
        }
      }
      eq('tags publicados por las LIBs del kit que faltan en el inventario', faltan.join(', '), '');
    },
  },
  {
    nombre: 'manifest-plugins: el inventario no atribuye un tag al plugin que no lo publica',
    categoria: 'what',
    correr({ expect, eq }) {
      // Lo que un plugin PUBLICA son sus módulos (de ahí sale la URL del catálogo); su lista de `tags`
      // es la que el kit exige en el inventario.
      const duenos = new Map<string, string>();
      for (const plugin of registro().plugins ?? []) {
        for (const tag of Object.keys(plugin.modulos ?? {})) duenos.set(tag, plugin.repo);
        for (const tag of plugin.tags ?? []) if (!duenos.has(tag)) duenos.set(tag, plugin.repo);
      }
      const falsos: string[] = [];
      for (const item of inventario()) {
        if (!item.plugin) continue;
        const dueno = duenos.get(item.tag);
        if (dueno === undefined) {
          falsos.push(`${item.tag}: ningún plugin lo publica`);
          continue;
        }
        expect(`${item.tag}: el plugin del inventario es el que lo publica`, item.plugin === dueno);
      }
      eq('atribuciones falsas en el inventario', falsos.join(', '), '');
    },
  },
  {
    nombre: 'manifest-plugins: no hay tags duplicados en el inventario',
    categoria: 'what',
    correr({ expect, eq }) {
      const vistos = new Map<string, number>();
      for (const item of inventario()) vistos.set(item.tag, (vistos.get(item.tag) ?? 0) + 1);
      const repetidos = [...vistos.entries()].filter(([, n]) => n > 1).map(([t]) => t);
      eq('tags repetidos', repetidos.join(', '), '');
    },
  },
]);
