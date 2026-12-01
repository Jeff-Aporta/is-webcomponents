// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * staging-build.test.ts — el staging de SCSS→CSS nunca deja al build sin hojas.
 *
 * El staging (`.tmp-scss/src/`) es un artefacto local que `deno task build:scss` publica y
 * `deno task build` lee. Cuando dos builds del mismo repo se pisan (el gate y el sync), el
 * staging se quedaba a medias y el build caía con «Could not resolve .tmp-scss/src/<hoja>.css».
 *
 * Lo que se exige (el QUÉ, no el cómo):
 *   S-ST1 lo que falta en el staging se compila: el build siempre tiene sus hojas.
 *   S-ST2 al publicar, el staging no desaparece: quien lee lo encuentra siempre.
 *   S-ST3 lo que ya no tiene fuente (su `.scss` se borró) se retira del staging.
 *
 * Uso: deno task test -- --solo=staging
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { completarStaging, publicarStaging } from '../../scripts/staging.mjs';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

/** Un repo de mentira: `src/` con hojas `.scss` y un staging. */
function escenario() {
  const raiz = mkdtempSync(join(tmpdir(), 'staging-'));
  const src = join(raiz, 'src');
  const css = join(raiz, '.tmp-scss', 'src');
  mkdirSync(join(src, 'core'), { recursive: true });
  mkdirSync(join(css, 'core'), { recursive: true });
  writeFileSync(join(src, 'core', 'hoja.scss'), '.caja { color: red; }\n', 'utf8');
  writeFileSync(join(src, 'core', 'otra.scss'), '.otra { color: blue; }\n', 'utf8');
  return { raiz, src, css, limpio: () => rmSync(raiz, { recursive: true, force: true }) };
}

test('staging: S-ST1 lo que falta en el staging se compila', async () => {
  const e = escenario();
  try {
    const compiladas = await completarStaging({ srcDir: e.src, cssRoot: e.css });
    assert.equal(compiladas, 2, 'debería compilar las dos hojas que faltaban');
    assert.ok(existsSync(join(e.css, 'core', 'hoja.css')), 'falta la hoja compilada');
    assert.match(readFileSync(join(e.css, 'core', 'hoja.css'), 'utf8'), /\.caja/);
    // Con el staging ya completo no recompila nada.
    assert.equal(await completarStaging({ srcDir: e.src, cssRoot: e.css }), 0);
  } finally {
    e.limpio();
  }
});

test('staging: S-ST2 al publicar, el staging sigue ahí (quien lee lo encuentra)', async () => {
  const e = escenario();
  try {
    const temporal = join(e.raiz, 'tmp');
    mkdirSync(join(temporal, 'core'), { recursive: true });
    writeFileSync(join(temporal, 'core', 'hoja.css'), '.caja { color: red; }\n', 'utf8');
    await publicarStaging({ tmpStagingDir: temporal, stagingDir: e.css });
    assert.equal(existsSync(e.css), true, 'el staging no puede desaparecer al publicar');
    assert.match(readFileSync(join(e.css, 'core', 'hoja.css'), 'utf8'), /\.caja/);
  } finally {
    e.limpio();
  }
});

test('staging: S-ST3 lo que ya no tiene fuente se retira del staging', async () => {
  const e = escenario();
  try {
    // Una hoja vieja en el staging, sin `.scss` que la respalde.
    writeFileSync(join(e.css, 'core', 'vieja.css'), '.vieja { color: gray; }\n', 'utf8');
    const temporal = join(e.raiz, 'tmp');
    mkdirSync(join(temporal, 'core'), { recursive: true });
    writeFileSync(join(temporal, 'core', 'hoja.css'), '.caja { color: red; }\n', 'utf8');
    const r = await publicarStaging({ tmpStagingDir: temporal, stagingDir: e.css });
    assert.equal(r.retiradas, 1, 'la hoja sin fuente debería retirarse');
    assert.equal(existsSync(join(e.css, 'core', 'vieja.css')), false);
    assert.equal(existsSync(join(e.css, 'core', 'hoja.css')), true);
  } finally {
    e.limpio();
  }
});

export default lista();
