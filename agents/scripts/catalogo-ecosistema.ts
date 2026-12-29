// @contexto INDICE.md · agents/scripts/README.md
/**
 * catalogo-ecosistema.ts — el INVENTARIO VIVO de todos los componentes del ecosistema ISWC.
 *
 *   deno task catalogo:ecosistema               # regenera el catálogo (red: GitHub, al SHA fijado de cada repo)
 *   deno task catalogo:ecosistema --verificar   # sin red: código 1 si el catálogo no cuadra con el registro y el PIN
 *   deno task catalogo:ecosistema --sin-cache   # vuelve a leer todas las fichas, aunque el SHA no haya cambiado
 *
 * Qué cubre (no se escribe a mano):
 *   - el NÚCLEO del kit (`iswc-*` de `src/components/**\/*.json`), al SHA del `PIN` del kit;
 *   - cada PLUGIN del registro (`agents/scripts/plugins.json`): ui-kit, data-kit (con los `iswd-*` de diagramas),
 *     docs-kit y las APPS que publican `dist/cdn/plugin.json` (frontend-avatar `av-*`, front-crm `crm-*`,
 *     muestralo-cli `m2-*`, front-cocontable, cola-agentes…), cada uno a SU SHA fijado en el registro.
 *
 * Por componente registra: tag, repo, prefijo, SHA de 40 hex, resumen de una línea (de su ficha `.md`), enlace a la
 * ficha y el bloque de carga como plugin (el patrón declarativo del loader):
 *   <script type="application/json" data-iswc-plugin>{"usuario":"…","repo":"…","sha":"…","tipo":"componentes"}</script>
 *
 * Salida (dentro de la skill `iswc-base`, para que todo agente la lea antes de crear un componente):
 *   agents/skills/iswc-base/references/ecosistema.json   (la fuente que vigila el guardián)
 *   agents/skills/iswc-base/references/ecosistema.md     (la tabla legible; sale del .json, determinista)
 *
 * Caché por SHA: si el SHA de un repo no cambió, sus entradas se copian del catálogo anterior (no toca la red).
 * El guardián: agents/tests/gobernanza/catalogo-ecosistema.test.ts. El vigilante que sube los pines en cada push de
 * un plugin: agents/scripts/vigilante-plugins.ts. `deno task sync:pins` regenera este catálogo al final.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(AQUI, '..', '..');
export const REGISTRO = join(RAIZ, 'agents', 'scripts', 'plugins.json');
export const SALIDA_DIR = join(RAIZ, 'agents', 'skills', 'iswc-base', 'references');
export const SALIDA_JSON = join(SALIDA_DIR, 'ecosistema.json');
export const SALIDA_MD = join(SALIDA_DIR, 'ecosistema.md');
export const REPO_KIT = 'Jeff-Aporta/is-webcomponents';
/** Nombre del repo del kit (sin el dueño): el `app` de su entrada en el catálogo. */
export const NOMBRE_REPO_KIT = REPO_KIT.split('/')[1]!;
/** Nombre del kit en el catálogo (el de la nomenclatura, no el del repo de GitHub). */
const APP_KIT = 'iswc-base';
const SHA40 = /^[0-9a-f]{40}$/;

export type Plugin = { app: string, repo: string, rama?: string, prefijo: string, sha: string, tags?: string[], modulos?: Record<string, string>, ruta?: string, manifiesto?: string, privado?: boolean, titulo?: string };
export type Registro = { kit: { repo: string; rama: string }; plugins: Plugin[]; consumidores?: unknown[] };
export type Componente = { tag: string, repo: string, app: string, prefijo: string, sha: string, resumen: string, ficha: string | null, modulo: string | null, carga: string };
export type RepoCatalogo = { app: string; repo: string; prefijo: string; sha: string; ruta: string; nucleo: boolean; tags: string[] };
export type Catalogo = { schema: 'iswc-catalogo-ecosistema/v1'; nota: string; repos: RepoCatalogo[]; componentes: Componente[] };

export const leerRegistro = (): Registro => JSON.parse(readFileSync(REGISTRO, 'utf8'));
export const leerPin = (): string => readFileSync(join(RAIZ, 'PIN'), 'utf8').trim().toLowerCase();

/** La carpeta publicada de un plugin (`dist/cdn/` salvo monorepo: `front-crm/dist/cdn/`). */
export const rutaDe = (p: Pick<Plugin, 'ruta'>): string => String(p.ruta ?? 'dist/cdn/').replace(/^\/+/, '');

/** El bloque declarativo con el que se carga un plugin (mismo contrato que `iswcLoader.cargarPlugin`). */
export function bloqueCarga(repo: string, sha: string, ruta: string, nucleo: boolean): string {
  if (nucleo) {
    return `<script type="module">import L from 'https://cdn.jsdelivr.net/gh/${repo}@${sha}/dist/cdn/core/loader.min.mjs';</script>`;
  }
  const [usuario, nombre] = repo.split('/');
  const peticion: Record<string, string> = { usuario, repo: nombre, sha, tipo: 'componentes' };
  if (ruta !== 'dist/cdn/') peticion.ruta = ruta;
  return `<script type="application/json" data-iswc-plugin>${JSON.stringify(peticion)}</script>`;
}

/** Resumen de una línea de una ficha `.md`: `description:` del frontmatter o el primer párrafo de prosa. */
export function resumenDeMd(md: string): string {
  let texto = md.replace(/\r\n/g, '\n');
  const fm = /^---\n([\s\S]*?)\n---\n?/.exec(texto);
  if (fm) {
    const d = /^description:\s*(.+)$/m.exec(fm[1]);
    if (d) return limpiar(d[1].replace(/^["']|["']$/g, ''));
    texto = texto.slice(fm[0].length);
  }
  // Sin los bloques de código: el primer párrafo de prosa (no título, cita, tabla, lista, imagen ni HTML).
  texto = texto.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '');
  for (const bloque of texto.split(/\n\s*\n/)) {
    const b = bloque.trim();
    if (!b || /^(#|<!--|>|\||-|\*|!\[|<|\[\[)/.test(b)) continue;
    return limpiar(b);
  }
  return '';
}

function limpiar(s: string): string {
  const una = s.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
  return una.length > 180 ? una.slice(0, 177).replace(/\s+\S*$/, '') + '…' : una;
}

// ── Red (GitHub API: sirve también los repos privados) ──────────────────────────────────────────────
let tokenCache: string | null | undefined;
function token(): string | null {
  if (tokenCache !== undefined) return tokenCache;
  tokenCache = Deno.env.get('GITHUB_TOKEN') ?? Deno.env.get('GH_TOKEN') ?? null;
  if (!tokenCache) {
    try { tokenCache = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim() || null; } catch { tokenCache = null; }
  }
  return tokenCache;
}

async function gh(ruta: string, crudo = false): Promise<Response> {
  const h: Record<string, string> = { Accept: crudo ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'User-Agent': 'iswc-catalogo' };
  const t = token();
  if (t) h.Authorization = `Bearer ${t}`;
  for (let intento = 0; ; intento++) {
    const r = await fetch(`https://api.github.com/${ruta}`, { headers: h });
    if (r.ok || intento >= 2 || (r.status !== 502 && r.status !== 503)) return r;
    await new Promise((ok) => setTimeout(ok, 800 * (intento + 1)));
  }
}

export async function leerArchivoRemoto(repo: string, sha: string, ruta: string): Promise<string | null> {
  const r = await gh(`repos/${repo}/contents/${ruta.split('/').map(encodeURIComponent).join('/')}?ref=${sha}`, true);
  if (!r.ok) { await r.body?.cancel(); return null; }
  return await r.text();
}

async function arbolRemoto(repo: string, sha: string): Promise<string[] | null> {
  const r = await gh(`repos/${repo}/git/trees/${sha}?recursive=1`);
  if (!r.ok) { await r.body?.cancel(); return null; }
  const j = await r.json() as { tree: { path: string; type: string }[] };
  return j.tree.filter((n) => n.type === 'blob').map((n) => n.path);
}

/** Elige la ficha `.md` de un tag en el árbol del repo (por nombre del módulo, del tag o del tag sin prefijo). */
export function fichaDeTag(tag: string, prefijo: string, modulo: string | null, mds: string[]): string | null {
  const base = modulo ? basename(modulo.split('?')[0]).replace(/(\.min)?\.m?js$/, '') : '';
  const nombres = [...new Set([base, tag, tag.slice(prefijo.length), tag.replace(/^iswc-/, ''), tag.replace(/^[a-z0-9]+-/, '')].filter(Boolean))];
  const dirMod = modulo ? dirname(modulo.split('?')[0]) : '';
  let mejor: { ruta: string; puntos: number } | null = null;
  for (const ruta of mds) {
    const nombre = basename(ruta, '.md');
    const i = nombres.indexOf(nombre);
    if (i < 0) continue;
    let puntos = 100 - i * 10;
    if (/(^|\/)src\//.test(ruta)) puntos += 20;
    if (dirMod && dirname(ruta).endsWith(dirMod)) puntos += 30;
    if (/(^|\/)(dist|node_modules|docs|demo|demos|\.tmp[^/]*)\//.test(ruta)) puntos -= 80;
    if (!mejor || puntos > mejor.puntos) mejor = { ruta, puntos };
  }
  return mejor && mejor.puntos > 0 ? mejor.ruta : null;
}

// ── Núcleo (disco del kit) ──────────────────────────────────────────────────────────────────────────
function jsonsDe(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...jsonsDe(p));
    else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}

export function tagsDelNucleo(): { tag: string; md: string | null }[] {
  const out = new Map<string, string | null>();
  for (const f of jsonsDe(join(RAIZ, 'src', 'components'))) {
    let j: { tag?: string } = {};
    try { j = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
    if (!j.tag || !/^iswc-[a-z0-9-]+$/.test(j.tag)) continue;
    const md = f.replace(/\.json$/, '.md');
    out.set(j.tag, existsSync(md) ? relative(RAIZ, md).replace(/\\/g, '/') : null);
  }
  return [...out].map(([tag, md]) => ({ tag, md })).sort((a, b) => a.tag.localeCompare(b.tag));
}

function nucleo(pin: string): { repo: RepoCatalogo; componentes: Componente[] } {
  const tags = tagsDelNucleo();
  const componentes = tags.map(({ tag, md }) => ({
    tag, repo: REPO_KIT, app: APP_KIT, prefijo: 'iswc-', sha: pin,
    resumen: md ? resumenDeMd(readFileSync(join(RAIZ, md), 'utf8')) : '',
    ficha: md ? `https://github.com/${REPO_KIT}/blob/${pin}/${md}` : null,
    modulo: null,
    carga: bloqueCarga(REPO_KIT, pin, 'dist/cdn/', true),
  }));
  return { repo: { app: APP_KIT, repo: REPO_KIT, prefijo: 'iswc-', sha: pin, ruta: 'dist/cdn/', nucleo: true, tags: tags.map((t) => t.tag) }, componentes };
}

// ── Plugins (GitHub, al SHA fijado) ────────────────────────────────────────────────────────────────
async function plugin(p: Plugin, previo: Catalogo | null, sinCache: boolean): Promise<{ repo: RepoCatalogo; componentes: Componente[] }> {
  const ruta = rutaDe(p);
  const anterior = previo?.repos.find((r) => r.repo === p.repo && r.ruta === ruta);
  if (!sinCache && anterior && anterior.sha === p.sha) {
    const tagsReg = new Set([...(p.tags ?? []), ...Object.keys(p.modulos ?? {})]);
    if ([...tagsReg].every((t) => anterior.tags.includes(t))) {
      return { repo: anterior, componentes: previo!.componentes.filter((c) => c.repo === p.repo && anterior.tags.includes(c.tag)) };
    }
  }
  const manifiestoTxt = await leerArchivoRemoto(p.repo, p.sha, `${ruta}plugin.json`);
  let modulos: Record<string, string> = { ...(p.modulos ?? {}) };
  if (manifiestoTxt) {
    try {
      const m = JSON.parse(manifiestoTxt) as { tags?: Record<string, string | { ruta?: string }> | string[] };
      if (m.tags && !Array.isArray(m.tags)) {
        for (const [t, v] of Object.entries(m.tags)) modulos[t] = typeof v === 'string' ? v : String(v?.ruta ?? modulos[t] ?? '');
      } else if (Array.isArray(m.tags)) for (const t of m.tags) modulos[t] ??= '';
    } catch {
      console.warn(`  ! ${p.repo}@${p.sha.slice(0, 7)}: plugin.json no es JSON`);
    }
  } else console.warn(`  ! ${p.repo}@${p.sha.slice(0, 7)}: no se pudo leer ${ruta}plugin.json (se usan los tags del registro)`);
  for (const t of p.tags ?? []) modulos[t] ??= '';
  modulos = Object.fromEntries(Object.entries(modulos).filter(([t]) => /^[a-z][a-z0-9]*-[a-z0-9-]+$/.test(t)));
  const tags = Object.keys(modulos).sort();

  const arbol = await arbolRemoto(p.repo, p.sha);
  const mds = (arbol ?? []).filter((f) => f.endsWith('.md') && !/(^|\/)README\.md$/i.test(f));
  const subdir = ruta.replace(/dist\/cdn\/$/, '');
  const componentes: Componente[] = [];
  const pendientes = tags.map(async (tag) => {
    const modulo = modulos[tag] ? `${subdir}src/${modulos[tag].split('?')[0]}` : null;
    const ficha = fichaDeTag(tag, p.prefijo, modulo, mds.filter((m) => m.startsWith(subdir)));
    const viejo = previo?.componentes.find((c) => c.repo === p.repo && c.tag === tag);
    let resumen = '';
    if (ficha) {
      const md = await leerArchivoRemoto(p.repo, p.sha, ficha);
      resumen = md ? resumenDeMd(md) : '';
    }
    if (!resumen && viejo?.resumen) resumen = viejo.resumen;
    componentes.push({
      tag, repo: p.repo, app: p.app, prefijo: p.prefijo, sha: p.sha, resumen,
      ficha: ficha ? `https://github.com/${p.repo}/blob/${p.sha}/${ficha}` : null,
      modulo: modulos[tag] ? `${ruta}${modulos[tag].split('?')[0]}` : null,
      carga: bloqueCarga(p.repo, p.sha, ruta, false),
    });
  });
  // De a 8 a la vez: GitHub no pone límite de ráfaga a ese ritmo.
  for (let i = 0; i < pendientes.length; i += 8) await Promise.all(pendientes.slice(i, i + 8));
  componentes.sort((a, b) => a.tag.localeCompare(b.tag));
  console.log(`  ${p.app.padEnd(18)} ${p.repo}@${p.sha.slice(0, 7)} · ${tags.length} tags · ${componentes.filter((c) => c.ficha).length} fichas`);
  return { repo: { app: p.app, repo: p.repo, prefijo: p.prefijo, sha: p.sha, ruta, nucleo: false, tags }, componentes };
}

// ── Markdown (determinista: sale solo del .json) ────────────────────────────────────────────────────
export function aMarkdown(c: Catalogo): string {
  const l: string[] = [
    '---',
    'title: Catálogo del ecosistema ISWC (todos los componentes)',
    'description: "Inventario generado de todos los componentes del ecosistema (núcleo, plugins del kit y apps que publican plugin.json), con repo, SHA fijado, ficha y bloque de carga como plugin."',
    'tags: [iswc-base, skills, catalogo, plugins]',
    'aliases: [catalogo-ecosistema, ecosistema]',
    '---',
    '',
    '# Catálogo del ecosistema ISWC',
    '',
    '> **Generado, no se edita a mano.** Lo escribe `deno task catalogo:ecosistema` (agents/scripts/catalogo-ecosistema.ts)',
    '> a partir del registro de plugins (`agents/scripts/plugins.json`) y del `plugin.json` de cada repo, al SHA fijado.',
    '> El guardián `agents/tests/gobernanza/catalogo-ecosistema.test.ts` falla si un tag publicado falta aquí o si un SHA es viejo.',
    '',
    '## Regla: reutilizar por plugin, nunca redefinir',
    '',
    '1. **Antes de crear un componente, búscalo aquí** (por tag, por palabra del resumen o por función).',
    '2. Si existe, **se carga por el sistema de plugins con su SHA fijado**: copia el bloque de la columna «Carga» en el HTML',
    '   (o `iswcLoader.cargarPlugin({usuario, repo, sha, tipo})`). Nunca se copia su código ni se crea un equivalente con otro prefijo.',
    '3. Si no cubre el caso nuevo, **se adapta en SU repo**: se vuelve genérico y transversal, se publica (push → el vigilante',
    '   sube el pin y regenera este catálogo) y las demás apps lo consumen por plugin.',
    '4. Crear, cambiar o borrar un componente obliga a regenerar este catálogo (`deno task catalogo:ecosistema` en el kit;',
    '   lo hace solo el vigilante en cada push de un plugin y `deno task sync:pins`).',
    '',
    '## Repos',
    '',
    '| App | Repo | Prefijo | SHA fijado | Tags |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const r of c.repos) {
    l.push(`| ${r.nucleo ? '**núcleo** ' : ''}\`${r.app}\` | [${r.repo}](https://github.com/${r.repo}) | \`${r.prefijo}\` | \`${r.sha}\` | ${r.tags.length} |`);
  }
  l.push('', `Total: **${c.componentes.length}** componentes en **${c.repos.length}** repos.`, '');
  for (const r of c.repos) {
    const comps = c.componentes.filter((x) => x.repo === r.repo && r.tags.includes(x.tag));
    l.push(`## ${r.app} (\`${r.prefijo}*\`, ${comps.length})`, '');
    l.push(`Repo [${r.repo}](https://github.com/${r.repo}) @ \`${r.sha}\`. Carga ${r.nucleo ? '(núcleo: viene con el loader)' : 'como plugin'}:`, '');
    l.push('```html', comps[0]?.carga ?? bloqueCarga(r.repo, r.sha, r.ruta, r.nucleo), '```', '');
    l.push('| Tag | Repo | Prefijo | SHA | Resumen | Ficha | Carga |', '| --- | --- | --- | --- | --- | --- | --- |');
    for (const x of comps) {
      const ficha = x.ficha ? `[${basename(x.ficha)}](${x.ficha})` : '—';
      l.push(`| \`${x.tag}\` | ${x.repo} | \`${x.prefijo}\` | \`${x.sha}\` | ${x.resumen || '—'} | ${ficha} | \`${x.carga}\` |`);
    }
    l.push('');
  }
  return l.join('\n');
}

/** Construye el catálogo completo (red). */
export async function construir(opts: { sinCache?: boolean } = {}): Promise<Catalogo> {
  const registro = leerRegistro();
  const previo: Catalogo | null = existsSync(SALIDA_JSON) ? JSON.parse(readFileSync(SALIDA_JSON, 'utf8')) : null;
  const pin = leerPin();
  if (!SHA40.test(pin)) throw new Error(`PIN del kit inválido: ${pin}`);
  const partes = [nucleo(pin)];
  console.log(`  ${APP_KIT.padEnd(18)} ${REPO_KIT}@${pin.slice(0, 7)} · ${partes[0].componentes.length} tags (núcleo)`);
  for (const p of registro.plugins) partes.push(await plugin(p, previo, !!opts.sinCache));
  return {
    schema: 'iswc-catalogo-ecosistema/v1',
    nota: 'Generado por agents/scripts/catalogo-ecosistema.ts: no se edita a mano.',
    repos: partes.map((x) => x.repo),
    componentes: partes.flatMap((x) => x.componentes),
  };
}

export function escribir(c: Catalogo): boolean {
  mkdirSync(SALIDA_DIR, { recursive: true });
  const json = JSON.stringify(c, null, 2) + '\n';
  const md = aMarkdown(c) + '\n';
  const antes = (existsSync(SALIDA_JSON) ? readFileSync(SALIDA_JSON, 'utf8') : '') + (existsSync(SALIDA_MD) ? readFileSync(SALIDA_MD, 'utf8') : '');
  writeFileSync(SALIDA_JSON, json);
  writeFileSync(SALIDA_MD, md);
  escribirRegla(join(RAIZ, 'agents', 'skills', 'iswc-base', 'SKILL.md'), 'references/ecosistema.md', '## Regla de reuso');
  escribirRegla(join(RAIZ, 'AGENTS.md'), 'agents/skills/iswc-base/references/ecosistema.md', '## 3. Las reglas que no se rompen');
  // El estándar de apps: toda app ISWC lo sigue, así que la regla también vive ahí.
  escribirRegla(join(RAIZ, 'agents', 'skills', 'iswc-foundation', 'SKILL.md'), '../iswc-base/references/ecosistema.md', '## ', true);
  return antes !== json + md;
}

// ── La regla de reuso (la misma en la skill, en AGENTS.md del kit y en el de cada app) ───────────────
export const REGLA_INICIO = '<!-- catalogo-ecosistema:inicio -->';
export const REGLA_FIN = '<!-- catalogo-ecosistema:fin -->';
/** Enlace al catálogo desde fuera del kit (los AGENTS.md de las apps). */
export const ENLACE_PUBLICO = `https://github.com/${REPO_KIT}/blob/main/agents/skills/iswc-base/references/ecosistema.md`;

/** El bloque de la regla, con el enlace al catálogo que corresponde a quien lo lee. */
export function bloqueRegla(enlace: string, enApp = false): string {
  return [
    REGLA_INICIO,
    '## Catálogo del ecosistema: reutilizar por plugin, nunca redefinir',
    '',
    'Antes de crear **cualquier** componente, búscalo en el catálogo de TODO el ecosistema:',
    `[references/ecosistema.md](${enlace}). Trae el núcleo \`iswc-*\`, los plugins del kit (ui-kit, data-kit con los`,
    'diagramas `iswd-*`, docs-kit) y los componentes de cada app que publica `dist/cdn/plugin.json` (`av-*`, `crm-*`,',
    '`m2-*`, `coco-*`, `cola-*`…). De cada tag da el repo, el prefijo, el SHA fijado, un resumen, la ficha `.md` y el bloque de carga.',
    '',
    '1. **Si ya existe, se reutiliza por el sistema de plugins, con su SHA fijado**: el bloque',
    '   `<script type="application/json" data-iswc-plugin>{usuario, repo, sha, tipo}</script>` o `iswcLoader.cargarPlugin(...)`.',
    '   Nunca se copia su código ni se crea un equivalente con otro prefijo (no se crea un `ame-link`, porque ya existe `av-link`).',
    '2. **Si no cubre el caso nuevo, se adapta en SU repo**: se vuelve genérico y transversal, se publica y las demás apps lo',
    '   consumen por plugin.',
    '3. **Crear, cambiar o borrar un componente obliga a actualizar el catálogo.** Lo hace solo el push: `avisar-vps.yml` →',
    '   `dsh-gh-pull` en el VPS → `agents/scripts/vigilante-plugins.ts` del kit sube el pin al HEAD, actualiza el registro',
    '   (`agents/scripts/plugins.json`) y regenera el catálogo. Una app nueva con `plugin.json` entra sola en su primer push.',
    '   A mano, en el kit: `deno task pin-update` y luego `deno task catalogo:ecosistema` (`deno task sync:pins` también lo regenera).',
    '4. El guardián `agents/tests/gobernanza/catalogo-ecosistema.test.ts` del kit falla si un tag publicado falta en el catálogo',
    '   o si este trae un SHA viejo.' + (enApp ? ' Esta app publica su `plugin.json`: sus tags tienen que estar en el catálogo.' : ''),
    REGLA_FIN,
  ].join('\n');
}

/** Escribe el bloque entre los marcadores (o lo inserta antes del ancla). Idempotente. */
export function escribirRegla(ruta: string, enlace: string, ancla: string, enApp = false): boolean {
  if (!existsSync(ruta)) return false;
  const antes = readFileSync(ruta, 'utf8');
  const bloque = bloqueRegla(enlace, enApp);
  const re = new RegExp(`${REGLA_INICIO}[\\s\\S]*?${REGLA_FIN}`);
  let despues: string;
  if (re.test(antes)) despues = antes.replace(re, bloque);
  else {
    const i = antes.indexOf(`\n${ancla}`);
    despues = i >= 0 ? `${antes.slice(0, i + 1)}${bloque}\n\n${antes.slice(i + 1)}` : `${antes.replace(/\s*$/, '\n')}\n${bloque}\n`;
  }
  if (despues === antes) return false;
  writeFileSync(ruta, despues);
  return true;
}

/** Problemas del catálogo frente al registro y el PIN (sin red). Lista vacía = al día. */
export function problemas(c: Catalogo, registro: Registro = leerRegistro(), pin: string = leerPin()): string[] {
  const out: string[] = [];
  const kit = c.repos.find((r) => r.nucleo);
  if (!kit) out.push('falta el núcleo en el catálogo');
  else {
    if (kit.sha !== pin) out.push(`núcleo: el catálogo trae ${kit.sha.slice(0, 7)} y el PIN es ${pin.slice(0, 7)}`);
    for (const { tag } of tagsDelNucleo()) if (!kit.tags.includes(tag)) out.push(`núcleo: falta ${tag}`);
  }
  for (const p of registro.plugins) {
    const r = c.repos.find((x) => x.repo === p.repo && x.ruta === rutaDe(p));
    if (!r) { out.push(`${p.app}: el repo ${p.repo} no está en el catálogo`); continue; }
    if (r.sha !== p.sha) out.push(`${p.app}: SHA viejo en el catálogo (${r.sha.slice(0, 7)}; el registro fija ${p.sha.slice(0, 7)})`);
    for (const t of new Set([...(p.tags ?? []), ...Object.keys(p.modulos ?? {})])) {
      if (!r.tags.includes(t)) out.push(`${p.app}: el tag publicado ${t} no está en el catálogo`);
    }
  }
  const repos = new Set(registro.plugins.map((p) => p.repo).concat(REPO_KIT));
  for (const r of c.repos) if (!repos.has(r.repo)) out.push(`${r.repo}: está en el catálogo pero no en el registro`);
  for (const x of c.componentes) {
    const r = c.repos.find((y) => y.repo === x.repo);
    if (!SHA40.test(x.sha)) out.push(`${x.tag}: SHA no es de 40 hex`);
    if (r && x.sha !== r.sha) out.push(`${x.tag}: SHA ${x.sha.slice(0, 7)} distinto del de su repo (${r.sha.slice(0, 7)})`);
    if (r && x.carga !== bloqueCarga(x.repo, x.sha, r.ruta, r.nucleo)) out.push(`${x.tag}: el bloque de carga no es el del plugin`);
  }
  const visto = new Map<string, string>();
  for (const x of c.componentes) {
    if (visto.has(x.tag)) out.push(`el tag ${x.tag} está en dos repos (${visto.get(x.tag)} y ${x.repo})`);
    visto.set(x.tag, x.repo);
  }
  if (existsSync(SALIDA_MD) && readFileSync(SALIDA_MD, 'utf8').replaceAll('\r\n', '\n') !== aMarkdown(c) + '\n') out.push('ecosistema.md no sale de ecosistema.json (regenera)');
  return out;
}

if (import.meta.main) {
  const args = Deno.args;
  // `--regla=<ruta/AGENTS.md>`: escribe la regla (con el enlace público al catálogo) en el AGENTS.md de una app.
  const reglas = args.filter((a) => a.startsWith('--regla=')).map((a) => a.slice('--regla='.length));
  if (reglas.length) {
    for (const r of reglas) console.log(escribirRegla(r, ENLACE_PUBLICO, '## ', true) ? `regla escrita: ${r}` : `sin cambios: ${r}`);
    Deno.exit(0);
  }
  if (args.includes('--verificar')) {
    if (!existsSync(SALIDA_JSON)) { console.error('falta', SALIDA_JSON); Deno.exit(1); }
    const lista = problemas(JSON.parse(readFileSync(SALIDA_JSON, 'utf8')));
    for (const p of lista) console.error('  ✗', p);
    console.log(lista.length ? `catálogo desactualizado: ${lista.length} problemas (deno task catalogo:ecosistema)` : 'catálogo del ecosistema al día');
    Deno.exit(lista.length ? 1 : 0);
  }
  console.log('catálogo del ecosistema:');
  const c = await construir({ sinCache: args.includes('--sin-cache') });
  const cambio = escribir(c);
  const lista = problemas(c);
  for (const p of lista) console.error('  ✗', p);
  console.log(`${cambio ? 'escrito' : 'sin cambios'}: ${relative(RAIZ, SALIDA_MD)} · ${c.componentes.length} componentes · ${c.repos.length} repos`);
  Deno.exit(lista.length ? 1 : 0);
}
