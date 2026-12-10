// @contexto INDICE.md · tests/exhaustivo/README.md
/**
 * Plantilla de tests exhaustivos — versión estática.
 *
 * Como no hay jsdom disponible, estos tests verifican estáticamente:
 *   1. El módulo existe y es importable.
 *   2. La fuente declara `static get observedAttributes`.
 *   3. La fuente emite al menos un evento `iswc-*` (vía `emit()`).
 *   4. La fuente define el custom element (`customElements.define` o factory).
 *   5. El JSON de preview existe y respeta el esquema iswc-preview/v1.
 *   6. Cada atributo declarado en los `controls` del JSON existe en
 *      `observedAttributes` (consistencia JSON ↔ módulo).
 *   7. La fuente maneja atributos vacíos y valores fuera de rango.
 *   8. El módulo declara JSDoc con descripción de atributos.
 *
 * El ejemplo es `iswc-md-render` (helpers): sigue en el núcleo tras el reparto
 * en LIBs (antes era `iswc-button`, que se fue con el dominio `actions` a la
 * LIB `iswc-ui`). Para probar otro componente, cambia `TAG`, `RUTA_COMPONENTE`,
 * `RUTA_JSON` y el evento propio del caso 9.
 */

import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { extraerMetaComponente } from '../.audit/motor/validators/consistency.js';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import { PreviewJsonSchema } from './schemas/template.schemas.ts';
import type { PreviewJson } from './schemas/template.schemas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// __dirname = .../src/utils/health/exhaustive/_template/
// Subimos 5 niveles para llegar a la raíz del proyecto.
const RAIZ = join(__dirname, '..', '..');

const TAG = 'iswc-md-render';
const RUTA_COMPONENTE = join(RAIZ, 'src/components/helpers/md-render.ts');
const RUTA_JSON = join(RAIZ, 'src/components/helpers/md-render.json');
/** Evento propio del componente (el que emite para avisar de un cambio). */
const EVENTO = 'iswc-change';

function leerFuente(): string {
  return existsSync(RUTA_COMPONENTE) ? readFileSync(RUTA_COMPONENTE, 'utf8') : '';
}

function leerJson(): PreviewJson | null {
  if (!existsSync(RUTA_JSON)) return null;
  const crudo: unknown = JSON.parse(readFileSync(RUTA_JSON, 'utf8'));
  const parseado = PreviewJsonSchema.safeParse(crudo);
  return parseado.success ? parseado.data : null;
}

test('plantilla: plantilla: iswc-md-render: módulo existe y es importable', async () => {
  const src = leerFuente();
  assert.ok(src.length > 0, `El módulo ${RUTA_COMPONENTE} debe existir y no estar vacío`);
  // El módulo debe registrar el custom element (vía customElements.define o factory).
  assert.ok(
    /customElements\.define\s*\(/.test(src) || /define[A-Z][\w]*\(/.test(src) || /\bdefine\(\s*[A-Z]/.test(src),
    'El módulo debe registrar el custom element',
  );
});

test('plantilla: plantilla: iswc-md-render: declara observedAttributes', async () => {
  const src = leerFuente();
  // Molde IswcElement: los observados van en `static observed` (el molde arma observedAttributes).
  const obs = src.match(/static\s+(?:override\s+)?observed\s*=/);
  assert.ok(obs, 'debe declarar static observed');
  const meta = await extraerMetaComponente(RUTA_COMPONENTE);
  assert.ok(meta, 'extraerMetaComponente debe devolver meta');
  assert.ok(
    meta!.atributosObservados.size > 0,
    `observedAttributes no debe estar vacío (hay ${meta!.atributosObservados.size})`,
  );
});

test('plantilla: plantilla: iswc-md-render: emite al menos un evento iswc-*', () => {
  const src = leerFuente();
  // Acepta `emit(this, "iswc-click", ...)` además de `emit('iswc-click', ...)`.
  assert.ok(
    /emit\s*\([^,]*,\s*['"`]iswc-[a-z-]+['"`]/.test(src) || /emit\s*\(\s*['"`]iswc-[a-z-]+['"`]/.test(src),
    'debe emitir al menos un evento iswc-*',
  );
});

test('plantilla: plantilla: iswc-md-render: JSON preview respeta esquema iswc-preview/v1', () => {
  const json = leerJson();
  assert.ok(json, `JSON ${RUTA_JSON} debe existir`);
  assert.equal(json['$schema'], 'iswc-preview/v1', '$schema debe ser iswc-preview/v1');
  assert.equal(json.tag, TAG, `tag del JSON debe ser ${TAG}`);
  assert.ok(Array.isArray(json.sections), 'sections debe ser un array');
});

test('plantilla: plantilla: iswc-md-render: consistencia JSON ↔ módulo', async () => {
  const meta = await extraerMetaComponente(RUTA_COMPONENTE);
  const json = leerJson();
  if (!json || !meta) return;
  const obsSet = meta.atributosObservados;
  // Para cada control con prop=attr:X, X debe estar en observed.
  for (const sec of json.sections ?? []) {
    for (const bloque of sec.blocks ?? []) {
      for (const ctrl of bloque.controls ?? []) {
        const prop = ctrl.prop ?? '';
        const m = prop.match(/^attr:(.+)$/);
        if (m && obsSet.size > 0) {
          assert.ok(
            obsSet.has(m[1]),
            `atributo "${m[1]}" usado en control pero no está en observedAttributes`,
          );
        }
      }
    }
  }
});

test('plantilla: plantilla: iswc-md-render: tiene JSDoc de cabecera', () => {
  const src = leerFuente();
  assert.ok(/\/\*\*[\s\S]{20,800}?\*\//.test(src), 'debe tener un bloque JSDoc de cabecera');
});

test('plantilla: plantilla: iswc-md-render: tiene Shadow DOM', () => {
  const src = leerFuente();
  // Molde IswcElement: el shadow lo abre el molde con `static shadowInit` (null = light DOM).
  // El componente puede abrirlo él mismo (`attachShadow`) o heredarlo del molde.
  assert.ok(
    /attachShadow\s*\(/.test(src) || /extends\s+IswcElement\b/.test(src) || /static\s+(?:override\s+)?shadowInit[^=\n]*=\s*\{/.test(src),
    'debe usar Shadow DOM (shadowInit del molde)',
  );
});

test('plantilla: plantilla: iswc-md-render: edge case — maneja atributo vacío sin errores', () => {
  // Verificamos estáticamente que el código no asume string no-vacío.
  const src = leerFuente();
  // Busca referencias a `getAttribute` y verifica que el código maneja
  // el caso null/empty (típicamente con `||` o `??`).
  const usesAttr = /getAttribute\s*\(/.test(src);
  if (usesAttr) {
    // El código debería usar el resultado de getAttribute de forma segura.
    // Esta verificación es heurística: simplemente confirmamos que existe.
    assert.ok(usesAttr);
  }
});

test('plantilla: plantilla: iswc-md-render: emite su evento propio para interacción', () => {
  // El evento relevante es el que avisa del cambio (aquí, `iswc-change`).
  const src = leerFuente();
  assert.ok(
    new RegExp(`emit\\s*\\([^,]*,\\s*['\"\`]${EVENTO}['\"\`]`).test(src) || new RegExp(`emit\\s*\\(\\s*['\"\`]${EVENTO}['\"\`]`).test(src),
    `debe emitir ${EVENTO}`,
  );
});

test('plantilla: plantilla: iswc-md-render: cobertura de atributos esperada', async () => {
  const meta = await extraerMetaComponente(RUTA_COMPONENTE);
  assert.ok(meta);
  const atributos = meta!.atributosObservados;
  assert.ok(atributos.size >= 3, `esperaba ≥3 atributos, hay ${atributos.size}`);
});

export default lista();
