// @contexto INDICE.md · tests/componentes/README.md
// tests/prefs-contract.test.ts
//
// Contrato de persistencia compartida de Web Components.
//
// Errores ya cometidos (no repetir):
//   1. Keys planas: localStorage.setItem('demo-density', …)
//   2. sessionStorage como almacén canónico del grid
//   3. Root legacy `is-components` tratado como canónico (ahora solo migración)
//   4. (iswc-ag-grid se fue a la LIB iswc-datos: su contrato de prefs lo vigila alli)
//      y sin handlers — el consumidor pedía checks show/hide y no había UI
//
// Reglas:
//   - Un solo JSON: localStorage['iswc:root'][tag][storage-key]
//   - API en components/_shared/prefs.ts
//   - Consumidores (main, split-panel) importan prefs y no setItem directo
//
// Uso:  node tests/prefs-contract.test.ts

import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('componentes/prefs-contract', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(here));
  const failures = [];
  const check = (cond, msg) => { if (!cond) failures.push(msg); };

  const prefsPath = join(root, 'src', 'core', 'prefs.ts');
  const mainPath = join(root, 'src', 'components', 'layout', 'main.ts');
  // F9a: scroll-memory vive en core/prefs.ts (misma familia de almacenamiento).
  const scrollMemoryPath = join(root, 'src', 'core', 'prefs.ts');
  const splitPath = join(root, 'src', 'components', 'layout', 'split-panel.ts');
  // Consolidación 2026-09-07: data/LLM.md y components/LLM.md eliminados.
  // El catálogo de componentes vive ahora en agents/specs/componentes.md (índice
  // global) y en el .md por componente (p.ej. src/components/data/ag-grid.md).
  const componentesSpec = join(root, 'agents', 'specs', 'componentes.md');

  check(existsSync(prefsPath), 'falta components/_shared/prefs.ts');
  check(existsSync(scrollMemoryPath), 'falta components/_shared/scroll-memory.ts');

  const prefs = readFileSync(prefsPath, 'utf8');
  const mainSrc = readFileSync(mainPath, 'utf8');
  const splitSrc = readFileSync(splitPath, 'utf8');

  // ── 1. prefs.ts: raíz y API ─────────────────────────────────────────────
  check(
    /const\s+ROOT_NOMBRE\s*=\s*['"]root['"]/.test(prefs) && /const\s+ROOT_KEY\s*=\s*iswcKey\(ROOT_NOMBRE\)/.test(prefs),
    'prefs.ts: ROOT_KEY debe ser exactamente "iswc:root" (iswcKey("root"))',
  );
  check(
    /LEGACY_ROOT_KEYS\s*=\s*\[\s*['"]is-webcomponents['"]/.test(prefs), // root previo a iswc-root
    'prefs.ts: debe migrar desde el root previo "is-webcomponents" (antes de iswc-root)',
  );
  check(
    /LEGACY_ROOT_KEY\s*=\s*['"]is-components['"]/.test(prefs),
    'prefs.ts: debe migrar desde legacy "is-components"',
  );
  for (const fn of [
    'getComponentPrefs',
    'setComponentPrefs',
    'replaceComponentPrefs',
    'removeComponentPrefs',
    'getPrefsRootKey',
  ]) {
    check(prefs.includes(`export function ${fn}`), `prefs.ts: falta export function ${fn}`);
  }
  check(
    !/localStorage\.setItem\(\s*['"]is-components['"]/.test(prefs),
    'prefs.ts: no debe escribir el root legacy is-components (solo leer/migrar)',
  );

  // ── 2. Consumidores importan prefs ──────────────────────────────────────
  for (const [label, src] of [
    ['split-panel.ts', splitSrc],
  ]) {
    check(
      /from\s+['"][^'"]*prefs\.js['"]/.test(src),
      `${label}: debe importar _shared/prefs.ts (no reinventar store)`,
    );
  }
  check(
    /from\s+['"][^'"]*core\/prefs\.js['"]/.test(mainSrc),
    'main.ts: debe delegar scroll a _shared/scroll-memory.ts',
  );

  // Consolidación 2026-09-07: data/LLM.md y components/LLM.md ya no existen.
  // El catálogo de componentes vive ahora en agents/specs/componentes.md (índice
  // global). Verificamos allí que iswc-ag-grid esté documentado.
  const componentesSrc = existsSync(componentesSpec) ? readFileSync(componentesSpec, 'utf8') : '';
  check(
    componentesSrc.includes('iswc-ag-grid') || componentesSrc.includes('ag-grid.md'),
    'agents/specs/componentes.md: debe listar iswc-ag-grid',
  );
  check(
    componentesSrc.includes('iswc:root'),
    'agents/specs/componentes.md: debe mencionar root iswc:root',
  );

  // Docs canónicas no deben decir que el root actual ES is-components
  // (mencionar legacy/migración sí está bien).
  const docsToScan = [
    join(root, 'agents', 'specs', 'componentes.md'),
  ].filter(existsSync);

  for (const f of docsToScan) {
    const text = readFileSync(f, 'utf8');
    // Frases que afirman canonicidad del legacy
    if (/ROOT_KEY\s*=\s*["']is-components["']/.test(text)) {
      failures.push(`${f.replace(root, '').slice(1)}: declara ROOT_KEY=is-components como canónico`);
    }
    if (/localStorage\[['"]is-components['"]\]\s*=/.test(text) && !/legacy|migr/i.test(text)) {
      failures.push(`${f.replace(root, '').slice(1)}: documenta is-components como store activo sin marcar legacy`);
    }
  }

  // ── Resultado ───────────────────────────────────────────────────────────
  if (failures.length) {
    console.error(`prefs-contract: ${failures.length} fallo(s)\n`);
    for (const f of failures) console.error(`  ✗ ${f}`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  console.log('prefs-contract: ok');
});

export default lista();
