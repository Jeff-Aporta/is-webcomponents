// @contexto INDICE.md · agents/skills/README.md
/**
 * migrar-a-plugin — mueve dominios de componentes de `iswc-base` a una LIB (plugin) y deja todo en su sitio.
 *
 *   deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ \
 *     https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs \
 *     --base <iswc-base> --plugin <carpeta> --dominios charts,data-viz [--excluir media/icon,media/icons] [--compartir overlays/utils/_surface-bar.scss] [--sha-plugin <sha40>] [--simular]
 *
 * Qué hace (determinista e IDEMPOTENTE: se puede volver a correr sin romper nada):
 *   (a) copia cada dominio COMPLETO (los 4 archivos de cada componente + `schemas.ts` + `utils/` + `README.md`)
 *       de `<base>/src/components/<dominio>/` a `<plugin>/src/js/components/<prefijo>/<dominio>/`;
 *       los EXCLUIDOS (`--excluir media/icon`) NO se copian y SE QUEDAN en el núcleo (el ícono es del núcleo);
 *       los COMPARTIDOS (`--compartir overlays/utils/_surface-bar.scss`) se copian y TAMBIÉN se quedan (los usan los dos);
 *   (b) `git rm` del dominio en la base (solo lo que se va: lo excluido y lo compartido se quedan);
 *   (c) reescribe los imports: dentro del plugin, `@jeff-aporta/iswc-base/components/<dominio movido>/…`
 *       → relativo; en la base, `@jeff-aporta/iswc-base/components/<dominio movido>/…` → el alias del plugin
 *       (`@<app>/…`), y el tag del componente movido pasa a `static deps` (lo carga el loader);
 *   (d) llena `APP_TAGS` del plugin con el `tag` de cada `.json` `iswc-preview/v1` movido (y `RUTAS` con su ruta);
 *   (e) genera `view/demo/manifest.json` del plugin (una entrada por componente);
 *   (f) con `--sha-plugin`: registra el plugin en el registro de plugins de la base (`agents/scripts/plugins.json`, el
 *       mismo donde está iswc-diagrams) pineado a ese SHA y marca sus componentes como «Plugin» (con enlace al
 *       repo) en `src/manifest.ts`;
 *   (g) imprime un informe JSON de lo que hizo. Con `--simular` NO escribe nada (solo informa).
 *
 * Los tags NO se renombran (regla del autor): un componente `iswc-bar-chart` sigue siendo `iswc-bar-chart`.
 * Eso obliga a que el prefijo del plugin sea el del kit (`iswc-`), porque el conversor del kit solo publica
 * tags que empiezan por el prefijo del plugin. Con `--renombrar-tags` se renombran al prefijo del plugin
 * (tag, `static tag`, ficha `.json` y `name:` del `.md`).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';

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
const lista = (v: unknown): string[] => (typeof v === 'string' ? v : '').split(',').map((s) => s.trim()).filter(Boolean);

if (!args.base || !args.plugin || !args.dominios) {
  console.error('uso: migrar-a-plugin --base <iswc-base> --plugin <carpeta> --dominios <a,b> [--excluir media/icon,media/icons] [--compartir overlays/utils/_surface-bar.scss] [--sha-plugin <sha40>] [--simular]');
  Deno.exit(2);
}
const BASE = resolve(String(args.base));
const PLUGIN = resolve(String(args.plugin));
const DOMINIOS = lista(args.dominios);
const EXCLUIR = lista(args.excluir);
/** Ficheros que se COPIAN al plugin y SE QUEDAN en el núcleo (los usan los dos: `--compartir overlays/utils/_surface-bar.scss`). */
const COMPARTIR = lista(args.compartir);
const SHA_PLUGIN = args['sha-plugin'] ? String(args['sha-plugin']) : null;
const SIMULAR = Boolean(args.simular);
const RENOMBRAR = Boolean(args['renombrar-tags']);

if (!existsSync(BASE) || !existsSync(PLUGIN)) {
  console.error(`migrar-a-plugin: ${!existsSync(BASE) ? BASE : PLUGIN} no existe`);
  Deno.exit(2);
}
if (SHA_PLUGIN && !/^[0-9a-f]{40}$/.test(SHA_PLUGIN)) {
  console.error(`migrar-a-plugin: --sha-plugin debe ser un SHA de 40 hex, no "${SHA_PLUGIN}"`);
  Deno.exit(2);
}

/** Prefijo de tags del plugin (de su `kit-tags.ts`). */
function prefijoDelPlugin(): string {
  const ruta = join(PLUGIN, 'src', 'js', 'kit-tags.ts');
  const m = existsSync(ruta) ? readFileSync(ruta, 'utf8').match(/export const PREFIJO\s*=\s*'([^']+)'/)?.[1] : null;
  if (!m) throw new Error('migrar-a-plugin: el plugin no declara PREFIJO en src/js/kit-tags.ts');
  return m;
}
const PREFIJO = prefijoDelPlugin();
/** Nombre estable del plugin (`plugin.app`): el de la carpeta, en minúsculas y guiones. */
const APP = basename(PLUGIN).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

const informe: Record<string, unknown> = {
  ok: true,
  simulado: SIMULAR,
  base: BASE,
  plugin: PLUGIN,
  app: APP,
  prefijo: PREFIJO,
  dominios: [],
  componentes: [],
  tags: [] as string[],
  ficherosCopiados: 0,
  ficherosEliminados: 0,
  importsReescritos: 0,
  depsAnadidos: 0 as number,
  subcomponentes: [] as unknown[],
  avisos: [] as string[],
  errores: [] as string[],
};
const avisos = informe.avisos as string[];
const errores = informe.errores as string[];

/** Ficheros de un dominio, con su ruta relativa (sin `src/components/<dominio>/`). */
function listarDominio(origen: string): string[] {
  const out: string[] = [];
  const visitar = (dir: string, prefijo: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = prefijo ? `${prefijo}/${e.name}` : e.name;
      if (e.isDirectory()) visitar(join(dir, e.name), rel);
      else out.push(rel);
    }
  };
  if (existsSync(origen)) visitar(origen, '');
  return out;
}

/** ¿Coincide el fichero con una de las rutas de la lista? (`media/icon` → `icon.ts`, `icon.scss`…; `media/icons` → la carpeta `icons/`). */
function coincide(dominio: string, rel: string, lista: string[]): boolean {
  for (const ex of lista) {
    const [d, ...resto] = ex.split('/');
    if (d !== dominio) continue;
    const sub = resto.join('/');
    if (!sub) return true;
    if (rel === sub || rel.startsWith(`${sub}/`)) return true;
    const sinExt = rel.replace(/\.[^.]+$/, '');
    if (sinExt === sub) return true;
  }
  return false;
}

/** ¿Está el fichero excluido? (`--excluir media/icon` → `icon.ts`, `icon.scss`…; `media/icons` → la carpeta `icons/`).
 *  Un fichero excluido NO se copia al plugin y SE QUEDA en el núcleo. */
function excluido(dominio: string, rel: string): boolean {
  return coincide(dominio, rel, EXCLUIR);
}

/** ¿Está el fichero compartido? (`--compartir overlays/utils/_surface-bar.scss`): se COPIA al plugin y SE QUEDA
 *  en el núcleo (lo usan los dos: `pdf-viewer.scss` y `window.scss`). */
function compartido(dominio: string, rel: string): boolean {
  return coincide(dominio, rel, COMPARTIR);
}

/** Tag de un componente: el de su ficha `iswc-preview/v1` (o el `static tag` de su `.ts`). */
function tagDe(ficheroJson: string, ficheroTs: string): string | null {
  if (existsSync(ficheroJson)) {
    try {
      const def = JSON.parse(readFileSync(ficheroJson, 'utf8')) as { tag?: string };
      if (def.tag) return def.tag;
    } catch { /* ficha ilegible: se prueba el .ts */ }
  }
  if (existsSync(ficheroTs)) {
    const m = readFileSync(ficheroTs, 'utf8').match(/static\s+(?:override\s+)?tag\s*=\s*'([^']+)'/);
    if (m) return m[1]!;
  }
  return null;
}

/** Ruta relativa de import entre dos ficheros del plugin (ambos RELATIVOS a la raíz del plugin). */
function relativa(desde: string, hasta: string): string {
  let r = relative(dirname(desde), hasta).split('\\').join('/');
  if (!r.startsWith('.')) r = `./${r}`;
  return r;
}

const movidos = new Set(DOMINIOS);
/** Todos los tags movidos (para las dependencias). */
const tagsPorDominio = new Map<string, string[]>();
/** Tags de los SUBCOMPONENTES (viven en el módulo de su padre): la LIB tambien los publica. */
const subTags: string[] = [];
/** Ruta publicada (relativa a `dist/cdn/`) de cada tag movido. */
const rutaPorTag = new Map<string, string>();
/** Ficheros copiados de cada dominio (para el manifiesto de la galería, aunque el dominio ya no esté en la base). */
const copiadosPorDominio = new Map<string, string[]>();
/** Ficheros COMPARTIDOS de cada dominio (copiados al plugin, pero se quedan en el núcleo). */
const compartidosPorDominio = new Map<string, string[]>();
/** Dominio → (tag → ficha `<tag>.json`) de cada componente con módulo propio. */
const fichaPorDominio = new Map<string, Map<string, string>>();
/** Lo mismo, para los SUBCOMPONENTES (ficha propia, módulo del padre). */
const fichaSubPorDominio = new Map<string, Map<string, string>>();

// ── (a) Copia de cada dominio ────────────────────────────────────────────────
for (const dominio of DOMINIOS) {
  const origen = join(BASE, 'src', 'components', dominio);
  const destino = join(PLUGIN, 'src', 'js', 'components', PREFIJO, dominio);
  // El dominio puede estar YA movido (la herramienta es idempotente: se puede volver a correr para
  // registrar el plugin). En ese caso los tags se leen de la copia que hay en el plugin.
  const yaMovido = !existsSync(origen);
  // OJO: el dominio puede seguir en el núcleo CON PARTE (p. ej. `media` conserva el ícono): si el plugin ya
  // tiene su copia, las fichas de verdad son las de la COPIA (en el núcleo ya no están los componentes).
  const copiaEnPlugin = listarDominio(destino).length > 0;
  if (yaMovido) {
    avisos.push(`el dominio "${dominio}" no está en ${join('src', 'components', dominio)} de la base (ya movido): se leen sus tags de la copia del plugin`);
  }
  const raizLectura = (yaMovido || copiaEnPlugin) ? destino : origen;
  const ficheros = listarDominio(raizLectura);
  const copiados: string[] = [];
  const excluidos: string[] = [];
  const compartidos: string[] = [];
  for (const rel of ficheros) {
    // Un fichero COMPARTIDO se copia aunque su carpeta esté excluida (`--compartir` gana sobre `--excluir`).
    if (!compartido(dominio, rel) && excluido(dominio, rel)) {
      excluidos.push(rel);
      continue;
    }
    const de = join(raizLectura, rel);
    const a = join(destino, rel);
    if (!SIMULAR && !yaMovido) {
      mkdirSync(dirname(a), { recursive: true });
      writeFileSync(a, readFileSync(de));
    }
    copiados.push(rel);
    if (compartido(dominio, rel)) compartidos.push(rel);
    (informe.ficherosCopiados as number)++;
  }
  // Los tags del dominio (de sus fichas iswc-preview/v1, leídos del ORIGEN: en simulación no hay copia).
  // Un tag solo es COMPONENTE si tiene su propio `.ts` (los sub-tags, como `iswc-map-marker`, viven en el
  // `.ts` de su padre: se declaran en el manifiesto del kit, no en el de la LIB).
  const tsDelDominio = copiados.filter((r) => r.endsWith('.ts'));
  const tags: string[] = [];
  const subcomponentes: { tag: string; ficha: string }[] = [];
  for (const rel of copiados) {
    if (!rel.endsWith('.json')) continue;
    const t = tagDe(join(raizLectura, rel), join(raizLectura, rel.replace(/\.json$/, '.ts')));
    if (!t) continue;
    const propio = tsDelDominio.find((r) => tagDe(join(raizLectura, r), join(raizLectura, r)) === t);
    if (!propio) {
      subcomponentes.push({ tag: t, ficha: rel });
      if (!fichaSubPorDominio.has(dominio)) fichaSubPorDominio.set(dominio, new Map());
      fichaSubPorDominio.get(dominio)!.set(t, rel);
      // El subcomponente comparte el módulo de su padre: lo dice el front matter de su .md (`source: ./kanban.ts`).
      try {
        const md = readFileSync(join(raizLectura, rel.replace(/\.json$/, '.md')), 'utf8');
        const src = md.match(/^source:\s*\.\/([^\s]+?)\.ts\s*$/m)?.[1];
        if (src) rutaPorTag.set(t, `js/components/${PREFIJO}/${dominio}/${src}`);
      } catch { /* sin .md: la ruta se deja a mano */ }
      continue;
    }
    tags.push(t);
    rutaPorTag.set(t, `js/components/${PREFIJO}/${dominio}/${propio.replace(/\.ts$/, '')}`);
    if (!fichaPorDominio.has(dominio)) fichaPorDominio.set(dominio, new Map());
    fichaPorDominio.get(dominio)!.set(t, rel);
  }
  tagsPorDominio.set(dominio, tags);
  for (const s of subcomponentes) subTags.push(s.tag);
  copiadosPorDominio.set(dominio, copiados);
  compartidosPorDominio.set(dominio, compartidos);
  if (subcomponentes.length) {
    (informe.subcomponentes as unknown[]).push(...subcomponentes.map((s) => ({ dominio, ...s })));
  }
  (informe.dominios as unknown[]).push({ dominio, origen: relative(BASE, origen), destino: relative(PLUGIN, destino), ficheros: copiados.length, excluidos, compartidos, tags });
}

// ── (c) Reescritura de imports DENTRO del plugin ────────────────────────────
for (const [dominio, tags] of tagsPorDominio) {
  const destino = join(PLUGIN, 'src', 'js', 'components', PREFIJO, dominio);
  for (const rel of listarDominio(destino)) {
    if (!/\.(ts|mjs|js)$/.test(rel)) continue;
    const ruta = join(destino, rel);
    const original = readFileSync(ruta, 'utf8');
    let texto = original;
    // `@jeff-aporta/iswc-base/components/<dominio movido>/x.js` → relativo al destino real.
    // La ruta RELATIVA se calcula desde la ruta completa del fichero dentro del plugin.
    const desde = `src/js/components/${PREFIJO}/${dominio}/${rel}`;
    texto = texto.replace(/(['"])(@jeff-aporta\/iswc-base\/components\/)([^'"]+)\1/g, (todo, q, _pre, rutaKit) => {
      const partes = rutaKit.split('/');
      const dom = partes[0]!;
      if (!movidos.has(dom)) return todo;
      const destinoRel = `js/components/${PREFIJO}/${rutaKit.replace(/\.js$/, '')}`;
      // Si el fichero NO se movió (excluido: `media/icon`), su import sigue siendo al alias del kit.
      const enPlugin = join(PLUGIN, 'src', destinoRel);
      if (!existsSync(`${enPlugin}.ts`) && !existsSync(enPlugin)) return todo;
      return `${q}${relativa(desde, `src/${destinoRel}`)}${q}`;
    });
    // Imports RELATIVOS a un componente que NO se mueve (p. ej. `media/avatar.ts` → `./icon`: el ícono se
    // queda en el núcleo). Se piden al ALIAS del kit, que es lo que el loader puede resolver.
    const raizPlugin = join(PLUGIN, 'src', 'js', 'components', PREFIJO);
    const raizNucleo = join(BASE, 'src', 'components');
    texto = texto.replace(/(from\s*|import\s*\(\s*|import\s*)(['"])(\.\.?\/[^'"]+)\2/g, (todo, pre, q, rel) => {
      const dirFichero = dirname(join(raizPlugin, dominio, rel));
      const sinExt = rel.replace(/\.[^./]+$/, '');
      const candidatas = [rel, `${sinExt}.ts`, `${sinExt}.mjs`].map((c) => resolve(dirFichero, c));
      // ¿Se copió al plugin? Si sí, el import relativo sigue siendo valido.
      if (candidatas.some((p) => existsSync(p))) return todo;
      // ¿Sigue en el nucleo? Entonces se pide al alias del kit.
      const enNucleo = candidatas.map((p) => join(raizNucleo, relative(raizPlugin, p))).find((p) => existsSync(p));
      if (!enNucleo) return todo;
      const relCore = relative(raizNucleo, enNucleo).split('\\').join('/');
      return `${pre}${q}@jeff-aporta/iswc-base/components/${relCore.replace(/\.ts$/, '.js')}${q}`;
    });
    if (texto !== original) {
      if (!SIMULAR) writeFileSync(ruta, texto);
      (informe.importsReescritos as number)++;
    }
  }
  void tags;
}

// ── (c) SCSS: los parciales del NÚCLEO que usa un componente (`@use '../../core/diagram-kit'`)
//     pasan a ser parciales VENDORIZADOS del kit (`@use 'diagram-kit'`; los baja `deno task vendor:scss`).
for (const [dominio, copiados] of copiadosPorDominio) {
  const destino = join(PLUGIN, 'src', 'js', 'components', PREFIJO, dominio);
  for (const rel of copiados) {
    if (!rel.endsWith('.scss')) continue;
    const ruta = join(destino, rel);
    const original = readFileSync(ruta, 'utf8');
    // Un `@use` que sale del dominio (relativo con `..`) apunta al núcleo: se vendoriza por su nombre.
    const texto = original.replace(/(@use\s+['"])(\.\.[^'"]*)(['"])/g, (todo, a, rutaUp, b) => {
      const nombre = basename(rutaUp).replace(/\.scss$/, '');
      return `${a}${nombre}${b}`;
    });
    if (texto === original) continue;
    if (!SIMULAR) writeFileSync(ruta, texto);
    (informe.importsReescritos as number)++;
  }
}

// Tag de cada componente movido (se lee ANTES de borrar el dominio del núcleo).
/** Ruta en el kit (relativa a `src/components/`) → tag del componente movido. */
const tagPorRuta = new Map<string, string>();
for (const [dominio, tags] of tagsPorDominio) {
  const dir = join(BASE, 'src', 'components', dominio);
  for (const rel of listarDominio(dir)) {
    if (!rel.endsWith('.json')) continue;
    const t = tagDe(join(dir, rel), join(dir, rel.replace(/\.json$/, '.ts')));
    if (t) tagPorRuta.set(`${dominio}/${rel.replace(/\.json$/, '')}.js`, t);
  }
  void tags;
}

// ── (b) Borrado del dominio en la base (`git rm`) ────────────────────────────
// OJO: solo se borra lo que SE VA. Los ficheros EXCLUIDOS (`--excluir media/icon`) se quedan en el núcleo
// (el ícono es del núcleo) y los COMPARTIDOS (`--compartir overlays/utils/_surface-bar.scss`) también:
// se copiaron al plugin, pero el núcleo los sigue usando.
for (const dominio of DOMINIOS) {
  const origen = join(BASE, 'src', 'components', dominio);
  if (!existsSync(origen)) continue;
  const aBorrar = listarDominio(origen).filter((rel) => !excluido(dominio, rel) && !compartido(dominio, rel));
  if (SIMULAR) {
    (informe.ficherosEliminados as number)++;
    continue;
  }
  if (aBorrar.length) {
    const r = await new Deno.Command('git', {
      args: ['-C', BASE, 'rm', '--quiet', '--ignore-unmatch', ...aBorrar.map((rel) => `src/components/${dominio}/${rel}`)],
      stdout: 'inherit',
      stderr: 'inherit',
    }).output();
    if (r.code) {
      errores.push(`git rm de src/components/${dominio} falló (rc=${r.code})`);
      continue;
    }
    // Las carpetas que quedan vacías (p. ej. `media/schemas.ts`) se borran: git no las versiona.
    for (const rel of aBorrar) {
      const dir = join(BASE, 'src', 'components', dominio, dirname(rel));
      try {
        Deno.removeSync(dir);
      } catch { /* la carpeta no está vacía (queda algo excluido o compartido) */ }
    }
  }
  (informe.ficherosEliminados as number)++;
}

// ── (c) En la BASE: los imports hacia los dominios movidos pasan a CARGA POR EL LOADER ──
//     (el núcleo nunca importa un plugin): el import dinámico se sustituye por la espera al tag
//     y el tag entra en `static deps` (lo pide el loader al conectar).
const ALIAS = `@jeff-aporta/${APP}/`;
for (const cat of readdirSync(join(BASE, 'src', 'components'), { withFileTypes: true }).filter((e) => e.isDirectory())) {
  if (movidos.has(cat.name)) continue;
  for (const rel of listarDominio(join(BASE, 'src', 'components', cat.name))) {
    if (!/\.(ts|mjs|js)$/.test(rel)) continue;
    const ruta = join(BASE, 'src', 'components', cat.name, rel);
    const original = readFileSync(ruta, 'utf8');
    if (!/@jeff-aporta\/iswc-base\/components\//.test(original)) continue;
    const usados = new Set<string>();
    let texto = original.replace(/import\(\s*(['"])@jeff-aporta\/iswc-base\/components\/([^'"]+)\1\s*\)/g, (todo, q, rutaKit) => {
      const tag = tagPorRuta.get(rutaKit.replace(/\.js$/, '.js'));
      if (!tag) return todo;
      usados.add(tag);
      return `customElements.whenDefined('${tag}').then(() => undefined)`;
    });
    // Imports ESTÁTICOS a un componente movido: no se pueden convertir sin cambiar lógica → se avisa.
    for (const m of texto.matchAll(/from\s*(['"])@jeff-aporta\/iswc-base\/components\/([^'"]+)\1/g)) {
      const dom = m[2]!.split('/')[0]!;
      if (!movidos.has(dom)) continue;
      avisos.push(`${join('src', 'components', cat.name, rel)}: import estático de ${m[2]} (componente movido): revísalo a mano (el núcleo no puede importar un plugin)`);
    }
    if (!usados.size) continue;
    const etiqueta = texto.match(/static\s+(?:override\s+)?tag\s*=\s*'([^']+)'/)?.[1];
    if (etiqueta) {
      const nuevo = etiquetaDe(texto, etiqueta, [...usados]);
      if (nuevo && nuevo !== texto) {
        texto = nuevo;
        (informe.depsAnadidos as number)++;
      }
    }
    if (texto !== original) {
      if (!SIMULAR) writeFileSync(ruta, texto);
      (informe.importsReescritos as number)++;
    }
  }
}

/** Añade los tags movidos al `static deps` de la clase (si no están). */
function etiquetaDe(texto: string, tag: string, tags: string[]): string | null {
  const reTag = new RegExp(`(^[ \\t]*)static\\s+(?:override\\s+)?tag\\s*=\\s*'${tag}';`, 'm');
  const m = texto.match(reTag);
  if (!m) return null;
  const sangria = m[1]!;
  const reDeps = /(^([ \t]*)static\s+(override\s+)?deps\s*=\s*\[([^\]]*)\];)/m;
  const md = texto.match(reDeps);
  if (md) {
    const actuales = md[4]!.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    const nuevos = [...new Set([...actuales, ...tags])];
    if (nuevos.length === actuales.length) return null;
    // En el kit `deps` es un estático de la clase base: lleva `override`.
    const conOverride = md[3] ? 'override ' : '';
    return texto.replace(reDeps, `${md[2]!}static ${conOverride}deps = [${nuevos.map((t) => `'${t}'`).join(', ')}];`);
  }
  return texto.replace(reTag, `${m[0]}\n${sangria}static override deps = [${tags.map((t) => `'${t}'`).join(', ')}];`);
}

/** Inserta una línea JSON después de un ancla, sin reformatear el fichero entero. */
function insertarLinea(texto: string, ancla: RegExp, linea: string): string | null {
  const m = texto.match(ancla);
  if (!m) return null;
  const sangria = `${m[0].match(/^[ \t]*/)?.[0] ?? ''}  `;
  return texto.replace(ancla, `${m[0]}\n${sangria}${linea}`);
}

// ── Alias del plugin en el `deno.json` de la base ───────────────────────────
if (tagsPorDominio.size && SHA_PLUGIN) {
  const rutaDen = join(BASE, 'deno.json');
  if (existsSync(rutaDen)) {
    const textoDen = readFileSync(rutaDen, 'utf8');
    const repo = String(args['repo-plugin'] ?? `Jeff-Aporta/${basename(PLUGIN)}`);
    const url = `https://cdn.jsdelivr.net/gh/${repo}@${SHA_PLUGIN}/dist/cdn/`;
    if (!textoDen.includes(`"${ALIAS}"`)) {
      const nuevo = insertarLinea(textoDen, /("imports"\s*:\s*\{)/, `"${ALIAS}": "${url}",`);
      if (nuevo) {
        if (!SIMULAR) writeFileSync(rutaDen, nuevo);
        (informe.importsReescritos as number)++;
      } else avisos.push('deno.json de la base: no se encontró el bloque "imports" (revisa el alias a mano)');
    }
  }
}

// ── (d)+(e) El plugin: APP_TAGS, RUTAS y el manifiesto de la demo ───────────
const todosTags = [...tagsPorDominio.values()].flat();
(informe.tags as string[]).push(...todosTags);
if (tagsPorDominio.size) {
  // kit-tags.ts del plugin: APP_TAGS + RUTAS (se regeneran, es idempotente).
  const rutaTags = join(PLUGIN, 'src', 'js', 'kit-tags.ts');
  const textoTags = readFileSync(rutaTags, 'utf8');
  const listaTags = [...todosTags, ...subTags].map((t) => `'${t}'`).join(', ');
  const rutas = [...rutaPorTag.entries()].map(([t, r]) => `  '${t}': '${r}',`).join('\n');
  let nuevo = textoTags
    .replace(/export const APP_TAGS: readonly string\[\] = \[[^\]]*\];/, `export const APP_TAGS: readonly string[] = [${listaTags}];`)
    .replace(/export const RUTAS: Record<string, string> = \{[^}]*\};/, `export const RUTAS: Record<string, string> = {\n${rutas}\n};`);
  // El aviso es solo si el fichero NO tiene la forma que el script regenera (idempotencia: si ya estaba igual, no pasa nada).
  if (!/export const APP_TAGS: readonly string\[\] = \[[^\]]*\];/.test(textoTags) || !/export const RUTAS: Record<string, string> = \{[^}]*\};/.test(textoTags)) {
    avisos.push('el kit-tags.ts del plugin no tenía APP_TAGS/RUTAS con la forma esperada: revisa a mano');
  }
  if (!SIMULAR) writeFileSync(rutaTags, nuevo);

  // view/demo/manifest.json del plugin: una entrada por componente.
  const rutaManifest = join(PLUGIN, 'view', 'demo', 'manifest.json');
  const entradas: { tag: string; file: string }[] = [];
  for (const [dominio, fichas] of fichaPorDominio) {
    for (const [t, ficha] of fichas) {
      if (!rutaPorTag.has(t)) continue;
      entradas.push({ tag: t, file: `../../src/js/components/${PREFIJO}/${dominio}/${ficha}` });
    }
  }
  // Los SUBCOMPONENTES (que comparten el módulo de su padre) también entran en la galería: tienen ficha y demo propias.
  for (const [dominio, fichas] of fichaSubPorDominio) {
    for (const [t, ficha] of fichas) {
      if (!rutaPorTag.has(t)) continue;
      entradas.push({ tag: t, file: `../../src/js/components/${PREFIJO}/${dominio}/${ficha}` });
    }
  }
  if (!SIMULAR) {
    mkdirSync(dirname(rutaManifest), { recursive: true });
    writeFileSync(rutaManifest, `${JSON.stringify(entradas, null, 2)}\n`);
  }
  (informe.componentes as unknown[]).push(...entradas.map((e) => ({ tag: e.tag, file: e.file })));
}

// ── (f) Registro del plugin en la base + marca «Plugin» en src/manifest.ts ───
if (SHA_PLUGIN) {
  const repo = String(args['repo-plugin'] ?? `Jeff-Aporta/${basename(PLUGIN)}`);
  // El registro de plugins de la base (el mismo donde está iswc-diagrams).
  const rutaReg = join(BASE, 'agents', 'scripts', 'plugins.json');
  if (existsSync(rutaReg)) {
    const textoReg = readFileSync(rutaReg, 'utf8');
    // La lista de tags es OBLIGATORIA: es lo que el enrutador del kit usa para saber a qué plugin pedir un
    // tag que no lleva el prefijo de la app (loadPlugin falla si el plugin no registra lo que el registro declara).
    const entrada = `{ "app": "${APP}", "repo": "${repo}", "rama": "main", "prefijo": "${PREFIJO}-", "sha": "${SHA_PLUGIN}", "tags": ${JSON.stringify([...todosTags, ...subTags])} }`;
    if (!textoReg.includes(`"app": "${APP}"`)) {
      const nuevo = insertarLinea(textoReg, /("plugins"\s*:\s*\[)/, `${entrada},`);
      if (nuevo) {
        if (!SIMULAR) writeFileSync(rutaReg, nuevo);
      } else avisos.push('agents/scripts/plugins.json de la base: no se encontró el bloque "plugins" (registra el plugin a mano)');
    }
  }
  // La marca «Plugin» en el manifest de la base (con el enlace al repo del plugin).
  const rutaMan = join(BASE, 'src', 'manifest.ts');
  if (existsSync(rutaMan)) {
    const textoMan = readFileSync(rutaMan, 'utf8');
    let nuevoMan = textoMan;
    for (const t of [...todosTags, ...subTags]) {
      // La entrada del componente se MARCA como «Plugin» (con el enlace al repo del plugin). Conserva sus rutas
      // locales (el schema las exige): el guardian del kit no las valida cuando la entrada trae `plugin`.
      const re = new RegExp(`(\\{ tag: '${t}',[^\\n]*?)(\\s*\\},)`);
      if (!re.test(nuevoMan)) continue;
      // Idempotente: si la entrada ya lleva la marca «Plugin», no se vuelve a poner (el script se puede re-correr).
      const actual = re.exec(nuevoMan)?.[1] ?? '';
      if (actual.includes('plugin:')) continue;
      // Un componente de plugin NO lleva script/style/page: sus ficheros estan en su repo (el schema lo prohibe).
      const limpio = actual.replace(/,?\s*(script|style|page): '[^']*'/g, '');
      nuevoMan = nuevoMan.replace(re, `${limpio}, plugin: { repo: '${repo}', url: 'https://github.com/${repo}' }$2`);
    }
    if (nuevoMan !== textoMan) {
      if (!SIMULAR) writeFileSync(rutaMan, nuevoMan);
    } else avisos.push('src/manifest.ts de la base: no se encontró ninguna entrada de los tags movidos (¿ya estaban movidas?)');
  }
  // El schema del manifest acepta la marca.
  const rutaSchema = join(BASE, 'src', 'manifest.schemas.ts');
  if (existsSync(rutaSchema)) {
    const textoSchema = readFileSync(rutaSchema, 'utf8');
    if (!/^\s*plugin:\s*z\.object/m.test(textoSchema)) {
      const nuevoSchema = textoSchema.replace(
        /(\n\s*module: z\.boolean\(\)\.optional\(\),)/,
        `\n  /** Marca «Plugin»: el componente vive en otro repo (con su enlace). */\n  plugin: z.object({ repo: z.string(), url: z.string().optional() }).optional(),$1`,
      );
      if (!SIMULAR) writeFileSync(rutaSchema, nuevoSchema);
    }
  }
}

informe.ok = errores.length === 0;
if (!args.json) {
  console.log(`migrar-a-plugin${SIMULAR ? ' (SIMULACIÓN: no se escribió nada)' : ''}: ${DOMINIOS.join(', ')} → ${PLUGIN}`);
  console.log(`  app ${APP} · prefijo ${PREFIJO}- · componentes ${todosTags.length}`);
  for (const a of avisos) console.log(`  AVISO: ${a}`);
  for (const e of errores) console.log(`  ERROR: ${e}`);
}
console.log(JSON.stringify(informe, null, 2));
Deno.exit(informe.ok ? 0 : 1);
