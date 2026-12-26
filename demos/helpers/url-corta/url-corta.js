// @contexto INDICE.md · demos/README.md
// ── El "server" de la app ───────────────────────────────────────────────────
// La demo no tiene backend: se simula a sí misma. El server contesta con la
// tabla de enlaces y, cuando el kit redirige por el server, la demo hace de
// server y lleva al destino.
const ENLACES = {
  '000007': { estado: 'activo', titulo: 'Pago #42 de la tienda' },
  '000008': { estado: 'anulado', titulo: 'Pago #43 (se generó otro enlace)' },
  '000009': { estado: 'usado', titulo: 'Acceso por WhatsApp (un solo uso)' },
  '000010': { estado: 'vencido', titulo: 'Pago #44 (caducó)' },
};
const SERVER = `${location.origin}${location.pathname}?servidor`;

const pedirOriginal = window.fetch.bind(window);
window.fetch = async (entrada, opciones) => {
  const url = String(entrada);
  const m = /\/url\/([^?&/]+)/.exec(url);
  if (!m) return await pedirOriginal(entrada, opciones);
  const codigo = decodeURIComponent(m[1]);
  const enlace = ENLACES[codigo];
  const json = (cuerpo, status) =>
    new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } });
  if (!enlace) return json({ error: 'No existe ese enlace' }, 404);
  if (enlace.estado !== 'activo') return json({ codigo, estado: enlace.estado }, 410);
  return json({ codigo, destino: `https://tienda.ejemplo/pago/${codigo}`, estado: 'activo', tipo: 'pago' }, 200);
};

// ¿La demo está haciendo de server? (el kit redirigió por el server)
const comoServer = /[?&]servidor\/url\/([^&]+)/.exec(location.search);
if (comoServer) {
  const enlace = ENLACES[decodeURIComponent(comoServer[1])];
  const destino = enlace && enlace.estado === 'activo' ? enlace.titulo : 'destino desconocido';
  location.replace(`${location.pathname}?destino=${encodeURIComponent(destino)}`);
} else {
  const { initUrlCorta } = await import('../../../dist/cdn/core/url-corta.min.mjs?v=3ijjq0');
  // El `<iswc-empty-state>` ya no es del kit: lo publica la LIB `iswc-ui` (protocolo 17), no el módulo local.
  // Si la LIB no llega (sin red), la demo sigue viva: el estado lo dibuja el propio modulo.
  try {
    const { cargarUI } = await import('../../_plugin.js');
    await cargarUI(['iswc-empty-state']);
  } catch (e) {
    console.warn('url-corta: no se pudo cargar <iswc-empty-state>:', e);
  }

  const estado = document.querySelector('#estado-caja');
  // Al cambiar de enlace, el estado anterior se va.
  window.addEventListener('hashchange', () => { estado.replaceChildren(); });

  // Si la demo volvió del server, enseña a dónde llevó el enlace.
  const destino = new URLSearchParams(location.search).get('destino');
  if (destino) {
    document.querySelector('#destino').hidden = false;
    document.querySelector('#destino-texto').textContent = `El enlace llevó a: ${destino}`;
  }

  initUrlCorta({ server: SERVER, contenedor: estado });
  document.documentElement.dataset.urlCortaReady = '1';
}
