// @contexto INDICE.md · agents/scripts/README.md
/**
 * staging.mjs — el staging de SCSS→CSS (`.tmp-scss/src/`): compilar lo que falte y
 * publicar hoja a hoja.
 *
 * El staging es un artefacto LOCAL y compartido: `deno task build:scss` lo publica y
 * `deno task build` lo lee. Antes se renegaba el directorio entero (staging → prev, tmp →
 * staging): entre los dos `rename` el staging NO existia, y quien leia en esa ventana
 * (el esbuild de otro build, el dev server) reventaba con
 * «Could not resolve .tmp-scss/src/<hoja>.css». Con dos builds a la vez en el mismo repo
 * (el gate y el sync) la ventana la pillaba cualquiera y el build caia en rojo.
 *
 * Aqui hay las dos piezas, y las dos dejan el staging SIEMPRE completo para quien lea:
 *
 *   completarStaging({ srcDir, cssRoot })  compila las hojas que falten (aqui mismo).
 *   publicarStaging({ tmpStagingDir, stagingDir })  publica hoja a hoja por `rename`
 *     atomico: el directorio destino no desaparece nunca y cada hoja entra de una en una.
 *
 * El `.scss` es la fuente; el `.css` del staging es un artefacto que se regenera.
 */
import { existsSync, readdirSync } from 'node:fs';
import { copyFile, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';

/**
 * El compilador de SCSS (`sass`) se carga DE FORMA PEREZOSA (al compilar, no al importar).
 * Motivo: este módulo lo importa el runner de pruebas, que importa todos los ficheros de
 * prueba a la vez; resolver el paquete npm en paralelo hacia el mismo `DENO_DIR` se
 * intercala y el import falla («Cannot read properties of undefined»). Cargandolo al
 * compilar, importar el módulo no necesita npm.
 */
let sassPerezoso = null;

/** El paquete `sass` (se carga la primera vez que hace falta). */
async function sass() {
  if (!sassPerezoso) sassPerezoso = await import('sass');
  return sassPerezoso;
}

/** Los `.scss` de `dir`, recursivamente (ordenados por ruta). */
function sheetsOf(dir) {
  const out = [];
  const caminar = (d) => {
    let entradas;
    try {
      entradas = readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entradas) {
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        caminar(join(d, e.name));
      } else if (e.isFile() && e.name.endsWith('.scss')) out.push(join(d, e.name));
    }
  };
  caminar(dir);
  return out.sort();
}

/** Compila un `.scss` con las opciones del kit (expandido, sin source map). */
async function compilarSheet(scssAbs, srcDir) {
  const { compile } = await sass();
  const r = compile(scssAbs, {
    style: 'expanded',
    sourceMap: false,
    // Parciales compartidos por nombre sin extension (`@use 'tokens'`).
    loadPaths: [dirname(scssAbs), join(srcDir, 'styles')],
    importers: [],
    silenceDeprecations: ['legacy-js-api', 'import', 'global-builtin', 'color-functions'],
  });
  return r.css;
}

/**
 * Compila en el staging las hojas que falten (las que no tienen `.css` ahi).
 * Devuelve cuantas compilo (0 = el staging ya estaba completo).
 */
export async function completarStaging({ srcDir, cssRoot }) {
  let compiladas = 0;
  for (const scssAbs of sheetsOf(srcDir)) {
    const rel = relative(srcDir, scssAbs).split(sep).join('/').replace(/\.scss$/, '.css');
    const destino = join(cssRoot, rel);
    if (existsSync(destino)) continue;
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(destino, await compilarSheet(scssAbs, srcDir), 'utf8');
    compiladas += 1;
  }
  return compiladas;
}

/**
 * Publica el staging temporal sobre el staging vivo, hoja a hoja y por `rename` atomico.
 * - El directorio destino NUNCA se renombra ni se borra: quien lea siempre lo encuentra.
 * - Cada hoja entra de una en una: quien lea ve la hoja vieja o la nueva, nunca media.
 * - Las hojas que ya no estan en la publicacion (su `.scss` se borro) se van al final.
 */
export async function publishStaging({ tmpStagingDir, stagingDir }) {
  const publicadas = new Set();
  await mkdir(stagingDir, { recursive: true });
  for (const cssRel of sheetsCssOf(tmpStagingDir)) {
    const rel = relative(tmpStagingDir, cssRel).split(sep).join('/');
    const destino = join(stagingDir, rel);
    await mkdir(dirname(destino), { recursive: true });
    const tmp = `${destino}.tmp-${process.pid}`;
    await copyFile(cssRel, tmp);
    await rename(tmp, destino);
    publicadas.add(rel);
  }
  let retiradas = 0;
  for (const viejo of sheetsCssOf(stagingDir)) {
    const rel = relative(stagingDir, viejo).split(sep).join('/');
    if (publicadas.has(rel)) continue;
    await rm(viejo, { force: true });
    retiradas += 1;
  }
  return { publicadas: publicadas.size, retiradas };
}

/** Los `.css` de `dir`, recursivamente. */
function sheetsCssOf(dir) {
  const out = [];
  const caminar = (d) => {
    let entradas;
    try {
      entradas = readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entradas) {
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        caminar(join(d, e.name));
      } else if (e.isFile() && e.name.endsWith('.css')) out.push(join(d, e.name));
    }
  };
  caminar(dir);
  return out.sort();
}
