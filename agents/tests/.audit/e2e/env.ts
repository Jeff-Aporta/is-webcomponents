// @contexto INDICE.md · agents/tests/README.md
// env.ts: configuración E2E de iswc-base SIN .env.
// Las pruebas E2E son DETERMINISTAS (Playwright): no hay secretos ni claves de
// IA. Lo único que hace falta es un navegador (regla del repo: siempre Edge) y
// una URL base (quemada como constante, sobreescribible por entorno solo para
// infraestructura).
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rutaEdge } from '../../_shared/navegador.ts';
import { type ConfigE2E } from './schemas.ts';

const e2eDir: string = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.');

function subirHastaRaiz(inicio: string): string {
  let d = inicio;
  for (let i = 0; i < 10; i++) {
    if (existsSync(path.join(d, 'deno.json'))) return d;
    const padre = path.resolve(d, '..');
    if (padre === d) break;
    d = padre;
  }
  return inicio;
}

const repoDir: string = subirHastaRaiz(e2eDir);

function o(clave: string, defecto: string): string {
  const v = process.env[clave];
  return v === undefined ? defecto : String(v);
}

export const ENV: ConfigE2E = {
  // Base URL quemada (no secreta): la del autoservidor o un host local.
  baseUrl: o('E2E_BASE_URL', 'http://127.0.0.1:8391/index.html').replace(/\/+$/, ''),
  // Navegador VISIBLE por defecto al correr en terminal (sigue en vivo el e2e).
  headless: o('E2E_HEADLESS', process.stdout.isTTY ? 'false' : 'true').toLowerCase() !== 'false',
  escritura: o('E2E_WRITE', 'false').toLowerCase() === '1' || o('E2E_WRITE', 'false').toLowerCase() === 'true',
  estricto: o('E2E_STRICT', 'false').toLowerCase() === '1' || o('E2E_STRICT', 'false').toLowerCase() === 'true',
  artefactos: o('E2E_ARTIFACTS', path.join(e2eDir, '.artifacts')),
  asentarseMs: Number(o('E2E_SETTLE_MS', '1500')),
  esperaMs: Number(o('E2E_TIMEOUT_MS', '90000')),
  navegador: o('E2E_BROWSER', 'chrome'),
  puerto: Number(o('E2E_PORT', '0')),
  host: o('E2E_HOST', '127.0.0.1'),
  sweep: o('E2E_SWEEP',
    'iswc-code,iswc-component-diagram,iswc-flowchart,iswc-er-diagram,iswc-bar-chart,iswc-cdn-snippet,iswc-progress-bar,iswc-button,iswc-input,iswc-icon,iswc-confirm-modal,iswc-split-panel')
    .split(',').map((s) => s.trim()).filter(Boolean),
};

/**
 * Requisitos para correr las pruebas E2E: un navegador (regla del repo: Edge).
 * Las pruebas son deterministas: no hay claves de IA ni de pago.
 */
export function faltanRequisitos(): string[] {
  const faltan: string[] = [];
  if (!rutaEdge()) {
    faltan.push('navegador Edge del sistema (microsoft-edge) para las pruebas E2E');
  }
  return faltan;
}

export { e2eDir, repoDir };
