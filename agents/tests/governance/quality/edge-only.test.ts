// @contexto INDICE.md · agents/tests/README.md
/**
 * edge-only.test.ts — ningún script ni test versionado lanza el Chrome del usuario (plan carga modular, F7 tarea 3).
 *
 * Regla del repo: los navegadores de pruebas y mediciones son siempre Edge headless (`channel: 'msedge'`), nunca
 * `chrome.exe` (ni el del sistema ni el Chromium que descarga Playwright, que tampoco está instalado aquí). En todo
 * archivo de código versionado (fuera de `dist/`, que es generado), sin contar las líneas de comentario:
 *
 *   1. ninguna ruta a Chrome (`chrome.exe`, `google-chrome`, `Google Chrome.app`, `Google/Chrome`);
 *   2. ningún canal `chrome` (ni `channel: 'chrome'` ni las listas `[undefined, 'chrome', 'msedge']` de antes);
 *   3. cada `chromium.launch(…)` lleva `msedge` en sus argumentos (salvo `lanzarChromium` de agents/tests/_shared/navegador.ts,
 *      que recorre `CANALES_CHROMIUM = ['msedge']`);
 *   4. cada `localBrowser.launch(…)` de Stagehand lleva `executablePath` (sin ruta, Stagehand busca el Chrome del
 *      usuario): `rutaEdge()` de tests/_shared/navegador.ts.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const CODIGO = /\.(?:m?js|cjs|ts|py|sh|ps1)$/;
const PROPIO = 'agents/tests/governance/quality/edge-only.test.ts';
const LANZADOR = 'agents/tests/_shared/navegador.ts';

const ROUTE_CHROME = /chrome\.exe|google-chrome|Google Chrome\.app|Google[\\/]Chrome/i;
const CANAL_CHROME = /channel\s*[:=]\s*['"]chrome['"]|\[\s*undefined\s*,\s*['"]chrome['"]|['"]chrome['"]\s*,\s*['"]msedge['"]/;

function versionados(): string[] {
  const r = new Deno.Command('git', { args: ['ls-files'], cwd: RAIZ, stdout: 'piped' }).outputSync();
  return new TextDecoder().decode(r.stdout).split('\n').map((l) => l.trim())
    .filter((l) => l && CODIGO.test(l) && !l.startsWith('dist/') && !l.includes('node_modules/') && l !== PROPIO);
}

/** El texto sin las líneas de comentario (`//`, `/*`, ` *`, `#`). */
const sinComentarios = (text: string) => text.split('\n').map((l) => (/^\s*(?:\/\/|\/\*|\*|#)/.test(l) ? '' : l)).join('\n');

/** Argumentos de cada llamada `<prefijo>(…)` (paréntesis balanceados). */
function argumentos(text: string, prefijo: RegExp): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(prefijo)) {
    let i = m.index! + m[0].length;
    let nivel = 1;
    const desde = i;
    while (i < text.length && nivel > 0) {
      if (text[i] === '(') nivel++;
      else if (text[i] === ')') nivel--;
      i++;
    }
    out.push(text.slice(desde, i - 1));
  }
  return out;
}

test('gobernanza/solo-edge: ningún script ni test versionado lanza Chrome; Playwright con msedge y Stagehand con executablePath', () => {
  const fallos: string[] = [];
  let lanzamientos = 0;
  for (const route of versionados()) {
    let text: string;
    try { text = sinComentarios(readFileSync(join(RAIZ, route), 'utf8')); } catch { continue; }
    if (ROUTE_CHROME.test(text)) fallos.push(`${route}: ruta a Chrome`);
    if (CANAL_CHROME.test(text)) fallos.push(`${route}: canal chrome`);
    for (const a of argumentos(text, /\bchromium\.launch\(/g)) {
      lanzamientos++;
      if (!/msedge/.test(a) && route !== LANZADOR) fallos.push(`${route}: chromium.launch(${a.replace(/\s+/g, ' ').slice(0, 80)}) sin channel 'msedge'`);
    }
    for (const a of argumentos(text, /\blocalBrowser\.launch\(/g)) {
      lanzamientos++;
      if (!/executablePath/.test(a)) fallos.push(`${route}: localBrowser.launch sin executablePath (Stagehand buscaría Chrome)`);
    }
  }
  console.log(`  ${lanzamientos} lanzamientos de navegador revisados · ${fallos.length} fuera de la regla`);
  // El umbral se recalibra con lo que queda: los 86 tests de los dominios que se fueron a la LIB
  // `iswc-ui` (protocolo 17) se llevaron consigo sus lanzamientos de navegador (144 -> 57) y la
  // reorganizacion de carpetas de la LIB los bajo a 45. El umbral sigue sirviendo como aviso:
  // si el numero se hunde, cambio la forma de lanzar.
  assert.ok(lanzamientos > 40, `solo ${lanzamientos} lanzamientos encontrados: ¿cambió la forma de lanzar?`);
  assert.deepEqual(fallos, [], 'lanzamientos que no son Edge');
});

export default list();
