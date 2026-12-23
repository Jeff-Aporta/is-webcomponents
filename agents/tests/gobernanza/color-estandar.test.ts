// @contexto INDICE.md · agents/tests/README.md
/**
 * color-estandar.test.ts — el ESTÁNDAR de color del kit vive en el NÚCLEO (mixin `variantes`).
 *
 *   (a) el mixin `variantes($prefijo)` existe en `src/styles/_mixins.scss` y publica las tres
 *       variables del contrato: `--<prefijo>-color`, `--<prefijo>-color-text`, `--<prefijo>-color-soft`;
 *   (b) las variantes que declara son EXACTAMENTE las del catálogo `INTENT_VALUES` del núcleo
 *       (`src/core/attrs.ts`): una sola fuente, ni una variante de más ni una de menos;
 *   (c) la variante por defecto es `brand` (la paleta activa), no `neutral`;
 *   (d) todo token que usa el mixin existe en el núcleo o trae su valor de reserva: un token
 *       inexistente y sin fallback deja la variable sin resolver en el navegador;
 *   (e) el mixin NO emite `:host(...)`: la especificidad la decide quien lo llama.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(dirname(dirname(here)));

/** Texto del mixin pedido, con su cuerpo cerrado por conteo de llaves. */
function cuerpoMixin(fuente: string, nombre: string): string {
  const inicio = fuente.indexOf(`@mixin ${nombre}(`);
  assert.ok(inicio >= 0, `src/styles/_mixins.scss debe definir @mixin ${nombre}()`);
  let i = fuente.indexOf('{', inicio);
  let profundidad = 0;
  for (; i < fuente.length; i++) {
    const c = fuente[i];
    if (c === '{') profundidad++;
    else if (c === '}') {
      profundidad--;
      if (profundidad === 0) return fuente.slice(inicio, i + 1);
    }
  }
  throw new Error(`@mixin ${nombre}() sin cerrar`);
}

/** Los tokens que el núcleo publica (los que el mixin puede usar sin reserva). */
function tokensDelNucleo(): Set<string> {
  const dir = join(root, 'src', 'styles');
  const fuentes: string[] = [];
  for (const f of readdirSync(dir)) {
    if (/\.(scss|css)$/.test(f)) fuentes.push(readFileSync(join(dir, f), 'utf8'));
  }
  const tokens = new Set<string>();
  for (const src of fuentes) {
    for (const m of src.matchAll(/(--iswc-[a-z0-9-]+)\s*:/g)) tokens.add(m[1]);
  }
  return tokens;
}

test('El mixin variantes() publica el contrato de color del componente', () => {
  const fuente = readFileSync(join(root, 'src', 'styles', '_mixins.scss'), 'utf8');
  const cuerpo = cuerpoMixin(fuente, 'variantes');
  for (const sufijo of ['-color', '-color-text', '-color-soft']) {
    assert.ok(
      cuerpo.includes(`--#{$prefijo}${sufijo}`),
      `el mixin variantes() debe publicar --<prefijo>${sufijo}`,
    );
  }
});

test('Las variantes del mixin son exactamente las del catálogo INTENT_VALUES', async () => {
  const { INTENT_VALUES } = await import('../../../src/core/attrs.ts');
  const fuente = readFileSync(join(root, 'src', 'styles', '_mixins.scss'), 'utf8');
  const cuerpo = cuerpoMixin(fuente, 'variantes');
  const declaradas = [...cuerpo.matchAll(/&\[color='([a-z]+)'\]/g)].map((m) => m[1]);
  assert.deepEqual(
    [...declaradas].sort(),
    [...INTENT_VALUES].filter((v) => v !== 'brand').sort(),
    'las variantes del mixin deben ser las de INTENT_VALUES (la variante por defecto es brand)',
  );
});

test('La variante por defecto es brand (la paleta activa)', async () => {
  const { DEFAULT_INTENT } = await import('../../../src/core/attrs.ts');
  assert.equal(DEFAULT_INTENT, 'brand');
  const fuente = readFileSync(join(root, 'src', 'styles', '_mixins.scss'), 'utf8');
  const cuerpo = cuerpoMixin(fuente, 'variantes');
  const antesDeLaPrimeraVariante = cuerpo.split(/&\[color=/)[0];
  assert.ok(
    /--#\{\$prefijo\}-color:\s*var\(--iswc-color-brand/.test(antesDeLaPrimeraVariante),
    'el valor por defecto del mixin debe ser la familia brand',
  );
});

test('Todo token del mixin existe en el núcleo o trae su reserva', () => {
  const fuente = readFileSync(join(root, 'src', 'styles', '_mixins.scss'), 'utf8');
  const cuerpo = cuerpoMixin(fuente, 'variantes');
  const tokens = tokensDelNucleo();
  for (const m of cuerpo.matchAll(/var\((--iswc-[a-z0-9-]+)([^)]*)\)/g)) {
    const token = m[1];
    const resto = m[2];
    const conReserva = resto.includes(',');
    assert.ok(
      tokens.has(token) || conReserva,
      `el mixin variantes() usa ${token}, que el núcleo no publica y no trae reserva`,
    );
  }
});

test('El mixin no emite :host(...) (la especificidad la decide quien lo llama)', () => {
  const fuente = readFileSync(join(root, 'src', 'styles', '_mixins.scss'), 'utf8');
  const cuerpo = cuerpoMixin(fuente, 'variantes');
  assert.ok(!cuerpo.includes(':host'), 'el mixin variantes() no debe emitir :host(...) por su cuenta');
});

export default lista();