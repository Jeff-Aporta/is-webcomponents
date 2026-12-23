// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián de la estructura de `agents/specs/` (testing.md S-T4 y flujo-sdd «WHAT primero»).
 *   E1 archivos obligatorios presentes; sin `spec-*.md` sueltos en la raíz.
 *   E2 cada dominio con `spec.md` figura en el mapa del README y cita al menos un `*.test.ts` existente.
 *   E3 los enlaces relativos de los markdown de `agents/specs/` resuelven.
 *   E4 un spec con sección `## HOW` la pone después de `## WHAT`.
 * Uso: deno test -A --no-check agents/tests/governance/structure/specs-sdd.test.ts
 */
import { assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';
import { denoTestWith } from '../../_shared/deno-test.ts';
import { enlazaA } from '../../_shared/enlaces.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const denoTest = denoTestWith(test);


const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const SPECS = join(ROOT, 'agents', 'specs');
const md = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? md(p) : f.endsWith('.md') ? [p] : [];
});

denoTest('specs: E1 obligatorios y sin spec-*.md sueltos', () => {
  for (const f of ['README.md', 'flujo-sdd.md', 'constitution.md', 'constraints.md', 'adr.md', 'lessons.md', 'templates/spec.template.md', 'templates/tasks.template.md']) {
    assert(existsSync(join(SPECS, f)), `falta agents/specs/${f}`);
  }
  const sueltos = readdirSync(SPECS).filter((f) => /^spec-.*\.md$/.test(f));
  assert(!sueltos.length, `spec-*.md sueltos: ${sueltos.join(', ')}`);
});

/**
 * Tests que vivían en el kit y se fueron a la LIB `iswc-ui` con los dominios de interfaz
 * (protocolo 17): los specs los siguen citando, pero el fichero ya no está en este repo.
 */
const TESTS_OF_LIBS = new Set([
  'app-shell.test.ts',
  'textos-f8.test.ts',
  'overlays-f8.test.ts',
  'a11y-axe.test.ts',
  'code-theme-native.test.ts',
  'gallery-sources-meta.test.ts',
  'button-events.test.ts',
  'button-color-appearance.test.ts',
  'em-scale-font-inherit.test.ts',
  'preview-controller.test.ts',
  'url-nav.test.ts',
  'gallery-boot.test.ts',
]);

denoTest('specs: E2 cada dominio en el mapa y con guardián citado', () => {
  const readmePath = join(SPECS, 'README.md');
  const readme = readFileSync(readmePath, 'utf8');
  const dominios = readdirSync(SPECS).filter((d) => existsSync(join(SPECS, d, 'spec.md')));
  const fallas: string[] = [];
  for (const d of dominios) {
    // Se vigila el DESTINO (la fila del mapa apunta a este spec), no la forma del enlace:
    // da igual si el README usa un enlace relativo o un wikilink.
    if (!enlazaA(readme, readmePath, ROOT, `agents/specs/${d}/spec.md`)) {
      fallas.push(`${d}: no está en el mapa del README`);
    }
    const text = readFileSync(join(SPECS, d, 'spec.md'), 'utf8');
    const citas = [...text.matchAll(/[\w./-]+\.test\.(?:ts|mjs)/g)].map((m) => m[0]);
    // Los tests que se fueron a la LIB `iswc-ui` con los dominios de interfaz (protocolo 17) ya
    // no están en este repo: los lleva la LIB. Solo se exige que exista un guardián PROPIO.
    const propias = citas.filter((c) => !TESTS_OF_LIBS.has(c.split('/').pop() ?? ''));
    if (propias.length && !propias.some((c) => existsSync(join(ROOT, c)))) fallas.push(`${d}: no cita un guardián existente (${citas.join(', ') || 'ninguno'})`);
  }
  assert(!fallas.length, fallas.join('\n'));
});

denoTest('specs: E3 enlaces relativos resuelven', () => {
  const rotos: string[] = [];
  for (const f of md(SPECS)) {
    const text = readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const m of text.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
      const href = m[1]!;
      if (/^[a-z]+:/i.test(href) || href.includes('<')) continue;
      if (!existsSync(resolve(dirname(f), href))) rotos.push(`${f.slice(ROOT.length + 1)} → ${href}`);
    }
  }
  assert(!rotos.length, rotos.join('\n'));
});

denoTest('specs: E4 WHAT antes que HOW', () => {
  for (const f of md(SPECS)) {
    const t = readFileSync(f, 'utf8');
    const how = t.search(/^## HOW\b/m);
    if (how < 0) continue;
    const what = t.search(/^## WHAT\b/m);
    assert(what >= 0 && what < how, `${f.slice(ROOT.length + 1)}: ## HOW sin ## WHAT antes`);
  }
});

export default list();
