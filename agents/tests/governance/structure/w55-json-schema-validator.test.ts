// @contexto INDICE.md · agents/tests/README.md
/**
 * w55-json-schema-validator.test.ts — W55: validación del esquema canónico para cada
 * JSON de componente en `src/components/.../*.json`.
 *
 * Objetivos:
 *   - Recorrer todos los JSON bajo `src/components/`.
 *   - Para cada uno, validarlo contra `ComponentJsonSchema` de
 *     `src/previews/_kit/schemas.ts`.
 *   - Omitir los JSON que usan un `$schema` distinto (hoy solo el
 *     tema de diagramas `iswc-diagram-theme/v1`). Registrar en un grupo aparte
 *     para poder detectar la deriva.
 *   - Fallar con un informe claro y accionable si algún JSON no valida.
 *
 * Fase 3 de W55 (unificación con zod). El esquema es permisivo
 * (`.passthrough()` en todas partes) así que el objetivo NO es romper los JSON que
 * llevan campos propios: el objetivo es señalar un problema estructural real
 * (falta `tag`, bloques mal formados, `kind` desconocido, etc.) antes de que
 * llegue a producción.
 *
 * Convención de salida: `console.log('w55-json-schema-validator.test.ts: PASS — <summary>')`
 * para que el runner pueda enumerarlo (ver AGENTS.md §7.3).
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ComponentJsonSchema } from '../../../../src/previews/_kit/schemas.ts';
import { FichaSchema } from '../../../../src/utils/section-schema.ts';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });


const here = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(here, '..', '..', '..');
const SRC_COMPONENTS = join(RAIZ, 'src', 'components');

/* ──────────────────────────────────────────────────────────────────────────
 * File discovery
 * ──────────────────────────────────────────────────────────────────────── */

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  const rec = async (d: string): Promise<void> => {
    const ents = await readdir(d, { withFileTypes: true });
    for (const e of ents) {
      if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.git') continue;
      const p = join(d, e.name);
      if (e.isDirectory()) await rec(p);
      else if (e.isFile() && e.name.endsWith('.json')) out.push(p);
    }
  };
  await rec(dir);
  return out.sort();
}

type Hallazgo = { route: string; issues: string[]; }

type Reporte = { total: number; validados: string[]; noValidados: Hallazgo[]; otrasSchemas: { route: string; schema: string }[]; }

/* ──────────────────────────────────────────────────────────────────────────
 * Helpers
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * Resume un ZodError en una lista corta de strings legibles.
 * Mantiene sólo lo accionable (ruta + tipo + mensaje corto).
 */
function resumeIssues(err: import('zod').ZodError): string[] {
  return err.issues.slice(0, 8).map((i) => {
    const route = i.path.length > 0 ? i.path.join('.') : '<root>';
    const code = i.code;
    return `${route} (${code}): ${i.message}`;
  });
}

/* ──────────────────────────────────────────────────────────────────────────
 * Tests
 * ──────────────────────────────────────────────────────────────────────── */

test('W55: localiza y reporta todos los JSON de src/components', async () => {
  const files = await walk(SRC_COMPONENTS);
  // El umbral baja con cada dominio que sale a una LIB: los 8 dominios de interfaz se fueron a
  // `iswc-ui` (protocolo 17). En el nucleo quedan 23 JSON (helpers/, media/ y preview/).
  assert.ok(files.length >= 15, `se esperaban ≥15 JSON, hay ${files.length}`);

  const reporte: Reporte = {
    total: files.length,
    validados: [],
    noValidados: [],
    otrasSchemas: [],
  };

  for (const f of files) {
    const rel = f.slice(RAIZ.length + 1).replaceAll('\\', '/');
    let text: string;
    try {
      text = await readFile(f, 'utf8');
    } catch (err) {
      reporte.noValidados.push({ route: rel, issues: [`read failed: ${(err as Error).message}`] });
      continue;
    }

    let doc: unknown;
    try {
      doc = JSON.parse(text);
    } catch (err) {
      reporte.noValidados.push({ route: rel, issues: [`JSON parse failed: ${(err as Error).message}`] });
      continue;
    }

    if (!doc || typeof doc !== 'object') {
      reporte.noValidados.push({ route: rel, issues: ['root no es objeto'] });
      continue;
    }

    const o = doc as Record<string, unknown>;
    const schemaId = typeof o.$schema === 'string' ? o.$schema : null;

    // Skip diagram themes: distintos `$schema`, distintos campos.
    if (schemaId && schemaId !== 'iswc-preview/v1') {
      reporte.otrasSchemas.push({ route: rel, schema: schemaId });
      continue;
    }

    const result = ComponentJsonSchema.safeParse(doc);
    // ComponentJsonSchema deja `ficha.sections` como record<unknown>; el runtime
    // (ficha-bridge → FichaSchema.parse) es el que de verdad valida las secciones.
    // Sin esto, un `content` en forma TextLike (string[]) pasaba aquí y tumbaba el preview.
    const ficha = o.ficha as { sections?: unknown; exclude?: unknown } | undefined;
    const fichaResult = ficha && typeof ficha === 'object'
      ? FichaSchema.safeParse({ sections: ficha.sections ?? {}, exclude: Array.isArray(ficha.exclude) ? ficha.exclude : [] })
      : null;
    if (fichaResult && !fichaResult.success) {
      reporte.noValidados.push({ route: rel, issues: resumeIssues(fichaResult.error).map((m) => `ficha.${m}`) });
    } else if (result.success) {
      reporte.validados.push(rel);
    } else {
      reporte.noValidados.push({ route: rel, issues: resumeIssues(result.error) });
    }
  }

  // ── Reporte final ─────────────────────────────────────────────────────────
  const lines: string[] = [];
  lines.push(`W55: ${reporte.total} JSON escaneados`);
  lines.push(`  - ${reporte.validados.length} validados OK`);
  lines.push(`  - ${reporte.noValidados.length} NO conformes`);
  lines.push(`  - ${reporte.otrasSchemas.length} con otra $schema (diagram-theme, etc.)`);

  if (reporte.noValidados.length > 0) {
    lines.push('');
    lines.push('NO CONFORMES:');
    for (const h of reporte.noValidados) {
      lines.push(`  • ${h.route}`);
      for (const msg of h.issues) lines.push(`      - ${msg}`);
    }
  }

  if (reporte.otrasSchemas.length > 0) {
    lines.push('');
    lines.push('OTRAS SCHEMAS:');
    for (const o of reporte.otrasSchemas) {
      lines.push(`  • ${o.route} (${o.schema})`);
    }
  }

  console.log(lines.join('\n'));

  // La aserción dura: si hay NO conformes, falla el test con el detalle
  // agregado de manera que la CI lo lea sin grep adicional.
  assert.equal(
    reporte.noValidados.length,
    0,
    `W55: ${reporte.noValidados.length} JSON no cumplen el esquema canónico. Detalle:\n` +
      reporte.noValidados.map((h) => `  ${h.route}\n    ${h.issues.join('\n    ')}`).join('\n'),
  );
});

test('W55: al menos una JSON usa $schema: iswc-preview/v1', async () => {
  // Defensa: si alguien borra TODAS las $schema, el test anterior pasa
  // con todo en otrasSchemas. Este test atrapa esa regresión.
  const files = await walk(SRC_COMPONENTS);
  let count = 0;
  for (const f of files) {
    try {
      const d = JSON.parse(await readFile(f, 'utf8'));
      if (d?.$schema === 'iswc-preview/v1') count++;
    } catch { /* skip */ }
  }
  assert.ok(count >= 15, `se esperaban ≥15 JSON con iswc-preview/v1, hay ${count}`);
});

test('W55: el theme JSON usa iswc-diagram-theme/v1 (excluido del validator)', async () => {
  // El theme `paradigm.json` (el estilo de Visual Paradigm) debe seguir usando su
  // propio $schema y NO iswc-preview/v1; si cambia a preview/v1, el validator
  // anterior lo capturaría y fallaría porque su shape es distinto.
  // Los temas viven en el plugin de diagramas (repo iswc-diagrams): si el kit no los
  // tiene, no hay nada que comprobar aquí.
  const dirThemes = join(SRC_COMPONENTS, 'diagrams', 'utils', 'themes');
  if (!existsSync(dirThemes)) return; // los estilos viven en el plugin
  const d = JSON.parse(await readFile(join(dirThemes, 'paradigm.json'), 'utf8'));
  assert.equal(d.$schema, 'iswc-diagram-theme/v1', 'paradigm.json debe mantener su $schema de diagram-theme');
});

test('W55: ComponentJsonSchema acepta un documento mínimo válido', () => {
  const ok = ComponentJsonSchema.safeParse({
    $schema: 'iswc-preview/v1',
    tag: 'iswc-x',
    sections: [{ id: 'intro', title: 'Uso', blocks: [{ kind: 'demo', html: '<x/>' }] }],
  });
  assert.equal(ok.success, true, JSON.stringify(ok));
});

test('W55: ComponentJsonSchema rechaza un JSON sin tag', () => {
  const bad = ComponentJsonSchema.safeParse({
    $schema: 'iswc-preview/v1',
    sections: [{ id: 'intro', title: 'Uso', blocks: [{ kind: 'demo', html: '<x/>' }] }],
  });
  assert.equal(bad.success, false, 'sin tag debe fallar');
  if (!bad.success) {
    assert.ok(
      bad.error.issues.some((i) => i.path.includes('tag')),
      'el error debe apuntar a `tag`',
    );
  }
});

test('W55: ComponentJsonSchema rechaza un bloque con kind desconocido', () => {
  const bad = ComponentJsonSchema.safeParse({
    $schema: 'iswc-preview/v1',
    tag: 'iswc-x',
    sections: [{ id: 'intro', title: 'Uso', blocks: [{ kind: 'banana', html: '<x/>' }] }],
  });
  assert.equal(bad.success, false, 'kind desconocido debe fallar');
});

test('W55: ComponentJsonSchema acepta campos extra en la raíz (passthrough)', () => {
  const ok = ComponentJsonSchema.safeParse({
    $schema: 'iswc-preview/v1',
    tag: 'iswc-x',
    sections: [],
    customField: 'whatever',
    ficha: { sections: {}, exclude: [] },
  });
  assert.equal(ok.success, true, JSON.stringify(ok));
});
test('W55: reuso acepta el marcador de candidato a iswc-base', () => {
  const ok = ComponentJsonSchema.safeParse({
    $schema: 'iswc-preview/v1',
    tag: 'paty-pagination',
    sections: [],
    reuso: { candidato: 'iswc-base', motivo: 'Paginador genérico sin datos de dominio', propuesta: 'iswc-pagination' },
  });
  assert.equal(ok.success, true, JSON.stringify(ok));
});

test('W55: reuso rechaza destino distinto, motivo vacío o campos desconocidos', () => {
  const base = { $schema: 'iswc-preview/v1', tag: 'paty-x', sections: [] };
  for (const reuso of [
    { candidato: 'otra-lib', motivo: 'Motivo suficientemente largo' },
    { candidato: 'iswc-base', motivo: '' },
    { candidato: 'iswc-base', motivo: 'Motivo suficientemente largo', propuesta: 'paty-x' },
    { candidato: 'iswc-base', motivo: 'Motivo suficientemente largo', extra: true },
  ]) {
    assert.equal(ComponentJsonSchema.safeParse({ ...base, reuso }).success, false, JSON.stringify(reuso));
  }
});

export default list();
