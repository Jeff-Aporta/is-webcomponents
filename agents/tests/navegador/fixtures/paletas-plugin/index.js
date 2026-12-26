// @contexto INDICE.md · agents/tests/README.md
// Página de prueba de la configuración ÚNICA de paletas (fase 12 del plan de paletas declarativas).
// Declara el plugin de prueba `demo-paletas` (que publica `palettes.json` junto a su `plugin.json`) y lo carga por la
// API del loader. Con `?tardio=1` el plugin registra TARDE: sirve para comprobar que la elección guardada de una
// paleta de plugin no se borra ni se pisa con el defecto mientras el plugin no llega.
const params = new URLSearchParams(location.search);
const host = new URL('plugin-demo/', location.href).href;
const L = globalThis.iswcLoader;
if (params.has('tardio')) await new Promise((r) => setTimeout(r, 1200));
await L.cargarPlugin({
  usuario: 'Jeff-Aporta',
  repo: 'demo-paletas',
  sha: '0123456789abcdef0123456789abcdef01234567',
  host,
  tags: [],
  paletas: ['*'],
});
document.documentElement.dataset.appReady = '1';
