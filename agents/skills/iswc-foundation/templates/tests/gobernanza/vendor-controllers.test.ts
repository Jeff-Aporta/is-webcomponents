// @contexto INDICE.md · agents/skills/README.md
// vendor-controllers.test.ts — guardián del FRONT de la app: no puede vendorizar controllers de DER
// ni importarlos directamente.
//
// El front de una app ISWC consume los módulos que sirve su API (`GET public-controllers`), así que
// no debe quedar en su código ni una copia de DER en `vendor/der/`, ni un cliente de DER vendorizado,
// ni un import directo del paquete de DER, ni un `*.schemas.ts` que redeclare entidades del
// contrato.
//
// El detector es el del kit, vendorizado en la app: `src/vendor/iswc-base/tools/detectar-vendor-controllers.ts`
// (lo baja `deno task vendor:iswc` al pin de la app). Si el pin de la app es anterior a esa
// herramienta, la prueba se SALTA con su motivo (no es un fallo del código de la app).
//
// La misma comprobación, en línea de comandos:
//   deno run -A src/vendor/iswc-base/tools/detectar-vendor-controllers.ts --front .
import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';

const RAIZ = Deno.cwd();

/** El detector vendorizado en la app, o `null` si el pin de la app es anterior a la herramienta. */
async function detectorVendorizado() {
  const ruta = ['..', '..', 'src', 'vendor', 'iswc-base', 'tools', 'detectar-vendor-controllers.ts'].join('/');
  try {
    await Deno.stat(new URL(ruta, import.meta.url));
  } catch {
    return null;
  }
  try {
    const mod: { detectarVendor: (front: string, contrato: string | null) => Promise<{ tipo: string; archivo: string; detalle: string }[]> } = await import(ruta);
    return mod.detectarVendor;
  } catch {
    return null;
  }
}

export default definirPruebas([
  {
    nombre: 'vendor: el front no vendoriza controllers de DER ni los importa directamente',
    categoria: 'what',
    async correr({ expect, saltar }) {
      const detectar = await detectorVendorizado();
      if (!detectar) {
        saltar('el detector de vendor no está vendorizado en la app (pin anterior a la herramienta): se salta');
        return;
      }
      const hallazgos = await detectar(RAIZ, null);
      const detalle = hallazgos.map((h) => `${h.tipo} ${h.archivo}: ${h.detalle}`).join(' | ');
      expect('el front no vendoriza controllers de DER ni los importa directamente', hallazgos.length === 0, detalle);
    },
  },
]);
