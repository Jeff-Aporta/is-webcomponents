// @contexto INDICE.md · agents/tests/README.md
/**
 * url-corta.test.ts — los enlaces cortos (`#u-<código>`) se resuelven solos.
 *
 * Spec: [`agents/specs/urls-cortas/spec.md`](../../specs/urls-cortas/spec.md).
 *
 *   S-UC1 se detecta el enlace corto y solo él
 *   S-UC2 el destino y el estado se piden al server de la app
 *   S-UC3 un enlace activo lleva a su destino
 *   S-UC4 un enlace que no se puede seguir NO redirige
 *   S-UC5 cada app declara su server
 *   S-UC6 un enlace se resuelve una sola vez
 *   S-UC7 los textos salen en el idioma de la página
 *
 * Los dobles (document, window, location, history, fetch) van en el propio archivo: no hace
 * falta navegador para probar el comportamiento.
 */
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { cargarIdioma } from '../../../src/core/localize.ts';
import {
  detectarUrlCorta,
  initUrlCorta,
  resolverUrlCorta,
  textoEstadoUrlCorta,
} from '../../../src/core/url-corta.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

/** Un elemento falso: el tag y los atributos que se le ponen. */
interface ElementoFalso {
  tag: string;
  atributos: Record<string, string>;
  setAttribute(nombre: string, valor: string): void;
}

/** Lo que el doble del entorno deja ver de la app. */
interface Entorno {
  /** Las URLs pedidas al server, en orden. */
  pedidas: string[];
  /** Las URLs a las que se navegó. */
  navegadas: string[];
  /** Las URLs con las que se quitó el fragmento de la barra. */
  reemplazadas: string[];
  /** Los elementos pintados (el estado). */
  pintados: ElementoFalso[];
  /** Dispara el cambio de fragmento. */
  cambiaFragmento(hash: string): void;
  /** Cambia el fragmento actual (como si el usuario pegara otro enlace). */
  pegaFragmento(hash: string): void;
  /** Restaura los globales. */
  restaura(): void;
}

/** Respuesta del server: el cuerpo, el status y si el cuerpo es JSON válido. */
type Respuesta = { status: number; cuerpo: unknown };

/**
 * El doble de la app: una página con un fragmento, un server y lo que el kit hace con ella.
 *
 * @param hash    el fragmento con el que se abre la app
 * @param server  lo que contesta el server (por status); `null` = no responde
 * @param html    el `data-url-server` del `<html>`
 */
function entorno(
  opciones: { hash?: string; server?: Respuesta | null; html?: string; lang?: string } = {},
): Entorno {
  const pedidas: string[] = [];
  const navegadas: string[] = [];
  const reemplazadas: string[] = [];
  const pintados: ElementoFalso[] = [];
  const escuchas: Record<string, Array<() => void>> = {};
  const location = {
    hash: opciones.hash ?? '',
    pathname: '/app',
    search: '',
    assign(url: string) {
      navegadas.push(url);
    },
  };
  const doc = {
    readyState: 'complete',
    documentElement: {
      dataset: { urlServer: opciones.html ?? '' },
      lang: opciones.lang ?? 'es',
    },
    body: {
      appendChild(el: ElementoFalso) {
        pintados.push(el);
      },
    },
    createElement(tag: string): ElementoFalso {
      const el: ElementoFalso = {
        tag,
        atributos: {},
        setAttribute(nombre: string, valor: string) {
          el.atributos[nombre] = valor;
        },
      };
      return el;
    },
    addEventListener() {},
  };
  const ventana = {
    addEventListener(tipo: string, fn: () => void) {
      (escuchas[tipo] ??= []).push(fn);
    },
  };
  const g = globalThis as unknown as Record<string, unknown>;
  const antes = { document: g['document'], window: g['window'], location: g['location'], history: g['history'], fetch: g['fetch'] };
  g['document'] = doc;
  g['window'] = ventana;
  g['location'] = location;
  g['history'] = {
    replaceState(_a: unknown, _b: string, url: string) {
      reemplazadas.push(url);
    },
  };
  g['fetch'] = async (url: string) => {
    pedidas.push(String(url));
    const r = opciones.server;
    if (!r) throw new TypeError('no se pudo conectar');
    return new Response(JSON.stringify(r.cuerpo), { status: r.status, headers: { 'content-type': 'application/json' } });
  };
  return {
    pedidas,
    navegadas,
    reemplazadas,
    pintados,
    cambiaFragmento(hash: string) {
      location.hash = hash;
      for (const fn of escuchas['hashchange'] ?? []) fn();
    },
    pegaFragmento(hash: string) {
      location.hash = hash;
    },
    restaura() {
      g['document'] = antes.document;
      g['window'] = antes.window;
      g['location'] = antes.location;
      g['history'] = antes.history;
      g['fetch'] = antes.fetch;
    },
  };
}

/** Espera a que las promesas pendientes del kit se vacíen. */
const asienta = async () => {
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
};

// ── S-UC1 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC1 un fragmento #u-<código> es un enlace corto', () => {
  assert.deepEqual(detectarUrlCorta('#u-000007'), { tipo: null, codigo: '000007' });
  assert.deepEqual(detectarUrlCorta('#u-pago-000007'), { tipo: 'pago', codigo: '000007' });
  assert.deepEqual(detectarUrlCorta('#u-login-00A0z'), { tipo: 'login', codigo: '00A0z' });
});

test('url-corta: S-UC1 un fragmento que no es un enlace corto no se toca', () => {
  for (const hash of ['', '#seccion', '#u-', '#u-abc-def-', '#otra-cosa']) {
    assert.equal(detectarUrlCorta(hash), null, `no debería ser enlace corto: ${hash}`);
  }
});

test('url-corta: S-UC1 con tipo, el último guion separa el tipo del código', () => {
  assert.deepEqual(detectarUrlCorta('#u-con-guion'), { tipo: 'con', codigo: 'guion' });
});

test('url-corta: S-UC1 con un fragmento normal no se pregunta nada al server', async () => {
  const e = entorno({ hash: '#seccion', server: { status: 200, cuerpo: { estado: 'activo', destino: 'https://x' } } });
  try {
    initUrlCorta({ server: 'https://api.ejemplo.com/api' });
    await asienta();
    assert.deepEqual(e.pedidas, []);
    assert.deepEqual(e.navegadas, []);
    assert.deepEqual(e.pintados, []);
  } finally {
    e.restaura();
  }
});

// ── S-UC2 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC2 el estado y el destino se piden al server de la app', async () => {
  const e = entorno({ server: { status: 200, cuerpo: { codigo: '000007', destino: 'https://miapp.ejemplo/pagar/9', estado: 'activo' } } });
  try {
    const r = await resolverUrlCorta('000007', { server: 'https://api.ejemplo.com/api' });
    assert.deepEqual(e.pedidas, ['https://api.ejemplo.com/api/url/000007?json=1']);
    assert.equal(r.estado, 'activo');
    assert.equal(r.destino, 'https://miapp.ejemplo/pagar/9');
    assert.equal(r.codigo, '000007');
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC2 un enlace anulado, usado o vencido se distinguen', async () => {
  const e = entorno({ server: { status: 410, cuerpo: { codigo: '000007', estado: 'anulado' } } });
  try {
    for (const estado of ['anulado', 'usado', 'vencido'] as const) {
      e.pedidas.length = 0;
      const server = { status: 410, cuerpo: { codigo: '000007', estado } };
      (globalThis as unknown as Record<string, unknown>)['fetch'] = async (url: string) => {
        e.pedidas.push(String(url));
        return new Response(JSON.stringify(server.cuerpo), { status: server.status, headers: { 'content-type': 'application/json' } });
      };
      const r = await resolverUrlCorta('000007', { server: 'https://api.ejemplo.com/api' });
      assert.equal(r.estado, estado);
      assert.equal(r.destino, null);
    }
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC2 un enlace que no existe y un server que no responde se distinguen', async () => {
  const e = entorno({ server: { status: 404, cuerpo: { error: 'No existe ese enlace' } } });
  try {
    const noExiste = await resolverUrlCorta('000007', { server: 'https://api.ejemplo.com/api' });
    assert.equal(noExiste.estado, 'inexistente');
    (globalThis as unknown as Record<string, unknown>)['fetch'] = async () => {
      throw new TypeError('no se pudo conectar');
    };
    const caido = await resolverUrlCorta('000008', { server: 'https://api.ejemplo.com/api' });
    assert.equal(caido.estado, 'error');
  } finally {
    e.restaura();
  }
});

// ── S-UC3 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC3 un enlace activo lleva a su destino y quita el fragmento', async () => {
  const e = entorno({
    hash: '#u-pago-000007',
    server: { status: 200, cuerpo: { codigo: '000007', destino: 'https://miapp.ejemplo/pagar/9', estado: 'activo' } },
  });
  try {
    initUrlCorta({ server: 'https://api.ejemplo.com/api' });
    await asienta();
    assert.equal(e.navegadas.length, 1);
    assert.equal(e.navegadas[0], 'https://api.ejemplo.com/api/url/000007');
    assert.deepEqual(e.reemplazadas, ['/app']);
    assert.deepEqual(e.pintados, []);
  } finally {
    e.restaura();
  }
});

// ── S-UC4 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC4 un enlace anulado no redirige: se muestra el estado', async () => {
  const e = entorno({
    hash: '#u-pago-000009',
    server: { status: 410, cuerpo: { codigo: '000009', estado: 'anulado' } },
  });
  try {
    initUrlCorta({ server: 'https://api.ejemplo.com/api' });
    await asienta();
    assert.deepEqual(e.navegadas, []);
    assert.equal(e.pintados.length, 1);
    assert.equal(e.pintados[0].tag, 'iswc-empty-state');
    assert.equal(e.pintados[0].atributos['estado'], 'error');
    assert.match(e.pintados[0].atributos['titulo'] ?? '', /no está disponible/i);
    assert.ok((e.pintados[0].atributos['texto'] ?? '').length > 0, 'el estado explica el motivo');
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC4 un enlace que no existe tampoco redirige', async () => {
  const e = entorno({ hash: '#u-000010', server: { status: 404, cuerpo: { error: 'No existe ese enlace' } } });
  try {
    initUrlCorta({ server: 'https://api.ejemplo.com/api' });
    await asienta();
    assert.deepEqual(e.navegadas, []);
    assert.equal(e.pintados.length, 1);
    assert.match(e.pintados[0].atributos['titulo'] ?? '', /no existe/i);
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC4 un enlace de un solo uso, abierto otra vez, muestra el estado de usado', async () => {
  const e = entorno({ server: { status: 200, cuerpo: { codigo: '000011', destino: 'https://miapp.ejemplo/entrar', estado: 'activo', unSoloUso: true } } });
  try {
    const primero = await resolverUrlCorta('000011', { server: 'https://api.ejemplo.com/api' });
    assert.equal(primero.estado, 'activo');
    assert.equal(primero.unSoloUso, true);
    (globalThis as unknown as Record<string, unknown>)['fetch'] = async () =>
      new Response(JSON.stringify({ codigo: '000011', estado: 'usado' }), { status: 410, headers: { 'content-type': 'application/json' } });
    const segundo = await resolverUrlCorta('000011', { server: 'https://api.ejemplo.com/api' });
    assert.equal(segundo.estado, 'usado');
    assert.equal(segundo.destino, null);
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC4 si el server no responde no se redirige: se muestra el estado', async () => {
  const e = entorno({ hash: '#u-000012', server: null });
  try {
    initUrlCorta({ server: 'https://api.ejemplo.com/api' });
    await asienta();
    assert.deepEqual(e.navegadas, []);
    assert.equal(e.pintados.length, 1);
    assert.match(e.pintados[0].atributos['titulo'] ?? '', /no se pudo comprobar/i);
  } finally {
    e.restaura();
  }
});

// ── S-UC5 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC5 el server se puede declarar en el <html>', async () => {
  const e = entorno({ html: 'https://api.otro.com/api', server: { status: 200, cuerpo: { destino: 'https://x', estado: 'activo' } } });
  try {
    await resolverUrlCorta('000007', {});
    assert.deepEqual(e.pedidas, ['https://api.otro.com/api/url/000007?json=1']);
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC5 sin server declarado la utilidad avisa con un error claro', () => {
  const e = entorno({});
  try {
    assert.throws(() => initUrlCorta({}), /server/i);
  } finally {
    e.restaura();
  }
});

test('url-corta: S-UC5 la app puede cambiar los textos del estado', async () => {
  const e = entorno({ hash: '#u-000013', server: { status: 410, cuerpo: { codigo: '000013', estado: 'anulado' } } });
  try {
    initUrlCorta({
      server: 'https://api.ejemplo.com/api',
      textos: { anulado: { titulo: 'Link viejo', texto: 'Pide uno nuevo' } },
    });
    await asienta();
    assert.equal(e.pintados[0].atributos['titulo'], 'Link viejo');
    assert.equal(e.pintados[0].atributos['texto'], 'Pide uno nuevo');
  } finally {
    e.restaura();
  }
});

// ── S-UC6 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC6 el mismo enlace no se resuelve dos veces', async () => {
  const e = entorno({
    hash: '#u-pago-000014',
    server: { status: 200, cuerpo: { codigo: '000014', destino: 'https://miapp.ejemplo/pagar/1', estado: 'activo' } },
  });
  try {
    initUrlCorta({ server: 'https://api.ejemplo.com/api' });
    await asienta();
    e.cambiaFragmento('#u-pago-000014');
    await asienta();
    assert.equal(e.pedidas.length, 1);
  } finally {
    e.restaura();
  }
});

// ── S-UC7 ──────────────────────────────────────────────────────────────────────

test('url-corta: S-UC7 los textos del estado salen en el idioma de la página', async () => {
  const e = entorno({ lang: 'es' });
  try {
    const es = textoEstadoUrlCorta('vencido');
    assert.match(es.titulo, /caducado/i);
    await cargarIdioma('en');
    (globalThis as unknown as Record<string, unknown>)['document'] = {
      ...(globalThis as unknown as Record<string, unknown>)['document'],
      documentElement: { dataset: {}, lang: 'en' },
    };
    const en = textoEstadoUrlCorta('vencido');
    assert.match(en.titulo, /expired/i);
    assert.notEqual(en.titulo, es.titulo);
  } finally {
    e.restaura();
  }
});

export default lista();
