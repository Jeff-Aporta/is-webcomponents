// @contexto INDICE.md · agents/tests/README.md
await import('../../../../../src/components/media/icon.ts');
const { cargarPlugin } = await import('../../../../../src/cdn/loader-plugin.ts');
const host = new URL('plugin-sin-iconos/', location.href).href;
const registrado = {};
const api = {
  registerApp(m) { Object.assign(registrado, m); return this; },
  getAppComponents: () => registrado,
  load: () => Promise.resolve({}),
};
const importar = async (u) => { registrado['demo-caja'] = { href: u }; return import(u); };
await cargarPlugin(api, { routeHref: (h) => h }, [], {
  app: 'demo-sin-iconos', repo: 'Jeff-Aporta/demo-sin-iconos',
  sha: '0123456789abcdef0123456789abcdef01234567', prefijo: 'demo-', host,
}, importar, async () => null);
document.documentElement.dataset.appReady = '1';
