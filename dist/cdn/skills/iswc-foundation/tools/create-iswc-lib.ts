// @contexto INDICE.md · agents/skills/README.md
/**
 * create-iswc-lib — crea una LIB iswc (plugin del kit) nueva con el estándar iswc-foundation.
 *
 * Se ejecuta DIRECTO desde la URL (Deno no necesita descargar ni clonar nada) o desde un checkout local:
 *   deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ \
 *     https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-lib.mjs mi-lib --prefijo=iswg --repo-lib=Jeff-Aporta/iswc-graficos
 *   deno run -A agents/skills/iswc-foundation/tools/create-iswc-lib.ts ../mi-lib --prefijo=iswg --repo-lib=Jeff-Aporta/iswc-graficos
 *
 * Opciones:
 *   --prefijo=<p>      prefijo de los tags del plugin (`<p>-…`). Default: primera palabra del nombre.
 *   --titulo=<t>       título visible. Default: el nombre de la carpeta.
 *   --repo-lib=<o/n>   repo de la LIB NUEVA (el que se publica). OJO: NO es `--repo`.
 *   --puerto=<n>       puerto de `deno task serve`. Default 4300.
 *   --sha=<sha40>      pin del kit. Default: el SHA desde el que corre esta herramienta
 *                      (el SHA de su URL, o `origin/main` del checkout local: siempre publicado).
 *   --repo=<o/n>       repo DEL KIT (del que se copian las herramientas). Default Jeff-Aporta/is-webcomponents.
 *   --host=<url>       sitio donde se publica la LIB (`deno.json` → `iswc.host`; base de `<html data-icons>`).
 *   --kit-local=<r>    modo pruebas: usa el checkout local del kit como fuente (plantillas, vendor y URLs por
 *                      `file://`). Para probar una plantilla sin publicar (el pin local puede ir por delante).
 *
 * Qué es una LIB: un repo propio que publica COMPONENTES del kit como plugin (`dist/cdn/plugin.json`,
 * contrato `iswc-plugin/v1`; su registrador `dist/cdn/<prefijo>Loader.min.mjs` los registra en el loader).
 * No tiene shell propio: su demo es la raíz (`index.html`) con el shell compartido del kit.
 *
 * Crea el esqueleto COMPLETO (registro de tags, base de componentes, Zod, SCSS, build con `?v=`, demo con el
 * shell del kit, gate de pruebas con sus casos base, sync, specs WHAT sembradas, .gitignore, labs y workflow)
 * y vendoriza las tools del kit al MISMO SHA del pin. Deja la LIB lista para `deno install` + `deno task build`.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, symlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Flags: `--k=v` y `--k v` (los dos formatos). */
function parseArgs(argv: string[]): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith('--')) continue;
    const [k, ...v] = a.slice(2).split('=');
    if (v.length) out[k!] = v.join('=');
    else if (i + 1 < argv.length && !argv[i + 1]!.startsWith('--')) out[k!] = argv[++i]!;
    else out[k!] = true;
  }
  return out;
}
const args = parseArgs(Deno.args);
/** Valor de una opción de línea de comandos: solo si trae texto (un flag sin valor es `true`). */
function txt(args: Record<string, string | true>, clave: string): string | undefined {
  const v = args[clave];
  return typeof v === 'string' ? v : undefined;
}
const carpeta = Deno.args.find((a) => !a.startsWith('--'));
if (!carpeta) {
  console.error('uso: create-iswc-lib <carpeta> [--prefijo=p] [--titulo=t] [--repo-lib=o/n] [--puerto=n] [--sha=sha40] [--repo=o/n] [--host=url]');
  Deno.exit(2);
}
const destino = resolve(carpeta);
if (existsSync(destino) && readdirSync(destino).length) {
  console.error(`create-iswc-lib: ${destino} existe y no está vacía (no se pisa nada).`);
  Deno.exit(2);
}

const AQUI = new URL('./', import.meta.url);
const remoto = AQUI.protocol !== 'file:';
/** Raíz del kit desde esta herramienta: `…/skills/iswc-foundation/tools/` → 3 niveles arriba (repo o dist/cdn). */
const KIT = new URL('../../../', AQUI);
/** Modo pruebas: el checkout local del kit (`--kit-local=<ruta>`). */
const kitLocal = args['kit-local'] ? resolve(String(args['kit-local'])) : null;

async function leer(url: URL): Promise<string> {
  if (!remoto) return readFileSync(fileURLToPath(url), 'utf8');
  const r = await fetch(url);
  if (!r.ok) throw new Error(`create-iswc-lib: ${r.status} ${url.href}`);
  return r.text();
}

/** `dueño/repo` del kit: `--repo`, o el de la URL desde la que corre (raw/jsDelivr), o el nombre por defecto. */
const REPO_KIT = txt(args, 'repo') ?? import.meta.url.match(/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\//)?.[1]
  ?? import.meta.url.match(/cdn\.jsdelivr\.net\/gh\/([^/]+\/[^@]+)@/)?.[1] ?? 'Jeff-Aporta/is-webcomponents';

/** SHA del checkout local (modo pruebas): el commit que hay en el árbol (el vendor sale de ahí). */
function shaDelCheckout(ruta: string): string | null {
  try {
    const r = new Deno.Command('git', { args: ['-C', ruta, 'rev-parse', 'HEAD'] }).outputSync();
    const sha = new TextDecoder().decode(r.stdout).trim();
    return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

async function shaPorDefecto(): Promise<string> {
  const deUrl = import.meta.url.match(/@([0-9a-f]{40})\//)?.[1] ?? import.meta.url.match(/\/([0-9a-f]{40})\//)?.[1];
  if (deUrl) return deUrl;
  if (kitLocal) {
    const sha = shaDelCheckout(kitLocal);
    if (sha) return sha;
    throw new Error('create-iswc-lib: --kit-local no es un checkout de git (sin SHA)');
  }
  if (remoto) {
    // Online desde `@main`: el último commit PUBLICADO de la rama, como lo resuelven vendor y pin-update (jsDelivr).
    const { opciones, ultimoPublicado } = await import('../../../../src/vendor-distributions/shared/tools/pin-update.mjs');
    const u = await ultimoPublicado(opciones({ repo: REPO_KIT, rama: 'main' }));
    if (u.sha) return u.sha;
    throw new Error(`create-iswc-lib: no pude resolver el último commit publicado de ${REPO_KIT}@main (¿sin red?); pasa --sha=<sha40>`);
  }
  // Checkout local: el último SHA PUBLICADO (origin/main); el PIN local puede ir por delante del remoto.
  try {
    const r = await new Deno.Command('git', { args: ['-C', fileURLToPath(KIT), 'rev-parse', 'origin/main'] }).outputSync();
    const sha = new TextDecoder().decode(r.stdout).trim();
    if (/^[0-9a-f]{40}$/.test(sha)) return sha;
  } catch {
    /* sin git: PIN */
  }
  const pin = join(fileURLToPath(KIT), 'PIN');
  if (existsSync(pin)) return readFileSync(pin, 'utf8').trim();
  throw new Error('create-iswc-lib: no sé el SHA del kit; pasa --sha=<sha40>');
}

const nombre = basename(destino);
/** Identificador del plugin (`plugin.app`): minúsculas, dígitos y guiones (lo exige `loadPlugin`). */
const appId = nombre.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'lib';
const prefijo = (txt(args, 'prefijo') ?? appId.split('-')[0] ?? 'lib').toLowerCase();
if (!/^[a-z][a-z0-9]*$/.test(prefijo)) {
  console.error(`create-iswc-lib: prefijo inválido "${prefijo}" (minúsculas y dígitos, empieza por letra, sin guiones).`);
  Deno.exit(2);
}
const sha = txt(args, 'sha') ?? await shaPorDefecto();
if (!/^[0-9a-f]{40}$/.test(sha)) {
  console.error(`create-iswc-lib: --sha debe ser un SHA de 40 hex (pines fijos), no "${sha}".`);
  Deno.exit(2);
}
/** Repo de la LIB nueva: `--repo-lib` (o `<dueño del kit>/<nombre>`). */
const REPO_LIB = String(args['repo-lib'] ?? `${REPO_KIT.split('/')[0]}/${nombre}`);
if (!/^[\w.-]+\/[\w.-]+$/.test(REPO_LIB)) {
  console.error(`create-iswc-lib: --repo-lib debe ser "dueño/repo", no "${REPO_LIB}".`);
  Deno.exit(2);
}
const MARCAS: Record<string, string> = {
  __APP__: nombre,
  __APP_ID__: appId,
  __PREFIJO__: prefijo,
  __CLASE__: prefijo[0]!.toUpperCase() + prefijo.slice(1),
  __TITULO__: txt(args, 'titulo') ?? nombre,
  __SHA__: sha,
  __REPO__: REPO_KIT,
  __REPO_LIB__: REPO_LIB,
  __PUERTO__: txt(args, 'puerto') ?? '4300',
};
const hostPorDefecto = `https://${REPO_LIB.split('/')[0]!.toLowerCase()}.github.io/${REPO_LIB.split('/')[1]}/`;
const host = txt(args, 'host') ?? hostPorDefecto;
if (!/^https?:\/\/\S+$/.test(host)) {
  console.error(`create-iswc-lib: --host debe ser una URL http(s), no "${host}".`);
  Deno.exit(2);
}
MARCAS.__HOST__ = host.endsWith('/') ? host : `${host}/`;
const marcar = (s: string) => s.replace(/__(APP_ID|APP|REPO_LIB|PREFIJO|CLASE|TITULO|SHA|REPO|PUERTO|HOST)__/g, (m) => MARCAS[m] ?? m);

/**
 * Ficheros de `templates/` (las de la APP) que NO aplican a una LIB: la vista de ejemplo, el componente
 * transversal de ejemplo, las pruebas e2e de la app y la prueba de la vista `hola`.
 */
const EXCLUIDOS_LIB = ['view/hola/', 'view/demo/components/', 'src/js/components/', 'tests/e2e/', 'tests/vistas/bienvenida.test.ts'];

/** Capas de plantillas: la de la app (heredada) y la de la lib (sobrescribe). */
async function plantilla(rel: string): Promise<string> {
  return (await leer(new URL(`../${rel}/manifest.json`, AQUI))) as string;
}

/** Copia una capa de plantillas en la LIB (marca las rutas y el texto). */
async function copiarCapa(capa: string, excluir: (rel: string) => boolean): Promise<number> {
  const manifest = JSON.parse(await plantilla(capa)) as { archivos: string[] };
  let n = 0;
  for (const rel of manifest.archivos) {
    if (excluir(rel)) continue;
    // La cabecera `@vendor <ISO> <kit>@main …` es del kit (barrido de skills): la LIB nace sin ella (y sin ref @main).
    const texto = (await leer(new URL(`../${capa}/${rel}`, AQUI))).replace(/^[ \t]*(?:\/\/|<!--|#)[ \t]*@vendor \d{4}-\d\d-\d\dT[^\n]*\r?\n/m, '');
    const salida = join(destino, marcar(rel));
    mkdirSync(dirname(salida), { recursive: true });
    writeFileSync(salida, marcar(texto));
    n++;
  }
  return n;
}

const nApp = await copiarCapa('templates', (rel) => EXCLUIDOS_LIB.some((x) => rel === x || rel.startsWith(x)));
const nLib = await copiarCapa('templates-lib', () => false);

// Los `mixins` de una LIB: los componentes que vienen del kit usan `@use 'mixins'` (los mixins del kit: `papel`,
// `reset-boton`…), y el vendor los deja en `.cache/iswc-base/scss/mixins.scss`. Los mixins DE LA APP (los del
// estándar, que el kit no trae) se renombran a `app-mixins` para que no tapen a los del kit en el loadPath.
const mixinsApp = join(destino, 'src', 'styles', '_mixins.scss');
if (existsSync(mixinsApp)) {
  const destinoMixins = join(destino, 'src', 'styles', '_app-mixins.scss');
  const texto = await Deno.readTextFile(mixinsApp);
  await Deno.writeTextFile(
    destinoMixins,
    `// _app-mixins.scss — los mixins DE LA APP (no los del kit).\n` +
      `// Los componentes que vienen de iswc-base usan \`@use 'mixins'\`: ese nombre es el de los mixins del KIT\n` +
      `// (vendorizados en .cache/iswc-base/scss/mixins.scss). Los de la app se renombran para no taparlos.\n` +
      texto.replace(/^\/\/ _mixins\.scss[^\n]*\n/m, ''),
  );
  await Deno.remove(mixinsApp);
}

// 2) Vendor del kit: al MISMO SHA del pin. En modo local se copia del checkout (sin red); si no, lo baja el
//    propio `scripts/vendor/vendor-iswc-tools.mjs` de la LIB (una sola lista de archivos), siempre del CDN/raw
//    fijado al SHA publicado: la LIB nace hermética.
if (kitLocal) {
  vendorLocal(kitLocal, sha);
} else {
  const r = await new Deno.Command(Deno.execPath(), {
    args: ['run', '-A', join('scripts', 'vendor', 'vendor-iswc-tools.mjs')],
    cwd: destino,
    stdout: 'inherit',
    stderr: 'inherit',
  }).output();
  if (r.code) throw new Error(`create-iswc-lib: vendor-iswc-tools.mjs falló (${r.code})`);
}

// 2b) Módulo compartido `deno-utils` (lo importa `src/vendor/iswc-base/tools/test-cooldown.ts`: sin él, `deno task test`
//     no arranca): se copia del kit al MISMO SHA del pin, con su `vendor.json`, como en iswc-ui/iswc-datos/iswc-medios.
for (const rel of ['vendor/deno-utils/ficheros/atomico.mjs', 'vendor/deno-utils/reintentos/reintentar.mjs', 'vendor/deno-utils/vendor.json']) {
  const texto = kitLocal
    ? readFileSync(join(kitLocal, rel), 'utf8')
    : await (async () => {
      const r = await fetch(`https://raw.githubusercontent.com/${REPO_KIT}/${sha}/${rel}`);
      if (!r.ok) throw new Error(`create-iswc-lib: ${r.status} ${rel}@${sha.slice(0, 12)} (módulo compartido deno-utils)`);
      return r.text();
    })();
  mkdirSync(dirname(join(destino, rel)), { recursive: true });
  writeFileSync(join(destino, rel), texto);
}

/**
 * Vendor LOCAL (modo pruebas, `--kit-local`): copia del checkout las mismas herramientas que baja
 * `scripts/vendor/vendor-iswc-tools.mjs`, con la misma cabecera `@vendor` (el pin sigue siendo el del checkout).
 */
function vendorLocal(kit: string, pin: string): void {
  const archivos: [string, string][] = [
    ['tools/schemas.ts', 'vendor-distributions/shared/schemas.ts'],
    ['tools/test-cooldown.ts', 'vendor-distributions/shared/testing/test-cooldown.ts'],
    ['tools/pruebas.ts', 'vendor-distributions/shared/testing/pruebas.ts'],
    ['tools/sync-entregable.ts', 'vendor-distributions/shared/tools/sync-entregable.ts'],
    ['tools/pin-update.mjs', 'vendor-distributions/shared/tools/pin-update.mjs'],
  ];
  const aplanar = (dest: string, texto: string): string =>
    dest.startsWith('tools/') ? texto.replace(/(['"])\.\.\/schemas\.(ts|js)\1/g, '$1./schemas.$2$1') : texto;
  for (const [rel, enKit] of archivos) {
    const texto = readFileSync(join(kit, 'src', enKit), 'utf8');
    const destinoF = join(destino, 'src', 'vendor', 'iswc-base', rel);
    mkdirSync(dirname(destinoF), { recursive: true });
    writeFileSync(destinoF, `// @vendor is-webcomponents@${pin} dist/cdn/${enKit}\n// No editar: se cambia en el kit y se descarga con \`deno task vendor:iswc\`.\n${aplanar(rel, texto)}`);
  }
  // Grafo de módulos del kit al pin (`dist/cdn/deps.json`): desde F7 es un índice (`categorias`) y el cierre va
  // en `deps/<cat>.json`: se bajan las partes y se escribe el grafo unido (`{ sha, tags, core, v }`).
  const deps = JSON.parse(readFileSync(join(kit, 'dist', 'cdn', 'deps.json'), 'utf8')) as {
    sha?: string;
    categorias?: Record<string, string>;
    tags?: Record<string, unknown>;
    core?: Record<string, unknown>;
    v?: Record<string, unknown>;
  };
  const unido: { sha?: string; tags: Record<string, unknown>; core: Record<string, unknown>; v: Record<string, unknown> } = {
    sha: deps.sha,
    tags: {},
    core: {},
    v: {},
  };
  if (deps.categorias && typeof deps.categorias === 'object') {
    for (const cat of [...new Set([...Object.values(deps.categorias), 'core'])].sort()) {
      const parte = JSON.parse(readFileSync(join(kit, 'dist', 'cdn', 'deps', `${cat}.json`), 'utf8')) as {
        tags?: Record<string, unknown>;
        core?: Record<string, unknown>;
        v?: Record<string, unknown>;
      };
      Object.assign(unido.tags, parte.tags ?? {});
      Object.assign(unido.core, parte.core ?? {});
      Object.assign(unido.v, parte.v ?? {});
    }
  } else {
    Object.assign(unido.tags, deps.tags ?? {});
    Object.assign(unido.core, deps.core ?? {});
    Object.assign(unido.v, deps.v ?? {});
  }
  const destinoDeps = join(destino, 'src', 'vendor', 'iswc-base', 'deps.json');
  mkdirSync(dirname(destinoDeps), { recursive: true });
  writeFileSync(destinoDeps, `${JSON.stringify(unido)}\n`);
  // Skill general del kit (índice de todos los componentes) en specs/iswc/kit/, fijada al pin.
  // La skill del kit vive en `agents/skills/iswc-base/` desde la migración a `agents/`; en un
  // checkout viejo del kit sigue en `agents/skills/iswc-base/`: se buscan las dos.
  const skillKit = ['SKILL.md', 'catalog.md', 'reference.md', 'PROMPT.md', 'tools/build.md', 'tools/local.md', 'tools/migrate.md', 'tools/runtime.md'];
  const baseSkill = ['agents/skills/iswc-base', 'agents/skills/iswc-base'].find((b) => existsSync(join(kit, b, 'SKILL.md'))) ?? 'agents/skills/iswc-base';
  for (const rel of skillKit) {
    const origen = join(kit, baseSkill, rel);
    if (!existsSync(origen)) continue;
    const destinoSkill = join(destino, 'specs', 'iswc', 'kit', rel);
    mkdirSync(dirname(destinoSkill), { recursive: true });
    writeFileSync(destinoSkill, `<!-- Copia de ${baseSkill}/${rel} del kit ${REPO_KIT}@${pin}. No editar: se refresca con \`deno task vendor:iswc\`. -->\n${readFileSync(origen, 'utf8')}`);
  }
  // Parciales SCSS del kit (`@use 'kit'`): los baja `deno task vendor:scss`; en local, se copian de aquí.
  const parciales: [string, string][] = [
    ['src/styles/_kit.scss', '_kit.scss'],
    ['src/styles/kit/_familias.scss', 'kit/_familias.scss'],
    ['src/styles/kit/_funciones.scss', 'kit/_funciones.scss'],
    ['src/styles/kit/_mixins.scss', 'kit/_mixins.scss'],
    ['src/core/diagram-kit.scss', 'diagram-kit.scss'],
  ];
  let nScss = 0;
  for (const [origen, destinoRel] of parciales) {
    const origenF = join(kit, origen);
    if (!existsSync(origenF)) continue;
    const destinoF = join(destino, '.cache', 'iswc-base', 'scss', destinoRel);
    mkdirSync(dirname(destinoF), { recursive: true });
    writeFileSync(destinoF, `// @vendor ${REPO_KIT}@${pin} ${origen}\n${readFileSync(origenF, 'utf8')}`);
    nScss++;
  }
  console.log(`[create-iswc-lib] vendor local <- ${kit}@${pin.slice(0, 12)} (${archivos.length + 1} ficheros + skill del kit + ${nScss} parciales scss)`);
}

/**
 * Modo local: las URLs del kit que USA Deno (el alias de `deno.json` y el import de `construirApp`) pasan a
 * `file://` del checkout; el resto (HTML, `iswc.ts`, `assets/dl.js`) conserva la URL publicada, que es la que
 * ve el navegador y la que audita `deno task pin`.
 */
if (kitLocal) {
  const base = pathToFileURL(kitLocal).href.replace(/\/$/, ''); // file:///D:/... (también en Windows)
  const ficheros = ['deno.json', join('src', 'utils', 'build.ts'), join('assets', 'dl.js')];
  for (const rel of ficheros) {
    const ruta = join(destino, rel);
    if (!existsSync(ruta)) continue;
    let texto = readFileSync(ruta, 'utf8');
    texto = texto
      .replaceAll(`https://cdn.jsdelivr.net/gh/${REPO_KIT}@${sha}/dist/cdn/`, `${base}/dist/cdn/`)
      .replaceAll(`https://raw.githubusercontent.com/${REPO_KIT}/${sha}/`, `${base}/`);
    writeFileSync(ruta, texto);
  }
  // Las deps npm: sin red no se instalan; se reutiliza el `node_modules` del checkout del kit (si lo hay) y se
  // ajusta la versión de esbuild a la instalada (el binario nativo va con ella).
  const nmKit = join(kitLocal, 'node_modules');
  if (existsSync(nmKit)) {
    const destinoNm = join(destino, 'node_modules');
    if (!existsSync(destinoNm)) symlinkSync(nmKit, destinoNm, 'dir');
    const pkgEsbuild = join(nmKit, 'esbuild', 'package.json');
    const ruta = join(destino, 'deno.json');
    let texto = readFileSync(ruta, 'utf8').replace(/"nodeModulesDir": "auto"/, '"nodeModulesDir": "manual"');
    if (existsSync(pkgEsbuild)) {
      const v = (JSON.parse(readFileSync(pkgEsbuild, 'utf8')) as { version?: string }).version;
      if (v) texto = texto.replace(/"esbuild": "npm:esbuild@[^"]+"/, `"esbuild": "npm:esbuild@${v}"`);
      console.log(`[create-iswc-lib] node_modules del checkout (esbuild@${v ?? '?'})`);
    }
    writeFileSync(ruta, texto);
  }
}

/**
 * Estándar `agents/`: la capa de agentes de la LIB vive bajo `agents/` (specs, runbooks, scripts, skills), como
 * en `iswc-ui`, `iswc-datos` e `iswc-medios`. Las plantillas traen `specs/` en la raíz (las comparten las apps);
 * aquí se mueve a `agents/specs/` y se reescriben las referencias de ruta (md, scripts, manifiestos). Es
 * determinista: mismas entradas, mismo árbol. `deno task vendor:iswc` ya escribe en `agents/specs/iswc/kit/`.
 */
function aEstandarAgents(): number {
  const TEXTO = /\.(md|ts|mjs|json|html|yml|yaml|txt)$/;
  const SALTAR = new Set(['node_modules', '.cache', '.git']);
  let n = 0;
  const recorre = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const ruta = join(dir, e.name);
      if (e.isDirectory()) {
        if (!SALTAR.has(e.name) && ruta !== join(destino, 'src', 'vendor')) recorre(ruta);
      } else if (TEXTO.test(e.name)) {
        const antes = readFileSync(ruta, 'utf8');
        const despues = antes
          .replace(/join\(ROOT, 'specs'/g, "join(ROOT, 'agents', 'specs'")
          .replace(/'ls-files', 'specs'/g, "'ls-files', 'agents/specs'")
          .replace(/(?<![\w./-])specs\//g, 'agents/specs/');
        if (despues !== antes) {
          writeFileSync(ruta, despues);
          n++;
        }
      }
    }
  };
  recorre(destino);
  const specs = join(destino, 'specs');
  if (existsSync(specs)) {
    mkdirSync(join(destino, 'agents'), { recursive: true });
    renameSync(specs, join(destino, 'agents', 'specs'));
  }
  for (const sub of ['runbooks', 'scripts', 'skills']) {
    mkdirSync(join(destino, 'agents', sub), { recursive: true });
    writeFileSync(join(destino, 'agents', sub, '.gitkeep'), '');
  }
  return n;
}
const nAgents = aEstandarAgents();
console.log(`[create-iswc-lib] estándar agents/: specs/ -> agents/specs/ (${nAgents} ficheros con rutas reescritas) + runbooks, scripts, skills`);

console.log(`
create-iswc-lib: ${nombre} creada en ${destino}
  prefijo   <${prefijo}-*>   ·   kit ${MARCAS.__REPO__}@${sha.slice(0, 12)}
  repo      ${REPO_LIB}   ·   published ${MARCAS.__HOST__}
  plantillas: ${nApp} (app) + ${nLib} (lib)

Siguiente:
  cd ${carpeta}
  deno install
  deno task build
  deno task serve        → http://127.0.0.1:${MARCAS.__PUERTO__}/  (galería en la raíz)
  deno task test:all

Agentes: AGENTS.md → agents/specs/README.md → agents/specs/iswc/ (nuevo-componente, demo-componente, nueva-vista, actualizar-pin).
Para mover dominios del núcleo a esta LIB: migrar-a-plugin (ver references/18-crear-lib.md).
`);
