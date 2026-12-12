// @contexto INDICE.md · agents/scripts/README.md
// sincronizar-catalogo.mjs — completa el REGISTRO con lo que publica cada plugin.
//
// El registro (`agents/scripts/plugins.json`) es la fuente del CATÁLOGO AGLOMERADO que publica el kit
// (`dist/cdn/catalogo.json`). Para que el catálogo tenga la URL de cada tag (con el pin SHA dentro), el
// registro necesita el módulo de cada tag: eso lo dice el `plugin.json` que publica cada app.
//
// Qué hace este script:
//   1. Lee el registro.
//   2. Por cada plugin, baja su `plugin.json` del CDN (jsDelivr, con el SHA del registro: el pin manda), o lo
//      lee del DISCO si se le pasa `--local=<app>=<ruta>` (un repo privado no lo sirve el CDN).
//   3. Copia al registro lo que el manifiesto dice y el registro no tenía: `modulos` (tag → ruta del módulo),
//      `tags`, `titulo`, `version` y, si el manifiesto ya las trae, `vistas`, `layouts` y `rutas`.
//   4. Escribe el registro (legible) y dice qué cambió.
//
// No borra nada del registro: si un plugin no responde, se queda como está (y avisa).
//
//   deno run -A --no-check agents/scripts/sincronizar-catalogo.mjs            # solo el registro
//   deno run -A --no-check agents/scripts/sincronizar-catalogo.mjs --verificar # solo comprueba (código 1 si falta algo)
//   deno run -A --no-check agents/scripts/sincronizar-catalogo.mjs --local=crm=/ruta/al/plugin.json
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layoutsDelRegistro, vistasDelRegistro } from '@jeff-aporta/iswc-base/cdn/build/catalogo.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(dirname(here));
const REGISTRO = join(root, 'agents', 'scripts', 'plugins.json');
const CDN_BASE = 'https://cdn.jsdelivr.net/gh/';
const RUTA_POR_DEFECTO = 'dist/cdn/';

/** Quita el sello `?v=` de una ruta de módulo. */
const sinSello = (ruta) => String(ruta ?? '').split('?')[0];

/** La raíz publicada de un plugin (con barra final). */
const raizDe = (p) => `${CDN_BASE}${p.repo}@${p.sha}/${String(p.ruta ?? RUTA_POR_DEFECTO).replace(/^\/+/, '')}`;

const args = process.argv.slice(2);
const verificar = args.includes('--verificar');

/**
 * Los manifiestos que se leen del DISCO en vez del CDN: `--local=<app>=<ruta>` (repetible).
 *
 * Un repo PRIVADO no lo sirve jsDelivr (da 404), asi que su manifiesto se lee del build local: sin el, el
 * registro de ese plugin no se puede completar ni verificar.
 */
const LOCALES = new Map();
for (const arg of args) {
  const m = /^--local=([^=]+)=(.+)$/.exec(arg);
  if (m) LOCALES.set(m[1], m[2]);
}

const texto = await readFile(REGISTRO, 'utf8');
const registro = JSON.parse(texto);
const faltantes = [];
const cambios = [];

for (const plugin of registro.plugins ?? []) {
  if (!/^[0-9a-f]{40}$/.test(plugin.sha ?? '')) continue;
  const url = `${raizDe(plugin)}plugin.json`;
  const local = LOCALES.get(plugin.app);
  let manifiesto = null;
  if (local) {
    try {
      manifiesto = JSON.parse(await readFile(local, 'utf8'));
    } catch (e) {
      console.log(`  ${plugin.app.padEnd(16)} no se pudo leer el manifiesto local ${local}: ${e instanceof Error ? e.message : String(e)}`);
    }
  } else {
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (r.ok) manifiesto = await r.json();
    } catch (e) {
      console.log(`  ${plugin.app.padEnd(16)} no se pudo bajar ${url}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (!manifiesto) {
    faltantes.push(plugin.app);
    continue;
  }
  const modulos = {};
  for (const [tag, href] of Object.entries(manifiesto.tags ?? {})) {
    const ruta = typeof href === 'string' ? href : href?.href;
    if (ruta) modulos[tag] = sinSello(ruta);
  }
  const vistas = vistasDelRegistro(manifiesto?.vistas);
  const layouts = layoutsDelRegistro(manifiesto?.layouts);
  const rutas = manifiesto?.rutas ?? {};
  const nuevos = {};
  if (Object.keys(modulos).length) nuevos.modulos = modulos;
  if (Object.keys(vistas).length) nuevos.vistas = vistas;
  if (Object.keys(layouts).length) nuevos.layouts = layouts;
  if (Object.keys(rutas).length) nuevos.rutas = rutas;
  if (manifiesto.titulo && !plugin.titulo) nuevos.titulo = manifiesto.titulo;
  if (manifiesto.version && !plugin.version) nuevos.version = manifiesto.version;
  // Los tags del registro son los del manifiesto: si el conjunto cambia, se escribe el del manifiesto (si solo
  // cambia el orden, se deja el del registro: reordenar no aporta nada).
  const tagsManifiesto = Object.keys(manifiesto.tags ?? {});
  const tagsRegistro = plugin.tags ?? [];
  const mismosTags = tagsRegistro.length === tagsManifiesto.length && tagsRegistro.every((t) => tagsManifiesto.includes(t));
  if (!mismosTags && tagsManifiesto.length) nuevos.tags = tagsManifiesto;
  // Solo se compara lo que el manifiesto declara: un plugin cuyo manifiesto no trae `vistas` (o `rutas`) no
  // invalida las que ya estan en el registro (pueden venir de otra version de su manifiesto).
  const mismo = (campo) => !nuevos[campo] || JSON.stringify(plugin[campo] ?? {}) === JSON.stringify(nuevos[campo]);
  const iguales = mismo('modulos') && mismo('vistas') && mismo('layouts') && mismo('rutas') && mismosTags;
  if (iguales) {
    console.log(`  ${plugin.app.padEnd(16)} al día (${Object.keys(modulos).length} tags)`);
    continue;
  }
  cambios.push(plugin.app);
  if (verificar) continue;
  Object.assign(plugin, nuevos);
  console.log(`  ${plugin.app.padEnd(16)} actualizado (${Object.keys(modulos).length} tags, ${Object.keys(vistas).length} vistas, ${Object.keys(rutas).length} rutas)`);
}

if (verificar) {
  if (cambios.length || faltantes.length) {
    console.error(`verificar: ${cambios.length} plugins desfasados${faltantes.length ? `, ${faltantes.length} sin manifiesto (${faltantes.join(', ')})` : ''}`);
    console.error('  corrige con: deno run -A --no-check agents/scripts/sincronizar-catalogo.mjs');
    process.exit(1);
  }
  console.log('verificar: el registro está al día');
  process.exit(0);
}

if (cambios.length) {
  await writeFile(REGISTRO, `${JSON.stringify(registro, null, 2)}\n`, 'utf8');
  console.log(`registro actualizado: ${cambios.join(', ')}`);
} else {
  console.log('registro sin cambios');
}
if (faltantes.length) console.log(`sin manifiesto (se quedan como están): ${faltantes.join(', ')}`);
