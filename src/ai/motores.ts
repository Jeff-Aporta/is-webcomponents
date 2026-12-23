// @contexto INDICE.md · src/ai/README.md
/**
 * motores.ts — los modelos de IA para cualquier componente, sin UI: `ejecutar('ocr', imagen)` y listo. Cada motor se carga
 * una vez y solo al usarlo, con la regla de `descarga.ts`; quien llama solo espera. Los bundles de `motores/` van por URL
 * no analizable para que esbuild no los meta en nada: el componente pesa lo mismo con 1 o con 13 herramientas.
 */
import { withDescarga, medidor, pospuesta } from './descarga.js';
import { herramienta, mbOf } from './herramientas.js';
import type { Create, Entrada, Herramienta, Motor, Options, Salida } from './schemas.ts';

const motores = new Map<string, Promise<Motor>>();
let reintentos = 0;

const withDefectos = (h: Herramienta, o: Options): Options => ({ ...Object.fromEntries((h.options ?? []).map((x) => [x.id, x.defecto])), ...o });

const clave = (h: Herramienta, o: Options): string => [h.id, ...(h.options ?? []).filter((x) => x.carga).map((x) => o[x.id])].join('|');

/** El motor de una herramienta (por id o entrada del catálogo); pide el modelo si hace falta y espera a que esté listo. */
export function motor(id: string | Herramienta, options: Options = {}): Promise<Motor> {
  const h = typeof id === 'string' ? herramienta(id) : id;
  const o = withDefectos(h, options);
  const k = clave(h, o);
  if (!motores.has(k)) {
    const load = (alProgreso: (p: { progress?: number }) => void): Promise<Motor> => {
      const url = new URL(`./motores/${h.id}.min.mjs${reintentos ? `?r=${reintentos}` : ''}`, import.meta.url).href;
      const medir = medidor();
      return import(url).then((m: { create: Create }) => m.create(o, (p) => {
        const progress = medir(p);
        if (progress != null) alProgreso({ progress });
      }));
    };
    const carga = withDescarga({ clave: h.modelo ?? k, nombre: h.nombre, mb: mbOf(h, o), load });
    carga.catch((e) => {
      motores.delete(k);
      // El navegador recuerda un `import` fallido por URL: sin otra URL, un corte dejaría la herramienta rota hasta recargar.
      if (!pospuesta(e)) reintentos += 1;
    });
    motores.set(k, carga);
  }
  return motores.get(k)!;
}

/** Corre una herramienta: el modelo se pide y se espera solo. `parcial` recibe el texto mientras se genera. */
export async function ejecutar(id: string | Herramienta, entrada: Entrada, options: Options = {}, parcial: (text: string) => void = () => {}): Promise<Salida> {
  const h = typeof id === 'string' ? herramienta(id) : id;
  const m = await motor(h, options);
  await new Promise((r) => setTimeout(r, 30)); // la inferencia ocupa el hilo: primero se pinta lo que el llamador acaba de avisar
  return m.ejecutar(entrada, withDefectos(h, options), parcial);
}
