// @contexto INDICE.md · agents/tests/README.md
/**
 * Motor auditor central (orquestador).
 *
 * Recibe una raíz de proyecto y opciones, recorre el catálogo entero,
 * ejecuta las pruebas por componente y agrega los hallazgos en un
 * `ReporteAuditoria` único. Es el ÚNICO punto que llama a los
 * validadores; los runners (CLI, Stagehand, programmatic) solo le
 * pasan opciones.
 *
 * Fases del motor (orden importa):
 *   1. enumerar catálogo (catalog.ts)
 *   2. por cada entrada: cargar JSON, parsear, ejecutar:
 *      a. validarEsquema (json-schema.ts)
 *      b. ejecutarValidacionContenido (json-content.ts)
 *      c. extraerMetaComponente + ejecutarValidacionConsistencia (consistency.ts)
 *      d. auditarRuntimeComponente (runtime.ts)
 *   3. si E2E está habilitado: inspeccionar con Stagehand
 *   4. agregar y devolver ReporteAuditoria
 */

import { enumerarCatalogo, filterCatalogo, resumirCatalogo, walkComponents } from './catalog.js';
import { type EntradaCatalogo, type Hallazgo, type ReportAuditoria, type ReportComponent, type Severidad, type RunnerOptions, type MotorState } from './schemas.ts';
import { type SesionStagehand } from '../engine/schemas.ts';
import { loadDefinicion } from '../engine/cargar.js';
import { validateSchema } from './validators/json-schema.js';
import { ejecutarValidacionContent } from './validators/json-content.js';
import {
  auditRuntimeComponent,
  auditCssHermano,
} from './validators/runtime.js';
import {
  extractMetaComponent,
  ejecutarValidacionConsistencia,
} from './validators/consistency.js';
import { readManifest, validateFicha } from './validators/four-files.js';
import { createSesion } from '../engine/stagehand.js';

/** Versión del motor (en header de cada reporte). */
export const MOTOR_VERSION = '1.0.0';

/** Estado global del motor (config + acumulado). */

/** Crea un estado inicial. */
export function createState(raiz: string, options: RunnerOptions = {}): MotorState {
  const entradas = enumerarCatalogo(raiz);
  const filtradas = filterCatalogo(entradas, {
    solo: options.solo,
    categorias: options.categorias,
    limite: options.limite,
  });
  return {
    raiz,
    options,
    entradas: filtradas,
    componentes: [],
    inicio: Date.now(),
    errorsMotor: [],
  };
}

/**
 * Audita un único componente. Devuelve el reporte del componente con
 * todos los hallazgos acumulados (JSON + consistencia + runtime).
 */
export async function auditComponent(estado: MotorState, entrada: EntradaCatalogo): Promise<ReportComponent> {
  const hallazgos: Hallazgo[] = [];
  const tag = entrada.tag;

  // 0. Componente sin JSON: marcar como faltante.
  if (!entrada.tieneJson || !entrada.routeJsonAbsoluta) {
    // Páginas (home, theming, ecosystem, etc.) y chrome elements
    // (iswc-preview-component, iswc-preview-controls, iswc-demo) no siempre
    // tienen JSON propio. El catálogo los referencia; el motor los
    // cuenta como "página/chrome" y baja la severidad a info.
    const esPageOChrome = entrada.esPage || [
      'iswc-demo', 'iswc-preview-component', 'iswc-preview-controls',
    ].includes(tag);
    hallazgos.push({
      categoria: 'json-schema', severidad: esPageOChrome ? 'info' : 'warn', tag,
      mensaje: `No se encontró JSON de preview para <${tag}>.`,
      sugerencia: 'Creá un archivo de definición siguiendo el esquema iswc-preview/v1.',
    });
    return {
      tag, categoria: entrada.categoria, titulo: entrada.titulo,
      routeJson: entrada.routeJsonRelativa ?? '',
      routeModule: entrada.routeModuleRelativa ?? undefined,
      hallazgos,
      estado: calculateState(hallazgos),
    };
  }

  // 1. Cargar JSON.
  const cargado = loadDefinicion(tag, estado.raiz);
  if (!cargado) {
    hallazgos.push({
      categoria: 'json-schema', severidad: 'fatal', tag,
      route: entrada.routeJsonRelativa ?? undefined,
      mensaje: `JSON inválido o no parseable: ${entrada.routeJsonRelativa}.`,
      sugerencia: 'Verificá que sea JSON válido (o JSONC con `//`/`/* */` y `$schema: "iswc-preview/v1"`).',
    });
    return {
      tag, categoria: entrada.categoria, titulo: entrada.titulo,
      routeJson: entrada.routeJsonRelativa ?? '',
      routeModule: entrada.routeModuleRelativa ?? undefined,
      hallazgos,
      estado: 'fail',
    };
  }

  // 2. Esquema.
  hallazgos.push(...validateSchema(cargado.def));

  // 3. Contenido.
  const routeRelativa = entrada.routeJsonRelativa ?? '';
  const opcionesContenido = { esModule: entrada.esModule };
  hallazgos.push(...ejecutarValidacionContent(cargado.def, routeRelativa, opcionesContenido));

  // 4. Consistencia módulo ↔ JSON.
  // Páginas y chrome no tienen módulo propio; saltamos.
  const tieneModule = Boolean(entrada.routeModuleAbsoluta);
  const meta = tieneModule ? await extractMetaComponent(entrada.routeModuleAbsoluta) : null;
  const opcionesConsistencia = { esModule: entrada.esModule || entrada.esPage };
  if (meta) {
    hallazgos.push(...ejecutarValidacionConsistencia(cargado.def, meta, routeRelativa, opcionesConsistencia));
  }

  // 5. Runtime hygiene.
  if (tieneModule) {
    hallazgos.push(...auditRuntimeComponent(entrada.routeModuleAbsoluta!, tag, { esModule: entrada.esModule }));
    hallazgos.push(...auditCssHermano(entrada.routeModuleAbsoluta!, tag));
  }

  // 5b. Los cuatro archivos del tag: .ts, .scss, .md y .json.
  const ficha = readManifest(estado.raiz).find((f) => f.tag === tag);
  if (ficha) {
    for (const f of validateFicha(estado.raiz, ficha)) {
      hallazgos.push({ categoria: 'runtime', severidad: 'error', tag, route: f.archivo, mensaje: `cuatro-archivos: ${f.mensaje}` });
    }
  }

  // 6. E2E con Stagehand (si está habilitado).
  if (!estado.options.soloJson && !estado.options.saltarE2E && estado.sesion) {
    try {
      const reporte = await estado.sesion.inspectTag(tag, entrada.titulo);
      hallazgos.push(...reporte.hallazgos);
    } catch (err: any) {
      hallazgos.push({
        categoria: 'runtime', severidad: 'warn', tag,
        mensaje: `Stagehand no pudo inspeccionar: ${err?.message ?? String(err)}`,
      });
    }
  }

  // Estado global.
  const estadoGlobal = calculateState(hallazgos);
  return {
    tag, categoria: entrada.categoria, titulo: entrada.titulo,
    routeJson: routeRelativa,
    routeModule: entrada.routeModuleRelativa ?? undefined,
    hallazgos,
    estado: estadoGlobal,
    metricas: {
      secciones: (cargado.def.sections ?? []).length,
      bloques: contarBloques(cargado.def),
      demos: contarPorKind(cargado.def, 'demo'),
      controles: contarControles(cargado.def),
    },
  };
}

/**
 * Audita el catálogo entero y devuelve el reporte agregado.
 * Si `estado.sesion` es null y no se pidió `soloJson`, no hace E2E
 * (útil cuando se llama desde CI que no tiene Playwright).
 */
export async function auditCatalogo(estado: MotorState): Promise<ReportAuditoria> {
  const inicio = new Date(estado.inicio).toISOString();
  const t0 = Date.now();

  for (const entrada of estado.entradas) {
    if (estado.options.verbose) {
      console.log(`[motor] audit ${entrada.tag} (${entrada.categoria})`);
    }
    try {
      const r = await auditComponent(estado, entrada);
      estado.componentes.push(r);
    } catch (err: any) {
      estado.errorsMotor.push({
        categoria: 'runtime', severidad: 'error', tag: entrada.tag,
        mensaje: `Error inesperado al auditar: ${err?.message ?? String(err)}`,
        detalle: { stack: err?.stack },
      });
    }
  }

  // Cleanup Stagehand.
  if (estado.sesion) {
    try { await estado.sesion.cerrar(); } catch { /* ignore */ }
  }

  const fin = new Date().toISOString();
  const conteo = contarSeveridades(estado.componentes.flatMap((c) => c.hallazgos));
  return {
    motorVersion: MOTOR_VERSION,
    inicio, fin,
    duracionMs: Date.now() - t0,
    totalComponents: estado.componentes.length,
    conteo,
    componentes: estado.componentes,
    errorsMotor: estado.errorsMotor,
  };
}

/**
 * Genera un reporte "rápido" sin browser: solo validaciones JSON +
 * consistencia + runtime. No requiere Stagehand ni Playwright.
 */
export async function auditSoloJson(raiz: string, options: RunnerOptions = {}): Promise<ReportAuditoria> {
  const estado = createState(raiz, options);
  estado.options.soloJson = true;
  return auditCatalogo(estado);
}

/**
 * Helper: orquesta un servidor de docs local (si el usuario no proveyó
 * URL) y arranca Stagehand contra él. Útil desde CLI.
 */
export async function prepareSesionBrowser(
  raiz: string,
  urlBase?: string,
  puerto?: number,
): Promise<{ url: string; sesion: SesionStagehand | null; serverProceso?: any }> {
  // Si urlBase vino, no levantamos server.
  if (urlBase) {
    const sesion = await createSesion(urlBase, raiz);
    return { url: urlBase, sesion };
  }

  // Si no hay server, intentamos reutilizar el del puerto.
  const p = puerto ?? 8391;
  const url = `http://127.0.0.1:${p}/`;
  if (await alcanzaUrl(url)) {
    const sesion = await createSesion(url, raiz);
    return { url, sesion };
  }

  // Si no hay server accesible, devolvemos URL y sesión null.
  return { url, sesion: null };
}

async function alcanzaUrl(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return r.ok || r.status === 404;
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers.
// ─────────────────────────────────────────────────────────────────────────────

function calculateState(hallazgos: Hallazgo[]): 'ok' | 'warning' | 'fail' {
  if (hallazgos.some((h) => h.severidad === 'fatal' || h.severidad === 'error')) return 'fail';
  if (hallazgos.some((h) => h.severidad === 'warn')) return 'warning';
  return 'ok';
}

function contarSeveridades(arr: Hallazgo[]): Record<Severidad, number> {
  const acc: Record<Severidad, number> = { fatal: 0, error: 0, warn: 0, info: 0 };
  for (const h of arr) acc[h.severidad]++;
  return acc;
}

function contarBloques(def: any): number {
  let n = 0;
  for (const s of (def.sections ?? []) as Array<{ blocks?: any[] }>) {
    n += (s.blocks ?? []).length;
  }
  return n;
}

function contarPorKind(def: any, kind: string): number {
  let n = 0;
  for (const s of (def.sections ?? []) as Array<{ blocks?: any[] }>) {
    for (const b of s.blocks ?? []) if (b.kind === kind) n++;
  }
  return n;
}

function contarControles(def: any): number {
  let n = 0;
  for (const s of (def.sections ?? []) as Array<{ blocks?: any[] }>) {
    for (const b of s.blocks ?? []) {
      if (Array.isArray(b.controls)) n += b.controls.length;
    }
  }
  return n;
}

/** Resumen agregado (para el reporte inicial / banner). */
export function resumenMotor(estado: MotorState): string {
  const resumen = resumirCatalogo(estado.entradas);
  return [
    `[motor v${MOTOR_VERSION}]`,
    `  catálogo: ${resumen.total} (${resumen.withJson} con JSON, ${resumen.withModule} con módulo)`,
    `  páginas: ${resumen.paginas} · behaviors: ${resumen.withBehavior}`,
    `  opciones: ${JSON.stringify(estado.options)}`,
  ].join('\n');
}

/** Walk del filesystem para detectar componentes huérfanos (no en manifest/catalog). */
export function detectHuerfanos(raiz: string): { inDisco: string[]; inCatalogo: Set<string> } {
  const inDisco = walkComponents(raiz);
  const inCatalogo = new Set<string>(enumerarCatalogo(raiz).map((e) => e.tag));
  return { inDisco, inCatalogo };
}