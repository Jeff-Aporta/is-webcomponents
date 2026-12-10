// @contexto INDICE.md · agents/tests/README.md
// detectar-vendor-controllers.test.ts — prueba del detector de vendor que las apps del kit heredan.
//
// El detector (`src/vendor-distributions/shared/tools/detectar-vendor-controllers.ts`, que las apps
// vendorizan) mira el front de una app y falla si encuentra controllers de DER vendorizados, un
// import directo de DER o schemas que redeclaran entidades del contrato. Aquí se prueba el
// detector: que ve lo que tiene que ver, y que la CLI sale con 1 si hay hallazgos y 0 si el front
// está limpio (el código que usa el gate de las apps).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { detectarVendor } from '../../../src/vendor-distributions/shared/tools/detectar-vendor-controllers.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..', '..', '..');
const DETECTOR = join(ROOT, 'src', 'vendor-distributions', 'shared', 'tools', 'detectar-vendor-controllers.ts');

/** Un front de mentira: `archivos` es la ruta relativa → su contenido. */
function frontDePrueba(archivos: Record<string, string>): string {
  const raiz = mkdtempSync(join(tmpdir(), 'iswc-vendor-'));
  for (const [rel, texto] of Object.entries(archivos)) {
    const absoluta = join(raiz, rel);
    mkdirSync(dirname(absoluta), { recursive: true });
    writeFileSync(absoluta, texto);
  }
  return raiz;
}

/** Los tipos de los hallazgos de un front, en orden. */
async function tiposDe(front: string): Promise<string[]> {
  const hallazgos = await detectarVendor(front);
  return hallazgos.map((h) => h.tipo);
}

test('detectar-vendor-controllers: un front limpio no da ningún hallazgo', async () => {
  const front = frontDePrueba({
    'src/js/app.ts': 'export const app = "hola";\n',
    'src/js/consts/schemas/todo.schemas.ts': 'export const Z = { a: 1 };\n',
  });
  try {
    assert.deepEqual(await tiposDe(front), []);
  } finally {
    rmSync(front, { recursive: true, force: true });
  }
});

test('detectar-vendor-controllers: un archivo bajo vendor/der es un hallazgo vendor-der', async () => {
  const front = frontDePrueba({
    'vendor/der/controladores.ts': 'export const x = 1;\n',
  });
  try {
    const hallazgos = await detectarVendor(front);
    assert.equal(hallazgos.length, 1);
    assert.equal(hallazgos[0]!.tipo, 'vendor-der');
    assert.equal(hallazgos[0]!.archivo, 'vendor/der/controladores.ts');
  } finally {
    rmSync(front, { recursive: true, force: true });
  }
});

test('detectar-vendor-controllers: un archivo bajo vendor/ que usa el cliente de DER es vendor-cliente', async () => {
  const front = frontDePrueba({
    'vendor/mi-cliente.js': 'import { createClient } from "./otro.js";\nexport const c = createClient();\n',
  });
  try {
    const tipos = await tiposDe(front);
    assert.ok(tipos.includes('vendor-cliente'), `esperaba vendor-cliente: ${tipos.join(', ')}`);
  } finally {
    rmSync(front, { recursive: true, force: true });
  }
});

test('detectar-vendor-controllers: importar DER en el codigo del front es import-der', async () => {
  const front = frontDePrueba({
    'src/js/datos.ts': 'import { cliente } from "@Jeff-Aporta/DER/src/02-controllers/public-controllers/mod.ts";\n',
  });
  try {
    const tipos = await tiposDe(front);
    assert.ok(tipos.includes('import-der'), `esperaba import-der: ${tipos.join(', ')}`);
  } finally {
    rmSync(front, { recursive: true, force: true });
  }
});

test('detectar-vendor-controllers: un schemas que redeclara una entidad del contrato es schemas-duplicados', async () => {
  const front = frontDePrueba({
    'src/js/consts/schemas/cliente.schemas.ts': 'export const Z = { "cliente": "texto" };\n',
  });
  const contrato = join(front, 'contrato.json');
  writeFileSync(contrato, JSON.stringify({ entidades: [{ singular: 'cliente', plural: 'clientes' }] }));
  try {
    const hallazgos = await detectarVendor(front, contrato);
    const duplicados = hallazgos.filter((h) => h.tipo === 'schemas-duplicados');
    assert.equal(duplicados.length, 1, `esperaba 1 schemas-duplicados: ${JSON.stringify(hallazgos)}`);
    assert.equal(duplicados[0]!.archivo, 'src/js/consts/schemas/cliente.schemas.ts');
    assert.ok(duplicados[0]!.detalle.includes('cliente'));
  } finally {
    rmSync(front, { recursive: true, force: true });
  }
});

test('detectar-vendor-controllers: la CLI sale con 1 si hay hallazgos y con 0 si el front esta limpio', async () => {
  const sucio = frontDePrueba({
    'vendor/der/controladores.ts': 'export const x = 1;\n',
  });
  const limpio = frontDePrueba({
    'src/js/app.ts': 'export const app = "hola";\n',
  });
  const correr = async (front: string, marca: string): Promise<number> => {
    const r = await new Deno.Command(Deno.execPath(), {
      args: ['run', '-A', '--no-check', '--no-lock', DETECTOR, '--front', front],
      cwd: ROOT,
      stdout: 'piped',
      stderr: 'piped',
    }).output();
    const salida = new TextDecoder().decode(r.stdout);
    assert.ok(salida.includes(marca), `la CLI imprime "${marca}": ${salida}`);
    return r.code;
  };
  try {
    assert.equal(await correr(sucio, 'vendor-der'), 1);
    assert.equal(await correr(limpio, 'limpio'), 0);
  } finally {
    rmSync(sucio, { recursive: true, force: true });
    rmSync(limpio, { recursive: true, force: true });
  }
});

export default lista();
