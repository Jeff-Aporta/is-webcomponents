#!/usr/bin/env node
// @contexto INDICE.md · agents/scripts/README.md
/**
 * sync-pins.mjs — captura el SHA del kit y actualiza pines de consumidores.
 *
 * Uso:
 *   node agents/scripts/sync-pins.mjs
 *   node agents/scripts/sync-pins.mjs <sha>
 *   node agents/scripts/sync-pins.mjs --remote
 *   node agents/scripts/sync-pins.mjs --install-hook   (post-commit: PIN y pines · pre-commit: bundles online si cambian las fuentes + estampa @vendor)
 *   node agents/scripts/sync-pins.mjs --dry-run
 *   deno task sync:pins
 *
 * Lista de destinos: agents/scripts/pin-targets
 * Al final regenera el catálogo del ecosistema (agents/scripts/catalogo-ecosistema.ts) con el PIN nuevo.
 * También escribe PIN (la raiz del repo: lo leen las apps y las herramientas; en `dist/cdn/` no
 * se copia porque la raiz de dist/cdn es una lista cerrada de artefactos, lo vigila el guardián
 * `cdn-folders`).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '../..');
const TARGETS = join(ROOT, 'agents', 'scripts', 'pin-targets');
// Mismo valor que `REPO_GITHUB` (src/core/cdn-ref.ts): nombre real del repo en GitHub hasta que se renombre a iswc-base.
const REPO_GITHUB = 'Jeff-Aporta/is-webcomponents';
const REPO_NOMBRE = REPO_GITHUB.split('/')[1];

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const wantsHook = args.includes('--install-hook');
const wantsRemote = args.includes('--remote');
const shaArg = args.find((a) => /^[0-9a-fA-F]{7,40}$/.test(a));

function git(...gitArgs) {
  return execFileSync('git', ['-C', ROOT, ...gitArgs], {
    encoding: 'utf8',
  }).trim();
}

function installHook() {
  const hook = join(ROOT, '.git', 'hooks', 'post-commit');
  mkdirSync(dirname(hook), { recursive: true });
  const body = `#!/usr/bin/env bash
# Generado por agents/scripts/sync-pins.mjs --install-hook
ROOT="$(git rev-parse --show-toplevel)"
if command -v node >/dev/null 2>&1; then
  exec node "$ROOT/scripts/sync-pins.mjs"
fi
exec deno run -A "$ROOT/scripts/sync-pins.mjs"
`;
  writeFileSync(hook, body.replace(/\r\n/g, '\n'));
  try { chmodSync(hook, 0o755); } catch { /* Windows */ }
  console.log('hook instalado:', hook);
  // pre-commit: estampa `@vendor <ISO> <repo>@local <ruta>` en lo staged de src/vendor-distributions/** y agents/skills/**
  // (agents/scripts/vendor-stamp.mjs) y lo re-añade al stage: el vendor.ts de los consumidores compara fechas reales.
  const pre = join(ROOT, '.git', 'hooks', 'pre-commit');
  const bodyPre = `#!/usr/bin/env bash
# Generado por agents/scripts/sync-pins.mjs --install-hook
ROOT="$(git rev-parse --show-toplevel)"
# Si cambió una fuente de los scripts online, regenerar sus bundles en dist/cdn y añadirlos al commit.
if git diff --cached --name-only | grep -qE '^(src/vendor-distributions/|agents/skills/[^/]+/tools/)'; then
  (cd "$ROOT" && deno run -A agents/scripts/build-online.mjs && git add dist/cdn/vendor-distributions dist/cdn/skills) || exit 1
fi
if command -v deno >/dev/null 2>&1; then
  exec deno run -A "$ROOT/scripts/vendor-stamp.mjs"
fi
exec node "$ROOT/scripts/vendor-stamp.mjs"
`;
  writeFileSync(pre, bodyPre.replace(/\r\n/g, '\n'));
  try { chmodSync(pre, 0o755); } catch { /* Windows */ }
  console.log('hook instalado:', pre);
  process.exit(0);
}

if (wantsHook) installHook();

function resolveSha() {
  if (shaArg) {
    const full = git('rev-parse', shaArg);
    return full.toLowerCase();
  }
  if (wantsRemote) {
    const out = execFileSync(
      'git',
      ['-C', ROOT, 'ls-remote', 'origin', 'refs/heads/main'],
      { encoding: 'utf8' },
    );
    const sha = out.trim().split(/\s+/)[0];
    if (!/^[0-9a-f]{40}$/i.test(sha)) throw new Error(`ls-remote falló: ${out}`);
    return sha.toLowerCase();
  }
  return git('rev-parse', 'HEAD').toLowerCase();
}

const SHA = resolveSha();
if (!/^[0-9a-f]{40}$/.test(SHA)) {
  console.error('SHA inválido:', SHA);
  process.exit(1);
}
console.log('pin SHA =', SHA);

function writePin(path) {
  if (dry) {
    console.log('dry:', path);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${SHA}\n`);
  console.log('ok ', path);
}

writePin(join(ROOT, 'PIN'));

function patchFile(kind, file) {
  if (!existsSync(file)) {
    console.log('skip (no existe) ', file);
    return;
  }
  if (dry) {
    console.log(`dry: [${kind}]`, file);
    return;
  }
  let text = readFileSync(file, 'utf8');
  const before = text;
  if (kind === 'kit_pin') {
    text = text.replace(
      /(KIT_PIN\s*=\s*['"])[0-9a-fA-F]{7,40}(['"])/,
      `$1${SHA}$2`,
    );
  } else if (kind === 'cdn_url') {
    text = text.replace(
      /(?:iswc-base|is-webcomponents|iswc-root)@[0-9a-fA-F]{7,40}/gi,
      `${REPO_NOMBRE}@${SHA}`,
    );
  } else {
    console.error('modo desconocido:', kind);
    process.exit(2);
  }
  if (text === before) console.log('noop', file);
  else {
    writeFileSync(file, text);
    console.log('ok ', file);
  }
}

if (!existsSync(TARGETS)) {
  console.error('falta', TARGETS);
  process.exit(1);
}

for (const raw of readFileSync(TARGETS, 'utf8').split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const parts = line.split(/\t+/);
  let kind;
  let rel;
  if (parts.length >= 2) {
    [kind, rel] = parts;
  } else {
    const m = line.match(/^(\S+)\s+(.+)$/);
    if (!m) continue;
    kind = m[1];
    rel = m[2];
  }
  patchFile(kind.trim(), resolve(ROOT, rel.trim()));
}

console.log('listo — consumidores alineados a', SHA);

// El catálogo del ecosistema (skill iswc-base) lleva el SHA del núcleo (el PIN): se regenera aquí para que no envejezca.
// Los pines de los plugins los sube el vigilante (`deno task pin-update`, o el VPS en cada push de un plugin).
if (!dry) {
  try {
    execFileSync('deno', ['run', '-A', '--no-check', join(ROOT, 'agents', 'scripts', 'catalogo-ecosistema.ts')], { cwd: ROOT, stdio: 'inherit' });
  } catch {
    console.error('aviso: el catálogo del ecosistema no se pudo regenerar (deno task catalogo:ecosistema)');
  }
}
