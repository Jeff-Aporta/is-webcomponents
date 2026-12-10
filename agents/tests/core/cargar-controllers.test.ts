// @contexto INDICE.md · agents/tests/README.md
/**
 * cargar-controllers.test.ts — el kit carga los controllers de cliente que sirve el API
 * (`GET {api}/public-controllers` de DER) sin vendorizar nada.
 *
 * Spec: [`agents/specs/public-controllers/spec.md`](../../specs/public-controllers/spec.md).
 *
 *   S-CC1 el manifiesto se lee y los módulos se importan por versión
 *   S-CC2 el cliente listo lista de verdad (un `list()` real contra el servidor)
 *   S-CC3 la versión se cachea (memoria y `sessionStorage`): no se vuelve a importar
 *   S-CC4 si la versión cambia en caliente, se avisa (evento y callback)
 *   S-CC5 sólo se cargan los módulos que se piden
 *   S-CC6 un API que no responde da un error claro
 *
 * El servidor de prueba es REAL (HTTP de verdad): sirve el manifiesto como lo sirve DER (la
 * versión es el sha256 del contenido, los archivos llevan el hash en el nombre y responden 304
 * con `if-none-match`) y sirve el NÚCLEO REAL de DER (el `core.js` del repo DER, pinado por SHA),
 * así que el cliente es el de verdad y el `list()` sale por la red.
 */
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { cargarControllers, EVENTO_VERSION_CONTROLLERS } from '../../../src/core/cargar-controllers.ts';
import { servidor } from '../_shared/servidor-der.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

// ── S-CC1 ──────────────────────────────────────────────────────────────────────

test('cargar-controllers: S-CC1 el manifiesto se lee y los módulos se importan por versión', async () => {
  const s = await servidor();
  try {
    const control = await cargarControllers(s.base);
    assert.equal(typeof control.version, 'string');
    assert.ok(control.version.length > 0, 'la versión es el sha256 del manifiesto');
    assert.ok(control.modulos['prueba'], 'el módulo del manifiesto está cargado');
    assert.equal(control.modulos['prueba']?.url.includes('.js'), true, 'el módulo se importa por su URL con hash');
    assert.equal(s.manifiestos, 1, 'se pide el manifiesto una vez');
    assert.equal(s.archivos, 2, 'se piden el núcleo y el módulo');
  } finally {
    s.para();
  }
});

// ── S-CC2 ──────────────────────────────────────────────────────────────────────

test('cargar-controllers: S-CC2 el cliente listo lista de verdad (un list() real)', async () => {
  const s = await servidor();
  try {
    const control = await cargarControllers(s.base);
    const cliente = control.conectar('prueba', { token: 'abc' });
    const cosas = cliente.controllers['cosas'];
    assert.ok(cosas, 'el cliente tiene el controller de la entidad');
    const lista = await cosas.list();
    assert.ok(Array.isArray(lista), 'la lista es un arreglo');
    const filas = lista as { nombre?: string }[];
    assert.equal(filas.length, 1);
    assert.equal(filas[0]?.nombre, 'limonada');
  } finally {
    s.para();
  }
});

// ── S-CC3 ──────────────────────────────────────────────────────────────────────

test('cargar-controllers: S-CC3 la versión se cachea: no se vuelve a importar', async () => {
  const s = await servidor();
  const llave = `iswc:controllers:${s.base}`;
  try {
    const primero = await cargarControllers(s.base);
    const archivosTrasPrimero = s.archivos;
    const segundo = await cargarControllers(s.base);
    assert.equal(segundo.version, primero.version);
    assert.equal(s.archivos, archivosTrasPrimero, 'los módulos con hash no se vuelven a pedir');
    const guardado = sessionStorage.getItem(llave);
    assert.ok(guardado, 'la versión queda en sessionStorage');
    assert.ok(guardado.includes(primero.version), 'la caché guarda la versión');
  } finally {
    sessionStorage.removeItem(llave);
    s.para();
  }
});

// ── S-CC4 ──────────────────────────────────────────────────────────────────────

test('cargar-controllers: S-CC4 si la versión cambia en caliente, se avisa', async () => {
  const s = await servidor();
  try {
    const eventos: string[] = [];
    const alCambiar = (e: { version: string; anterior: string | null }) => eventos.push(`${e.anterior}->${e.version}`);
    const control = await cargarControllers(s.base, { alCambiarVersion: alCambiar });
    const antes = control.version;
    globalThis.addEventListener(EVENTO_VERSION_CONTROLLERS, ((e: Event) => {
      const detalle = (e as CustomEvent<{ version: string }>).detail;
      eventos.push(`evento:${detalle.version}`);
    }) as EventListener);
    await s.cambiaVersion();
    const recargado = await control.recargar();
    assert.notEqual(recargado.version, antes, 'la versión nueva es la del API');
    assert.ok(eventos.some((e) => e.includes('evento:')), `se dispara el evento: ${eventos.join(', ')}`);
    assert.ok(eventos.some((e) => e.startsWith(`${antes}->`)), `se avisa por el callback: ${eventos.join(', ')}`);
  } finally {
    s.para();
  }
});

// ── S-CC5 ──────────────────────────────────────────────────────────────────────

test('cargar-controllers: S-CC5 sólo se cargan los módulos que se piden', async () => {
  const s = await servidor();
  try {
    const control = await cargarControllers(s.base, { modulos: [] });
    assert.deepEqual(Object.keys(control.modulos), [], 'no se carga ningún módulo');
    assert.throws(() => control.conectar('prueba'), /prueba/, 'conectar avisa de que el módulo no está');
  } finally {
    s.para();
  }
});

// ── S-CC6 ──────────────────────────────────────────────────────────────────────

test('cargar-controllers: S-CC6 un API que no responde da un error claro', async () => {
  await assert.rejects(
    () => cargarControllers('http://127.0.0.1:1/api'),
    /cargarControllers|no se pudo conectar|Failed to fetch|error/i,
  );
});

export default lista();
