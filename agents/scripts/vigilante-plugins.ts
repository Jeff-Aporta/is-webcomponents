// @contexto INDICE.md · agents/scripts/README.md
/**
 * vigilante-plugins.ts — mantiene el REGISTRO y el CATÁLOGO DEL ECOSISTEMA al HEAD de cada plugin de componentes.
 *
 *   deno run -A agents/scripts/vigilante-plugins.ts <repo> [--push]   # un repo (lo llama el VPS en cada push)
 *   deno run -A agents/scripts/vigilante-plugins.ts --todos [--push]  # todos los plugins del registro
 *   deno run -A agents/scripts/vigilante-plugins.ts --auditar         # busca en GitHub apps con plugin.json fuera del registro
 *   deno task pin-update                                              # = --todos (local, sin push)
 *
 * Cómo se engancha: cada repo tiene `.github/workflows/avisar-vps.yml`, que en cada push a main entra al VPS y corre
 * `dsh-gh-pull <repo>`. Ese receptor llama a este vigilante en un clon dedicado del kit (con `--push`). Por cada repo:
 *   1. BUCLE: si el aviso es del propio kit (el repo del kit) o del meta repo (`iswc-full`) no hace nada: el commit
 *      del vigilante dispara otro aviso del kit y sin este corte se repetiría para siempre. Además es idempotente: si el
 *      SHA fijado ya es el HEAD, no escribe ni hace commit.
 *   2. Si el repo no está en el registro pero publica `dist/cdn/plugin.json` (`iswc-plugin/v1`), lo AÑADE: el catálogo
 *      queda completo sin que nadie lo recuerde.
 *   3. Sube el `sha` del plugin al HEAD de su rama, copia del `plugin.json` los tags (altas y BAJAS) y los módulos, y
 *      sube el pin de los consumidores que viven en el kit (p. ej. `deno.json` → iswc-ui-kit@<sha>).
 *   4. Regenera el catálogo (`catalogo-ecosistema.ts`) y el inventario de la skill (`inventario.mjs`) y, con `--push`, hace commit (Jeff-Aporta) y push a main.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { update as actualizarInventario } from './inventario.mjs';
import {
  construir, escribir, leerArchivoRemoto, leerRegistro, NOMBRE_REPO_KIT, problemas, RAIZ, REGISTRO, REPO_KIT, rutaDe, SALIDA_JSON, SALIDA_MD,
  type Plugin, type Registro,
} from './catalogo-ecosistema.ts';

const DUENO = 'Jeff-Aporta';
/** Repos cuyo aviso NO se procesa (cortan el bucle push → aviso → commit → push). */
const IGNORADOS = new Set([NOMBRE_REPO_KIT, 'iswc-full', 'iswc-base']);
const MARCA = '[vigilante-plugins]';

const git = (...a: string[]): string => execFileSync('git', ['-C', RAIZ, ...a], { encoding: 'utf8' }).trim();
const ghJson = (ruta: string): unknown => {
  try { return JSON.parse(execFileSync('gh', ['api', ruta], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { return null; }
};

/**
 * Lo PUBLICADO que sale del registro (`dist/cdn/plugins.json` y `dist/cdn/catalogo.json`): lo mismo que escribe el
 * build, sin correr el build. El núcleo (SHA, raíz y tags del kit) se conserva del catálogo publicado: solo cambian
 * los plugins. Así el guardián `catalogo` (el publicado sale del registro) sigue en verde tras subir un pin.
 */
async function refrescarPublicado(reg: Registro): Promise<string[]> {
  const dist = join(RAIZ, 'dist', 'cdn');
  const tocados: string[] = [];
  const plugins = reg.plugins
    .filter((p) => /^[0-9a-f]{40}$/.test(p.sha ?? '') && Array.isArray(p.tags) && p.tags.length > 0)
    .map((p) => ({ app: p.app, repo: p.repo, sha: p.sha, prefijo: p.prefijo, tags: p.tags }));
  writeFileSync(join(dist, 'plugins.json'), JSON.stringify({ plugins }));
  tocados.push('dist/cdn/plugins.json');
  const fCat = join(dist, 'catalogo.json');
  if (existsSync(fCat)) {
    const previo = JSON.parse(readFileSync(fCat, 'utf8')) as { kit: { repo: string; sha: string; cdn: string }; tags: Record<string, { plugin?: string; url?: string }> };
    const tagsKit: Record<string, string> = {};
    for (const [t, x] of Object.entries(previo.tags)) {
      if (x?.url?.startsWith(previo.kit.cdn)) tagsKit[t] = x.url.slice(previo.kit.cdn.length);
    }
    const { construirCatalogo } = await import('@jeff-aporta/iswc-base/cdn/build/catalogo.ts');
    const nuevo = construirCatalogo(reg as never, {
      repoKit: previo.kit.repo, shaKit: previo.kit.sha, cdnKit: previo.kit.cdn, cdnBase: 'https://cdn.jsdelivr.net/gh/',
      tagsKit, generado: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    });
    writeFileSync(fCat, JSON.stringify(nuevo));
    tocados.push('dist/cdn/catalogo.json');
  }
  return tocados;
}

type Manifiesto = { schema?: string; app?: string; prefijo?: string; titulo?: string; version?: string; loader?: string; tags?: Record<string, string | { ruta?: string }> | string[] };

async function manifiestoDe(repo: string, sha: string, ruta: string): Promise<Manifiesto | null> {
  const txt = await leerArchivoRemoto(repo, sha, `${ruta}plugin.json`);
  if (!txt) return null;
  try { const m = JSON.parse(txt) as Manifiesto; return m.schema === 'iswc-plugin/v1' ? m : null; } catch { return null; }
}

function headDe(repo: string, rama: string): string | null {
  // La referencia, no el commit: el JSON de un commit con miles de archivos (un merge grande) pasa del buffer de `gh` y daba «no se pudo leer el HEAD».
  const j = ghJson(`repos/${repo}/git/ref/heads/${rama}`) as { object?: { sha?: string } } | null;
  return j?.object?.sha && /^[0-9a-f]{40}$/.test(j.object.sha) ? j.object.sha : null;
}

function modulosDe(m: Manifiesto): Record<string, string> | null {
  if (!m.tags || Array.isArray(m.tags)) return null;
  return Object.fromEntries(Object.entries(m.tags).map(([t, v]) => [t, (typeof v === 'string' ? v : String(v?.ruta ?? '')).split('?')[0]]));
}

/** Sube el pin de los consumidores que viven en el kit (mismo archivo, `<repo>@<sha40>`). */
function subirConsumidoresDelKit(reg: Registro, p: Plugin): string[] {
  const tocados: string[] = [];
  const nombre = p.repo.split('/')[1];
  for (const c of (reg.consumidores ?? []) as { repo: string; archivo: string; pinea: string }[]) {
    if (c.repo !== REPO_KIT || c.pinea !== p.app) continue;
    const f = join(RAIZ, c.archivo);
    if (!existsSync(f)) continue;
    const antes = readFileSync(f, 'utf8');
    const despues = antes.replace(new RegExp(`(${nombre}@)[0-9a-f]{40}`, 'g'), `$1${p.sha}`);
    if (despues !== antes) { writeFileSync(f, despues); tocados.push(c.archivo); }
  }
  return tocados;
}

/** Procesa un repo. Devuelve una línea de resumen si cambió algo, o null. */
async function vigilar(reg: Registro, entrada: string): Promise<string | null> {
  const nombre = entrada.includes('/') ? entrada.split('/')[1] : entrada;
  const repo = `${entrada.includes('/') ? entrada.split('/')[0] : DUENO}/${nombre}`;
  if (IGNORADOS.has(nombre)) { console.log(`  · ${repo}: es el kit o el meta repo, se ignora (corta el bucle)`); return null; }

  const plugins = reg.plugins.filter((p) => p.repo.toLowerCase() === repo.toLowerCase());
  if (!plugins.length) {
    const info = ghJson(`repos/${repo}`) as { default_branch?: string; private?: boolean } | null;
    const rama = info?.default_branch ?? 'main';
    const head = info ? headDe(repo, rama) : null;
    const m = head ? await manifiestoDe(repo, head, 'dist/cdn/') : null;
    const modulos = m ? modulosDe(m) : null;
    if (!m || !head || !m.prefijo || !modulos || !Object.keys(modulos).length) { console.log(`  · ${repo}: no publica dist/cdn/plugin.json con tags, nada que registrar`); return null; }
    const nuevo: Plugin & Record<string, unknown> = {
      app: m.app ?? nombre, repo, rama, prefijo: m.prefijo, ...(info?.private ? { privado: true } : {}), sha: head,
      tags: Object.keys(modulos).sort(), manifiesto: 'dist/cdn/plugin.json', ruta: 'dist/cdn/',
      loader: m.loader ?? `${m.prefijo.replace(/-$/, '')}Loader.min.mjs`, modulos, titulo: m.titulo, version: m.version,
    };
    if (reg.plugins.some((p) => p.app === nuevo.app)) nuevo.app = nombre;
    reg.plugins.push(nuevo);
    console.log(`  + ${repo}: plugin NUEVO en el registro (${nuevo.prefijo}, ${nuevo.tags!.length} tags, @${head.slice(0, 7)})`);
    return `${nuevo.app} (nuevo) @${head.slice(0, 7)}`;
  }

  const cambios: string[] = [];
  for (const p of plugins) {
    const head = headDe(p.repo, p.rama ?? 'main');
    if (!head) { console.warn(`  ! ${p.repo}: no se pudo leer el HEAD de ${p.rama ?? 'main'}`); continue; }
    if (head === p.sha) { console.log(`  = ${p.app}: ya fijado al HEAD @${head.slice(0, 7)}`); continue; }
    const viejo = p.sha;
    p.sha = head;
    const m = await manifiestoDe(p.repo, head, rutaDe(p));
    const modulos = m ? modulosDe(m) : null;
    if (modulos && Object.keys(modulos).length) {
      const antes = new Set(p.tags ?? []);
      p.tags = Object.keys(modulos).sort();
      p.modulos = modulos;
      if (m!.titulo) p.titulo = m!.titulo;
      if (m!.version) (p as Record<string, unknown>).version = m!.version;
      const altas = p.tags.filter((t) => !antes.has(t));
      const bajas = [...antes].filter((t) => !p.tags!.includes(t));
      if (altas.length || bajas.length) console.log(`    tags: +${altas.join(',') || '0'} −${bajas.join(',') || '0'}`);
    }
    const tocados = subirConsumidoresDelKit(reg, p);
    console.log(`  ↑ ${p.app}: ${viejo.slice(0, 7)} → ${head.slice(0, 7)}${tocados.length ? ` (y ${tocados.join(', ')})` : ''}`);
    cambios.push(`${p.app} ${head.slice(0, 7)}`);
  }
  return cambios.length ? cambios.join(', ') : null;
}

/** Repos del dueño que publican `dist/cdn/plugin.json` y no están en el registro. */
function auditar(reg: Registro): string[] {
  const lista = JSON.parse(execFileSync('gh', ['repo', 'list', DUENO, '--limit', '500', '--no-archived', '--json', 'name'], { encoding: 'utf8' })) as { name: string }[];
  const registrados = new Set(reg.plugins.map((p) => p.repo.split('/')[1].toLowerCase()));
  const faltan: string[] = [];
  for (const { name } of lista) {
    if (registrados.has(name.toLowerCase()) || IGNORADOS.has(name)) continue;
    const f = ghJson(`repos/${DUENO}/${name}/contents/dist/cdn/plugin.json`) as { name?: string } | null;
    if (f?.name) faltan.push(name);
  }
  return faltan;
}

if (import.meta.main) {
  const args = Deno.args;
  const push = args.includes('--push');
  const reg = leerRegistro();
  if (args.includes('--auditar')) {
    const faltan = auditar(reg);
    console.log(faltan.length ? `apps con plugin.json fuera del registro: ${faltan.join(', ')}` : 'todas las apps con plugin.json están en el registro');
    Deno.exit(faltan.length ? 1 : 0);
  }
  const repos = args.includes('--todos') ? [...new Set(reg.plugins.map((p) => p.repo))] : args.filter((a) => !a.startsWith('--'));
  if (!repos.length) { console.error('uso: vigilante-plugins.ts <repo>|--todos [--push]'); Deno.exit(2); }
  if (push) {
    if (git('status', '--porcelain')) { console.error('el clon del vigilante tiene cambios sin commit: no se toca'); Deno.exit(1); }
    git('pull', '--ff-only', '--quiet', 'origin', 'main');
  }
  console.log('vigilante de plugins:');
  const resumen: string[] = [];
  for (const r of repos) { const x = await vigilar(reg, r); if (x) resumen.push(x); }
  if (!resumen.length) {
    // Sin pines nuevos: igual se repara un catálogo que se quedó atrás (p. ej. alguien tocó el registro a mano).
    const c = JSON.parse(readFileSync(SALIDA_JSON, 'utf8'));
    if (!problemas(c, reg).length) { console.log('nada que actualizar'); Deno.exit(0); }
  }
  writeFileSync(REGISTRO, JSON.stringify(reg, null, 2) + '\n');
  const publicados = await refrescarPublicado(reg);
  escribir(await construir());
  actualizarInventario();
  if (!push) { console.log(`registro y catálogo al día (${resumen.join(', ') || 'catálogo reparado'}); sin --push no hay commit`); Deno.exit(0); }
  const archivos = ['agents/scripts/plugins.json', 'deno.json', ...publicados, 'agents/skills/iswc-base/SKILL.md', 'agents/skills/iswc-base/inventario.md', 'AGENTS.md', SALIDA_JSON.slice(RAIZ.length + 1), SALIDA_MD.slice(RAIZ.length + 1)].map((f) => f.replace(/\\/g, '/'));
  git('add', '--', ...archivos);
  if (!git('diff', '--cached', '--name-only')) { console.log('sin cambios que subir'); Deno.exit(0); }
  const msg = `chore(pines): ${resumen.join(', ') || 'catálogo reparado'} al HEAD y catálogo del ecosistema regenerado ${MARCA}`;
  execFileSync('git', ['-C', RAIZ, '-c', 'user.name=Jeff-Aporta', '-c', 'user.email=jeff@aporta.dev', 'commit', '-q', '-m', msg]);
  for (let i = 0; ; i++) {
    try { git('push', '-q', 'origin', 'HEAD:main'); break; } catch (e) {
      if (i >= 3) throw e;
      git('pull', '--rebase', '-q', 'origin', 'main');
    }
  }
  console.log('subido:', msg);
}
