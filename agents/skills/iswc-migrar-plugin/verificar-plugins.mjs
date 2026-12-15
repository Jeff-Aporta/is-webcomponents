#!/usr/bin/env node
// @contexto INDICE.md · agents/skills/README.md
// verificar-plugins.mjs — verificación DETERMINISTA de cada paso del protocolo 17 (separar componentes de iswc-base en un plugin).
// El agente NO decide si un paso quedó bien: corre este script y solo marca el paso como hecho si sale con código 0.
// (Piloto del 1-dic-2026: Nemotron marcó los 8 pasos «hecha» sin cumplirlos; este script lo impide.)
//
// Uso:
//   node verificar-plugins.mjs --paso <1..7|todo> --base <carpeta iswc-base> --plugin <carpeta del plugin> \
//        --repo <iswc-graficos> --dominios <charts,data-viz> [--excluir <media/icon,media/icons>]
//   --repo admite el nombre pelado (iswc-ui) o con el dueño (Jeff-Aporta/iswc-ui): las dos formas valen.
// Salida: una línea por comprobación («OK …» / «FALLA …: qué hacer») y el resumen en JSON en la última línea.
// Códigos: 0 = el paso está bien · 1 = el paso tiene fallas (corrígelas o PARA) · 2 = argumentos inválidos.
//
// Este es el verificador CANÓNICO (vive en el kit: se publica en el CDN con las skills). La copia que tenga la skill
// `iswc-migrar-plugin` del perfil debe ser este mismo fichero.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map((s) => { const [k, ...v] = s.split(/\s+/); return [k, v.join(' ')]; }));
if (args.ayuda !== undefined || !args.paso || !args.base || !args.plugin || !args.repo || !args.dominios) {
  console.error('uso: node verificar-plugins.mjs --paso <1..7|todo> --base <iswc-base> --plugin <carpeta> --repo <nombre> --dominios <a,b> [--excluir <dominio/prefijo,...>] [--compartir <dominio/ruta,...>]');
  process.exit(2);
}
const BASE = args.base.replace(/\\/g, '/');
const PLUG = args.plugin.replace(/\\/g, '/');
const DOMINIOS = args.dominios.split(',').map((s) => s.trim()).filter(Boolean);
const EXCLUIR = (args.excluir ?? '').split(',').map((s) => s.trim()).filter(Boolean); // p. ej. media/icon
const COMPARTIR = (args.compartir ?? '').split(',').map((s) => s.trim()).filter(Boolean); // p. ej. overlays/utils/_surface-bar.scss
const SHA40 = /^[0-9a-f]{40}$/;
// El repo puede venir pelado (iswc-ui) o con el dueño (Jeff-Aporta/iswc-ui): el nombre del repo es el último trozo.
const REPO = (args.repo.trim().split('/').pop() ?? args.repo.trim());
// Archivos que se van ENTEROS a un plugin (con el dominio que usan): no son frontera del núcleo y sus imports no cuentan.
// Protocolo 17, sección 2: `overlays/pdf-viewer.*` va con `files/` a iswc-medios.
const SE_VAN_ENTEROS = ['overlays/pdf-viewer'];
const res = [];
const ok = (m) => res.push({ ok: true, m });
const falla = (m, hacer) => res.push({ ok: false, m, hacer });
const git = (cwd, ...a) => { try {
  return execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
} catch {
  return null;
} };
const leer = (f) => {
  try {
    return readFileSync(f, 'utf8');
  } catch {
    return null;
  }
};
const archivos = (d, ext = null) => {
  const r = [];
  if (!existsSync(d)) return r;
  for (const f of readdirSync(d)) {
    const p = join(d, f).replace(/\\/g, '/');
    if (statSync(p).isDirectory()) r.push(...archivos(p, ext));
    else if (!ext || p.endsWith(ext)) r.push(p);
  }
  return r;
};
/** Prefijo de tags del plugin: lo declara su `src/js/kit-tags.ts` (`export const PREFIJO = 'iswd'`). */
const PREFIJO = (leer(join(PLUG, 'src/js/kit-tags.ts')) ?? '').match(/export const PREFIJO\s*=\s*'([^']+)'/)?.[1] ?? 'iswd';
/** Carpeta de los componentes del plugin: `src/js/components/<prefijo>/<dominio>/` (el estándar de las LIBs). */
const CARPETA_COMPONENTES = `src/js/components/${PREFIJO}`;
/** Sin extension: el import de un modulo es `.js` y el fichero del nucleo es `.ts`. */
const sinExt = (p) => p.replace(/\.[^./]+$/, '');
const excluido = (rel) => EXCLUIR.some((e) => rel.startsWith(e) || sinExt(rel).startsWith(sinExt(e)));
/** Ficheros que se copiaron al plugin pero se quedan en el núcleo: no cuentan como «sin mover». */
const compartido = (rel) => COMPARTIR.some((e) => rel.startsWith(e));
const seVaEntero = (rel) => SE_VAN_ENTEROS.some((e) => rel.startsWith(e));
// Componentes del dominio según la HISTORIA de iswc-base (HEAD), no según lo que haya en disco: así no se puede «perder» uno.
const enHead = (dom) => (git(BASE, 'ls-tree', '-r', '--name-only', 'HEAD', `src/components/${dom}/`) ?? '').split('\n').filter(Boolean).map((p) => p.slice('src/components/'.length)).filter((p) => !excluido(p) && !p.endsWith('README.md'));
const tagsDe = (ts) => [...(leer(ts) ?? '').matchAll(/static\s+(?:override\s+)?(?:readonly\s+)?tag\s*=\s*['"]([a-z0-9-]+)['"]/g)].map((m) => m[1]);

function paso1() {
  // `specs` puede estar en la raíz o bajo `agents/`: el estándar `agents/` (ESTANDAR-AGENTES.md) las movió a `agents/specs`.
  const plantilla = [['deno.json'], ['src/js/kit-tags.ts'], ['index.html'], ['AGENTS.md'], ['specs', 'agents/specs'], ['tests', 'agents/tests'], ['scripts/gate', 'agents/scripts/gate']];
  for (const [f, ...alt] of plantilla) {
    const encontrado = [f, ...alt].find((c) => existsSync(join(PLUG, c)));
    encontrado
      ? ok(`plantilla: existe ${encontrado}`)
      : falla(`plantilla: falta ${f}`, f === 'specs'
        ? 'la LIB debe traer sus specs (specs/ en la raíz o agents/specs/ bajo el estándar agents/): se siembran con la plantilla del kit'
        : 'el repo no se creó con create-iswc-app/create-iswc-lib: bórralo y vuelve a correr el comando del paso 1 tal cual; si el comando falla, PARA con su error exacto');
  }
}
function paso2() {
  for (const dom of DOMINIOS) {
    const esperados = enHead(dom).filter((p) => p.endsWith('.md') && !p.endsWith('README.md'));
    if (!esperados.length) {
      // El dominio ya no esta en el HEAD del nucleo: o se movio (esta en el plugin) o nunca existio.
      const enElPlugin = archivos(join(PLUG, CARPETA_COMPONENTES, dom), '.md').filter((p) => !p.endsWith('README.md')).length;
      enElPlugin
        ? ok(`${dom}: ya no esta en iswc-base y esta en el plugin (${enElPlugin} componentes)`)
        : falla(`${dom}: no hay componentes de ese dominio en HEAD de iswc-base ni en el plugin`, 'revisa --dominios y --base');
      continue;
    }
    const faltan = esperados.filter((p) => !existsSync(join(PLUG, CARPETA_COMPONENTES, p)));
    faltan.length ? falla(`${dom}: faltan en el plugin ${faltan.length} de ${esperados.length} componentes (${faltan.slice(0, 5).join(', ')})`, `copia la carpeta COMPLETA del dominio (los 4 archivos de cada componente, schemas.ts, utils/) a ${CARPETA_COMPONENTES}/${dom}/`) : ok(`${dom}: los ${esperados.length} componentes están en el plugin`);
    for (const p of esperados) {
      const b = p.slice(0, -3);
      for (const ext of ['.ts', '.scss', '.json']) if (enHead(dom).includes(b + ext) && !existsSync(join(PLUG, CARPETA_COMPONENTES, b + ext))) falla(`${b}: falta ${ext} en el plugin`, 'un componente = 4 archivos: muévelos juntos');
    }
    const quedan = enHead(dom).filter((p) => !compartido(p) && existsSync(join(BASE, 'src/components', p)));
    quedan.length ? falla(`${dom}: siguen en iswc-base ${quedan.length} archivos`, `en iswc-base: git rm -r src/components/${dom}` + (EXCLUIR.length ? ` (menos ${EXCLUIR.join(', ')})` : '')) : ok(`${dom}: ya no está en iswc-base`);
  }
}
function paso3() {
  const malos = [];
  for (const f of archivos(join(PLUG, 'src'), '.ts')) { const txt = leer(f) ?? ''; for (const m of txt.matchAll(/@jeff-aporta\/iswc-base\/components\/([^'"\s)]+)/g)) {
    const ruta = m[1];
    const dom = ruta.split('/')[0];
    if (!DOMINIOS.includes(dom)) continue;
    if (excluido(ruta)) continue;
    malos.push(`${f.slice(PLUG.length + 1)} → ${ruta}`);
  } }
  malos.length ? falla(`imports que aún apuntan al núcleo para dominios movidos: ${malos.length} (${malos.slice(0, 4).join('; ')})`, 'cámbialos a ruta relativa ../<dominio>/… (mismo plugin) según el paso 3') : ok('imports: ningún archivo del plugin pide al núcleo un dominio movido');
  const nucleo = [];
  for (const f of archivos(join(BASE, 'src/components'), '.ts')) {
    const rel = f.slice(BASE.length + 1);
    if (DOMINIOS.some((d) => rel.startsWith(`src/components/${d}/`) && !excluido(rel.slice('src/components/'.length)))) continue;
    if (seVaEntero(rel.slice('src/components/'.length))) continue;
    const txt = leer(f) ?? '';
    for (const m of txt.matchAll(/iswc-base\/components\/([^'"\s)]+)/g)) {
      const ruta = m[1];
      const dom = ruta.split('/')[0];
      if (!DOMINIOS.includes(dom)) continue;
      if (excluido(ruta)) continue;
      nucleo.push(`${rel} → ${ruta}`);
    }
  }
  nucleo.length ? falla(`el núcleo aún importa dominios movidos: ${nucleo.slice(0, 4).join(', ')}`, 'esto lo arregla el encargo plugins-preparar (sección 2): PARA y repórtalo') : ok('núcleo: no importa ningún dominio movido');
  try {
    execFileSync('deno', ['task', 'check'], { cwd: PLUG, stdio: ['ignore', 'pipe', 'pipe'], timeout: 300e3 });
    ok('deno task check del plugin: sin errores');
  } catch (e) {
    const salida = `${e.stdout ?? ''}${e.stderr ?? ''}`;
    // Sin red (el kit aun no publicado) el typecheck no puede bajar sus fuentes: no es un fallo de rutas.
    if (/unsuccessful tunnel|error sending request|Connect/i.test(salida)) {
      // OJO: en el VPS el proxy del entorno BLOQUEA el CDN ("CONNECT tunnel failed, response 403"). Sin proxy
      // (env -u https_proxy -u HTTPS_PROXY -u http_proxy -u HTTP_PROXY -u all_proxy -u ALL_PROXY) suele funcionar.
      falla('deno task check del plugin: no se pudo descargar el kit del pin (sin red o con el proxy del entorno)', 'prueba sin proxy: env -u https_proxy -u HTTPS_PROXY -u http_proxy -u HTTP_PROXY -u all_proxy -u ALL_PROXY node <verificador> ...; si el kit del pin no esta publicado, publicalo (o usa el espejo local) y vuelve a correr el verificador');
    } else {
      falla(`deno task check del plugin falla (código ${e.status ?? '?'})`, 'corre «deno task check» y corrige SOLO rutas de import; si el error no es de rutas, PARA con el error exacto');
    }
  }
}
function paso4() {
  const kt = leer(join(PLUG, 'src/js/kit-tags.ts')) ?? '';
  const app = (kt.match(/export const APP_TAGS[^=]*=\s*\[([\s\S]*?)\]/) ?? [, ''])[1];
  const tags = new Set();
  for (const dom of DOMINIOS) for (const f of archivos(join(PLUG, CARPETA_COMPONENTES, dom), '.json')) { try {
    const j = JSON.parse(leer(f) ?? '');
    if (typeof j.tag === 'string' && j.tag.startsWith('iswc-')) tags.add(j.tag);
  } catch { /* no es demo */ } }
  const faltan = [...tags].filter((t) => !app.includes(`'${t}'`) && !app.includes(`"${t}"`));
  !tags.size ? falla('no se encontró ningún tag en los .json de demo de los componentes movidos', 'revisa el paso 2') : faltan.length ? falla(`APP_TAGS no tiene ${faltan.length} tags: ${faltan.join(', ')}`, 'agrégalos a APP_TAGS en src/js/kit-tags.ts') : ok(`APP_TAGS tiene los ${tags.size} tags movidos`);
  // El plugin declara sus tags en `registra` (los que NO llevan su prefijo): sin eso, el build no los publica.
  const build = leer(join(PLUG, 'src/utils/build.ts')) ?? '';
  const sinRegistra = [...tags].filter((t) => !t.startsWith(`${PREFIJO}-`) && !/registra\s*:/.test(build));
  sinRegistra.length ? falla(`el build del plugin no declara «registra» con ${sinRegistra.length} tags: ${sinRegistra.join(', ')}`, `en src/utils/build.ts: plugin: { …, registra: [${sinRegistra.map((t) => `'${t}'`).join(', ')}] }`) : ok('el build declara los tags ajenos al prefijo en «registra»');
}
function paso5() {
  const m = leer(join(PLUG, 'view/demo/manifest.json'));
  if (!m) return falla('no existe view/demo/manifest.json', 'créalo según el paso 5');
  let lista = [];
  try {
    const j = JSON.parse(m);
    lista = Array.isArray(j) ? j : (j.componentes ?? j.items ?? []);
  } catch { return falla('view/demo/manifest.json no es JSON válido', 'corrígelo'); }
  const jsons = DOMINIOS.flatMap((dom) => archivos(join(PLUG, CARPETA_COMPONENTES, dom), '.json').filter((f) => !/schemas|utils|\.schemas\./.test(f)));
  const sin = jsons.filter((f) => !lista.some((e) => String(e.file ?? '').split('?')[0].endsWith(f.split('/src/js/components/')[1])));
  sin.length ? falla(`manifest sin demo para ${sin.length} componentes: ${sin.slice(0, 5).map((f) => f.split('/').pop()).join(', ')}`, 'una entrada {tag, file} por componente') : ok(`manifest: ${jsons.length} demos`);
}
function paso6() {
  if (!git(PLUG, 'rev-parse', '--git-dir')) return falla('la carpeta del plugin no es un repo git', 'haz el paso 6 (git init/commit/gh repo create); si git o gh fallan, PARA con el error exacto');
  const head = git(PLUG, 'rev-parse', 'HEAD');
  head && SHA40.test(head) ? ok(`HEAD ${head}`) : falla('el plugin no tiene commits', 'haz el commit del paso 6');
  const remoto = git(PLUG, 'remote', 'get-url', 'origin') ?? '';
  remoto.includes(`Jeff-Aporta/${REPO}`) ? ok(`origin = ${remoto}`) : falla(`origin no apunta a Jeff-Aporta/${REPO} (${remoto || 'sin origin'})`, 'gh repo create … --source . --push');
  const pub = (git(PLUG, 'ls-remote', 'origin', 'HEAD') ?? '').split(/\s/)[0];
  pub && pub === head ? ok('el commit está publicado en GitHub') : falla('el HEAD local no está en GitHub', 'git push');
}
function paso7() {
  const head = git(PLUG, 'rev-parse', 'HEAD') ?? '';
  const regs = ['src/cdn/plugins.json', 'agents/scripts/plugins.json', 'plugins.json'].filter((f) => existsSync(join(BASE, f)));
  if (git(BASE, 'ls-files', '--error-unmatch', 'plugins.json') === null && existsSync(join(BASE, 'plugins.json')))
    falla('iswc-base tiene un plugins.json NUEVO en la raíz', 'bórralo: el registro es el archivo que ya existía (el mismo donde está iswc-diagrams)');
  const conDiagrams = regs.find((f) => (leer(join(BASE, f)) ?? '').includes('iswc-diagrams'));
  if (!conDiagrams) return falla('no encuentro el registro de plugins de iswc-base (el que lista iswc-diagrams)', 'PARA y repórtalo');
  const txt = leer(join(BASE, conDiagrams));
  let entrada = null;
  try {
    const j = JSON.parse(txt);
    const l = Array.isArray(j) ? j : (j.plugins ?? []);
    entrada = l.find((p) => JSON.stringify(p).includes(REPO));
  } catch { /* no JSON */ }
  if (!entrada) return falla(`${conDiagrams} no registra ${REPO}`, 'agrega la entrada igual que la de iswc-diagrams');
  const sha = String(entrada.sha ?? entrada.pin ?? '');
  SHA40.test(sha) ? (sha === head ? ok(`${conDiagrams}: ${args.repo} pineado a ${sha}`) : falla(`${conDiagrams}: el SHA (${sha}) no es el HEAD publicado del plugin (${head || '?'})`, 'pon el SHA del paso 6')) : falla(`${conDiagrams}: el pin de ${args.repo} es «${sha}», no un SHA de 40 hex`, 'regla 5: nunca main/latest/SHA corto');
  // El registro del kit mapea tag → plugin: sin la lista de tags, `L.load('<tag>')` no sabe a qué plugin pedirlo.
  const tags = Array.isArray(entrada.tags) ? entrada.tags.filter((t) => typeof t === 'string' && !!t) : [];
  tags.length ? ok(`${conDiagrams}: ${args.repo} declara ${tags.length} tags`) : falla(`${conDiagrams}: ${args.repo} no declara sus tags`, 'añade "tags": ["<tag>", …] a la entrada: es el registro que usa el loader (plugins.json)');
  (leer(join(BASE, 'src/manifest.ts')) ?? '').includes(REPO) ? ok('galería del kit: enlaza el plugin') : falla('src/manifest.ts no menciona el plugin', 'marca sus componentes como Plugin con enlace al repo (paso 7.2)');
}

const PASOS = { 1: paso1, 2: paso2, 3: paso3, 4: paso4, 5: paso5, 6: paso6, 7: paso7 };
const lista = args.paso === 'todo' ? Object.keys(PASOS) : [args.paso];
for (const p of lista) { if (!PASOS[p]) {
  console.error(`paso inválido: ${p}`);
  process.exit(2);
} const n = res.length;
PASOS[p]();
for (const r of res.slice(n)) r.paso = Number(p);
}
for (const r of res) console.log(`${r.ok ? 'OK   ' : 'FALLA'} [paso ${r.paso}] ${r.m}${r.ok ? '' : ' → ' + r.hacer}`);
const fallas = res.filter((r) => !r.ok).length;
console.log(JSON.stringify({ paso: args.paso, ok: fallas === 0, fallas, comprobaciones: res.length }));
process.exit(fallas ? 1 : 0);
