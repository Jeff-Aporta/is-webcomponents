// @contexto INDICE.md · demos/README.md
// url-corta.test.mjs — tests funcionales de la demo de enlaces cortos (`#u-<código>`).
//
// Lo que se ve, sin mirar el código:
//   - un enlace que no sirve (anulado, inexistente) NO redirige: se muestra el estado con
//     <iswc-empty-state> y su texto;
//   - un enlace activo sí lleva a su destino (el server redirige);
//   - el fragmento desaparece de la barra cuando el enlace se ha resuelto.
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/helpers/url-corta/url-corta.html`;

/** Abre la demo con un enlace corto y espera a que el kit lo haya resuelto. */
async function abrir(page, fragmento) {
  await page.goto(`${URL}${fragmento}`, { waitUntil: 'domcontentloaded' });
  await waitReady(page, 'data-url-corta-ready');
  await page.waitForFunction(() => Boolean(document.querySelector('iswc-empty-state')) || location.search.includes('destino='), null, { timeout: 15000 });
}

/** Lo que se ve del estado (el título y el texto, tal cual los pinta el kit). */
const leerEstado = (page) => page.evaluate(() => {
  const el = document.querySelector('iswc-empty-state');
  if (!el) return null;
  return {
    titulo: el.getAttribute('titulo'),
    texto: el.getAttribute('texto'),
    estado: el.getAttribute('estado'),
    visible: el.shadowRoot?.querySelector('.titulo')?.textContent ?? null,
    hash: location.hash,
  };
});

const tests = [];

tests.push({
  name: 'un enlace anulado no redirige: se muestra el estado',
  run: async (page) => {
    await abrir(page, '#u-pago-000008');
    const r = await leerEstado(page);
    assert.ok(r, 'debería verse el estado del enlace');
    assert.match(r.titulo, /no está disponible/i);
    assert.match(r.texto, /anul/i);
    assert.equal(r.estado, 'error');
    assert.equal(r.hash, '', 'el fragmento debería quedar limpio');
  },
});

tests.push({
  name: 'un enlace que no existe muestra su estado',
  run: async (page) => {
    await abrir(page, '#u-pago-999999');
    const r = await leerEstado(page);
    assert.ok(r, 'debería verse el estado del enlace');
    assert.match(r.titulo, /no existe/i);
  },
});

tests.push({
  name: 'un enlace activo lleva a su destino',
  run: async (page) => {
    await page.goto(`${URL}#u-pago-000007`, { waitUntil: 'domcontentloaded' });
    // El enlace se resuelve y el server redirige: la URL acaba en el destino.
    await page.waitForURL(/destino=/, { timeout: 15000 });
    await page.waitForFunction(() => (document.querySelector('#destino-texto')?.textContent ?? '').length > 0, null, { timeout: 15000 });
    const destino = await page.evaluate(() => ({
      url: location.href,
      texto: document.querySelector('#destino-texto')?.textContent ?? '',
    }));
    assert.match(destino.url, /destino=/, `debería haber llegado al destino (url ${destino.url})`);
    assert.match(destino.texto, /Pago #42/);
  },
});

let failures = 0;
for (const t of tests) {
  const { browser, page } = await newPage();
  try {
    await t.run(page);
    console.log(`  ✓ ${t.name}`);
  } catch (err) {
    console.error(`  ✗ ${t.name}\n     ${String(err?.message ?? err)}`);
    failures++;
    try { await screenshot(page, `fail-${t.name.replace(/\W+/g, '-')}`); } catch {}
  } finally {
    await close({ browser, page });
  }
}

report('url-corta', failures === 0, { total: tests.length, failures });
