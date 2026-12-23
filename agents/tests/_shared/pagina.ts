// @contexto INDICE.md · agents/tests/README.md
// pagina.ts — corre un módulo del kit en Edge headless y devuelve lo que publique en `globalThis.__casos`.
//
// La entrada (TS de agents/tests/_shared/paginas/) se empaqueta con esbuild igual que el build (alias del kit + `iswc:css`),
// se inyecta en una página en blanco y cada caso es una función async que devuelve `true` o un texto con el fallo.
// Sin servidor: todo va en un único `<script type="module">`.

import { join } from 'node:path';
import * as esbuild from 'esbuild';
import { aliasKit } from '../../../src/cdn/build/alias.ts';
import { cssVirtual } from '../../../src/cdn/build/css-virtual.ts';
import { cerrarChromium, lanzarChromium } from './navegador.ts';

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');

/** Resultado de un caso: `true` si pasó, o el motivo del fallo. */
type ResultadoCaso = true | string;

/** Tamaño de ventana de un caso. */
type Viewport = { width: number; height: number };

/** Empaqueta `entrada` (relativa a la raíz del kit) con esbuild. */
async function empaquetar(entrada: string): Promise<string> {
  const salida = await esbuild.build({
    entryPoints: [join(RAIZ, entrada)],
    bundle: true,
    // `package.json#sideEffects` solo lista dist/: sin esto esbuild descarta los `import '…/x.js'` de efecto sobre src/
    // y los tags de la página quedan sin registrar (la prueba pasaría en vacío).
    ignoreAnnotations: true,
    format: 'esm',
    target: 'es2022',
    write: false,
    plugins: [aliasKit(), cssVirtual()],
    logLevel: 'silent',
  });
  return salida.outputFiles[0]!.text;
}

/** Corre los casos de una página ya empaquetada en una ventana de un tamaño dado. */
async function correrEnPagina(codigo: string, viewport: Viewport, html: string): Promise<Record<string, ResultadoCaso>> {
  const navegador = await lanzarChromium();
  try {
    const pagina = await navegador.newPage({ viewport });
    const errores: string[] = [];
    pagina.on('pageerror', (e) => errores.push(String(e.message)));
    await pagina.setContent(html);
    await pagina.addScriptTag({ content: codigo, type: 'module' });
    await pagina.waitForFunction(() => (globalThis as { __casos?: unknown }).__casos, null, { timeout: 30_000 });
    const res = await pagina.evaluate(async () => {
      const casos = (globalThis as unknown as { __casos: Record<string, () => Promise<true | string>> }).__casos;
      const out: Record<string, true | string> = {};
      for (const [nombre, caso] of Object.entries(casos)) {
        try {
          out[nombre] = await caso();
        } catch (e) {
          out[nombre] = `lanzó: ${(e as Error)?.stack ?? e}`;
        }
      }
      return out;
    });
    if (errores.length) res['(errores de página)'] = errores.join('\n');
    return res;
  } finally {
    await cerrarChromium(navegador);
  }
}

/** Empaqueta `entrada` (relativa a la raíz del kit) y corre sus casos en Edge headless. */
export async function correrCasos(entrada: string, html = '<!doctype html><html lang="es"><body></body></html>'): Promise<Record<string, ResultadoCaso>> {
  const codigo = await empaquetar(entrada);
  return await correrEnPagina(codigo, { width: 1280, height: 800 }, html);
}

/**
 * Corre los mismos casos en VARIAS ventanas (390 px, 1280 px…): el nombre del caso lleva delante el
 * tamaño de la ventana (`390x844 · el caso`). El módulo se empaqueta una sola vez.
 */
export async function correrCasosEnVentanas(
  entrada: string,
  viewports: Viewport[],
  html = '<!doctype html><html lang="es"><body></body></html>',
): Promise<Record<string, ResultadoCaso>> {
  const codigo = await empaquetar(entrada);
  const salida: Record<string, ResultadoCaso> = {};
  for (const viewport of viewports) {
    const res = await correrEnPagina(codigo, viewport, html);
    const prefijo = `${viewport.width}x${viewport.height}`;
    for (const [nombre, valor] of Object.entries(res)) {
      salida[`${prefijo} · ${nombre}`] = valor;
    }
  }
  return salida;
}
