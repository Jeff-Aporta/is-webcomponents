// @contexto INDICE.md · agents/skills/README.md
/**
 * demo-verificar.ts — el guardián de la demo compartida (W-DEMO-01..04) sobre el playground de la app.
 *
 * El playground vive en la RAÍZ del repo (`demo/`): `demo/index.html` (la página) y `demo/manifest.json`
 * (el catálogo `iswc-preview/v1`). La herramienta del kit (`src/vendor/iswc-base/tools/demo-compartida.ts`,
 * vendorizada al mismo pin) mira esos ficheros; como sus rutas por defecto son las de la regla vieja
 * (`view/demo/`), aquí se le pasan las de la regla nueva.
 *
 *   deno task demo:verificar   # 0 verde · 1 rojo
 */
import { resumirVerificacion, verificarDemoCompartida } from '../../src/vendor/iswc-base/tools/demo-compartida.ts';

const raiz = Deno.cwd();
const r = await verificarDemoCompartida({
  raiz,
  html: 'demo/index.html',
  manifest: 'demo/manifest.json',
});
console.log(resumirVerificacion(r));
Deno.exit(r.ok ? 0 : 1);
