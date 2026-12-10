// @contexto INDICE.md · tests/componentes/README.md
// Guardián: default color=brand + helpers CDN (intent.ts)
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('componentes/intent-default', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(here));
  const modUrl = `file:///${join(root, 'src/core/attrs.ts').replace(/\\/g, '/')}`;
  const {
    DEFAULT_INTENT,
    INTENT,
    ensureDefaultColor,
    normalizeIntent,
  } = await import(modUrl);
  
  const failures: string[] = [];
  let checks = 0;
  function eq(a: unknown, e: unknown, msg: string): void {
    checks++;
    if (JSON.stringify(a) !== JSON.stringify(e)) failures.push(`${msg}: got ${JSON.stringify(a)} expected ${JSON.stringify(e)}`);
  }
  
  eq(DEFAULT_INTENT, 'brand', 'default intent');
  eq(INTENT.includes('info'), true, 'intent has info');
  eq(INTENT.includes('error'), true, 'intent has error');
  eq(normalizeIntent('danger'), 'danger', 'normalize ok');
  eq(normalizeIntent('nope'), 'brand', 'normalize fallback');
  
  class FakeEl {
    attrs = new Map<string, string>();
    hasAttribute(n: string): boolean { return this.attrs.has(n); }
    getAttribute(n: string): string | null { return this.attrs.has(n) ? this.attrs.get(n) ?? null : null; }
    setAttribute(n: string, v: unknown): void { this.attrs.set(n, String(v)); }
  }
  
  const a = new FakeEl();
  eq(ensureDefaultColor(a), 'brand', 'ensure sets brand');
  eq(a.getAttribute('color'), 'brand', 'attr brand');
  
  const b = new FakeEl();
  b.setAttribute('color', 'success');
  eq(ensureDefaultColor(b), 'success', 'ensure preserves consumer');
  
  if (failures.length) {
    console.error('FAIL', failures);
    const salida = 1;
    if (salida) throw new Error(`salida ${salida}`);
    return;
  }
  console.log(`OK intent-default ${checks} checks`);
});

export default lista();
