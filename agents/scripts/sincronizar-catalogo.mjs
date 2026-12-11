// @contexto INDICE.md · agents/scripts/README.md
// sincronizar-catalogo.mjs — completa el REGISTRO con lo que publica cada plugin.
//
// El registro (`agents/scripts/plugins.json`) es la fuente del CATÁLOGO AGLOMERADO que publica el kit
// (`dist/cdn/catalogo.json`). Para que el catálogo tenga la URL de cada tag (con el pin SHA dentro), el
// registro necesita el módulo de cada tag: eso lo dice el `plugin.json` que publica cada app.
//
// Qué hace este script:
//   1. Lee el registro.
//   2. Por cada plugin, baja su `plugin.json` del CDN (jsDelivr, con el SHA del registro: el pin manda).
//   3. Copia al registro lo que el manifiesto dice y el registro no tenía: `modulos` (tag → ruta del módulo),
//      `titulo`, `version` y, si el manifiesto ya las trae, `vistas`, `layouts` y `rutas`.
//   4. Escribe el registro (legible) y dice qué cambió.
//
// No borra nada del registro: si un plugin no responde, se queda como está (y avisa).
//
//   deno run -A --no-check agents/scripts/sincronizar-catalogo.mjs            # solo el registro
//   deno run -A --no-check agents/scripts/sincronizar-catalogo.mjs --verificar # solo comprueba (código 1 si falta algo)
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(dirname(here));
const REGISTRO = join(root, 'agents', 'scripts', 'plugins.json');
const CDN_BASE = 'https://cdn.jsdelivr.net/gh/';
const RUTA_POR_DEFECTO = 'dist/cdn/';

/** Quita el sello `?v=` de una ruta de módulo. */
const sinSello = (ruta) => String(ruta ?? '').split('?')[0];

/** La raíz publicada de un plugin (con barra final). */
const raizDe = (p) => `${CDN_BASE}${p.repo}@${p.sha}/${String(p.ruta ?? RUTA_POR_DEFECTO).replace(/^\/+/, '')}`;

/** Normaliza las vistas del manifiesto (v1: `vista → tags`; v2: `vista → {ruta, tags, layout}`). */
const vistasDe = (manifiesto) => {
  const salida = {};
  for (const [nombre, valor] of Object.entries(manifiesto?.vistas ?? {})) {
    if (Array.isArray(valor)) salida[nombre] = { tags: valor.filter((t) => typeof t === 'string') };
    else if (valor && typeof valor === 'object') {
      salida[nombre] = {
        ...(valor.titulo ? { titulo: valor.titulo } : {}),
        ...(valor.ruta ? { ruta: valor.ruta } : {}),
        tags: Array.isArray(valor.tags) ? valor.tags : [],
        ...(valor.layout ? { layout: valor.layout } : {}),
      };
    }
  }
  return salida;
};

/** Los layouts del manifiesto. */
const layoutsDe = (manifiesto) => {
  const salida = {};
  for (const [nombre, valor] of Object.entries(manifiesto?.layouts ?? {})) {
    if (!valor || typeof valor !== 'object') continue;
    salida[nombre] = {
      ...(valor.titulo ? { titulo: valor.titulo } : {}),
      ...(valor.ruta ? { ruta: valor.ruta } : {}),
      tags: Array.isArray(valor.tags) ? valor.tags : [],
    };
  }
  return salida;
};

const args = process.argv.slice(2);
const verificar = args.includes('--verificar');

const texto = await readFile(REGISTRO, 'utf8');
const registro = JSON.parse(texto);
const faltantes = [];
const cambios = [];

for (const plugin of registro.plugins ?? []) {
  if (!/^[0-9a-f]{40}$/.test(plugin.sha ?? '')) continue;
  const url = `${raizDe(plugin)}plugin.json`;
  let manifiesto = null;
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (r.ok) manifiesto = await r.json();
  } catch (e) {
    console.log(`  ${plugin.app.padEnd(16)} no se pudo bajar ${url}: ${e instanceof Error ? e.message : String(e)}`);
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
  const vistas = vistasDe(manifiesto);
  const layouts = layoutsDe(manifiesto);
  const nuevos = {};
  if (Object.keys(modulos).length) nuevos.modulos = modulos;
  if (Object.keys(vistas).length) nuevos.vistas = vistas;
  if (Object.keys(layouts).length) nuevos.layouts = layouts;
  if (manifiesto.titulo && !plugin.titulo) nuevos.titulo = manifiesto.titulo;
  if (manifiesto.version && !plugin.version) nuevos.version = manifiesto.version;
  const iguales = JSON.stringify(plugin.modulos ?? {}) === JSON.stringify(nuevos.modulos ?? {}) &&
    JSON.stringify(plugin.vistas ?? {}) === JSON.stringify(nuevos.vistas ?? {}) &&
    JSON.stringify(plugin.layouts ?? {}) === JSON.stringify(nuevos.layouts ?? {});
  if (iguales) {
    console.log(`  ${plugin.app.padEnd(16)} al día (${Object.keys(modulos).length} tags)`);
    continue;
  }
  cambios.push(plugin.app);
  if (verificar) continue;
  Object.assign(plugin, nuevos);
  console.log(`  ${plugin.app.padEnd(16)} actualizado (${Object.keys(modulos).length} tags, ${Object.keys(vistas).length} vistas)`);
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
