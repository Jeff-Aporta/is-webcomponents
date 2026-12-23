// @contexto INDICE.md · agents/tests/README.md
/**
 * build-lock.test.ts — el build y el gate no se pisan.
 *
 * `dist/cdn/` se borra y se rehace en cada `deno task build`, y las pruebas del gate leen ese
 * dist. Si dos gates del mismo repo corren a la vez (el del gestor y el de una sesion), el
 * build del uno borra el dist mientras el otro lo esta leyendo: salen rojos fantasma
 * («dist/cdn/_chunks/ vacio», «ENOENT: deps/core.json») que no son fallos de codigo.
 *
 * Lo que se exige (el QUÉ, no el cómo):
 *   S-CER1 quien pide el cerrojo lo toma; el segundo espera a que se libere.
 *   S-CER2 un cerrojo de un proceso que ya no existe no bloquea (se rompe solo).
 *   S-CER3 el cerrojo se suelta y se puede volver a tomar.
 *
 * Uso: deno task test -- --solo=cerrojo
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { soltarCerrojo, tomarCerrojo } from '../../../scripts/build/lock.mjs';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'what' });

/** Una carpeta con un fichero de cerrojo. */
function escenario() {
  const raiz = mkdtempSync(join(tmpdir(), 'cerrojo-'));
  return { raiz, route: join(raiz, 'build.lock'), limpio: () => rmSync(raiz, { recursive: true, force: true }) };
}

test('cerrojo: S-CER1 el segundo espera a que el primero lo suelte', async () => {
  const e = escenario();
  try {
    const primero = await tomarCerrojo({ route: e.route });
    assert.equal(primero.ok, true, 'el primero toma el cerrojo');

    // El segundo no lo puede tomar mientras el primero lo tiene.
    let tomado = false;
    const promesa = tomarCerrojo({ route: e.route, esperaMs: 5000 }).then((r) => {
      tomado = true;
      return r;
    });
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(tomado, false, 'el segundo tiene que esperar');

    soltarCerrojo({ route: e.route, pid: primero.pid });
    const segundo = await promesa;
    assert.equal(segundo.ok, true, 'el segundo lo toma al soltarse el primero');
    soltarCerrojo({ route: e.route, pid: segundo.pid });
  } finally {
    e.limpio();
  }
});

test('cerrojo: S-CER2 un cerrojo de un proceso muerto no bloquea', async () => {
  const e = escenario();
  try {
    // El pid 999999 no existe: el cerrojo esta caducado.
    const { writeFileSync } = await import('node:fs');
    writeFileSync(e.route, '999999', 'utf8');
    const r = await tomarCerrojo({ route: e.route, esperaMs: 2000 });
    assert.equal(r.ok, true, 'un cerrojo caducado no puede bloquear el build');
    soltarCerrojo({ route: e.route, pid: r.pid });
  } finally {
    e.limpio();
  }
});

test('cerrojo: S-CER3 el cerrojo se suelta y se puede volver a tomar', async () => {
  const e = escenario();
  try {
    const primero = await tomarCerrojo({ route: e.route });
    assert.equal(primero.ok, true);
    soltarCerrojo({ route: e.route, pid: primero.pid });
    const segundo = await tomarCerrojo({ route: e.route, esperaMs: 1000 });
    assert.equal(segundo.ok, true, 'despues de soltarlo se puede volver a tomar');
    soltarCerrojo({ route: e.route, pid: segundo.pid });
  } finally {
    e.limpio();
  }
});

export default list();
