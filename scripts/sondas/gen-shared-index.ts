// @contexto INDICE.md · scripts/README.md
/**
 * Genera src/previews/shared-modules.json con TODOS los módulos de
 * src/core/ (los commons del kit, sin ocultar ninguno). Lo consume el preview
 * «Ecosistema JS».
 *
 * Uso: deno run -A --no-check scripts/gen-shared-index.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = path.join(root, 'src/core');
const outDir = path.join(root, 'src/previews');
const outFile = path.join(outDir, 'shared-modules.json');

/** Primera frase útil del bloque de comentario inicial. */
function summarize(src: string, file: string): string {
  const m = src.match(/^\/\*\*?([\s\S]*?)\*\//);
  if (!m) return `Módulo compartido \`${file}\`.`;
  const lines = m[1]
    .split('\n')
    .map((l: string) => l.replace(/^\s*\*\s?/, '').trim())
    .filter((l: string) => l && !l.startsWith('@') && !/^[=─-]{3,}/.test(l));
  const title = lines[0]?.replace(/\.[jt]s\s*[—–-].*/, '').trim() || file;
  const body = lines.slice(1).find((l: string) => l.length > 20) || lines[1] || '';
  return body ? `${title} — ${body}` : title;
}

const files = fs.readdirSync(dir)
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.selfcheck.ts') && !f.endsWith('.d.ts'))
  .sort((a, b) => a.localeCompare(b));

const modules = files.map((file) => {
  const src = fs.readFileSync(path.join(dir, file), 'utf8');
  const exports = [...src.matchAll(/^export\s+(?:async\s+)?(?:function|class|const|let|\{)\s*([A-Za-z0-9_,\s{}*]+)/gm)]
    .map((m) => m[1].replace(/[{}]/g, '').split(',').map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean))
    .flat()
    .filter((n) => n && n !== 'default')
    .slice(0, 12);

  return {
    file,
    id: file.replace(/\.ts$/, ''),
    path: `src/core/${file}`,
    summary: summarize(src, file),
    bytes: Buffer.byteLength(src, 'utf8'),
    exports: [...new Set(exports)],
  };
});

const payload = `${JSON.stringify({ generatedAt: new Date().toISOString(), count: modules.length, modules }, null, 2)}\n`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, payload);
console.log(`shared-modules.json: ${modules.length} módulos → ${path.relative(root, outFile)}`);

// Espejo en dist/: `ecosystem.ts` lo pide con
// `new URL('../previews/shared-modules.json', import.meta.url)`, que al
// bundlearse resuelve a `dist/previews/`. Sin esta copia la página
// ecosystem recibe un 404 y pinta el fallback "No se pudo cargar
// shared-modules.json" en vez del catálogo. Se escribe aquí (y no en
// bundle-scripts.mjs) porque `deno task build` corre DESPUÉS de `bundle`:
// copiar en bundle dejaría en dist/ la versión del build anterior.
const distDir = path.join(root, 'dist/previews');
const distFile = path.join(distDir, 'shared-modules.json');
try {
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(distFile, JSON.stringify(JSON.parse(payload)));
  console.log(`shared-modules.json: espejo → ${path.relative(root, distFile)}`);
} catch (err) {
  console.error(`⚠ no se pudo escribir el espejo en dist/: ${err instanceof Error ? err.message : err}`);
}
