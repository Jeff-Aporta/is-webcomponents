// @vendor 2026-12-02T22:55:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/scripts/gate/plantilla-tests-dsh.ts
// @contexto INDICE.md · agents/skills/README.md
/**
 * plantilla-tests-dsh.ts — el CONTEXTO que recibe el agente dsh cuando el gate sale rojo
 * (plan maestro «PLAN-TRIGGERS-AGENTES» §3.3).
 *
 * Es una FUNCIÓN PURA: recibe el contexto ya reunido y devuelve el markdown. No lee ficheros, no
 * habla con git ni con la red. Por eso la app puede PERSONALIZARLO (su API, sus endpoints, cómo
 * se despliega) sin tocar el kit:
 *
 *   import { plantillaTestsDsh } from './scripts/gate/plantilla-tests-dsh.ts';
 *   const md = plantillaTestsDsh({ ...ctx, extra: 'API: https://mi-app.deno.dev · DB: Postgres' });
 *
 * El contrato (qué secciones tiene que llevar el markdown) vive en
 * `agents/skills/iswc-foundation/TRIAJE-REFACTOR.md` y en
 * `agents/skills/iswc-foundation/references/19-triggers-testall.md`.
 */

/** Una prueba que salió roja, con el archivo donde vive y su salida. */
export interface PruebaRojaDsh {
  /** Nombre/id de la prueba (el que sale en el reporte). */
  nombre: string;
  /** Archivo de la prueba (relativo a la raíz del repo). */
  archivo?: string;
  /** La salida del fallo (mensaje del reporte). */
  salida?: string;
}

/** Un commit del repo, para el historial del contexto. */
export interface CommitDsh {
  sha: string;
  mensaje: string;
  fecha?: string;
}

/** La marca del último verde: `.tmp/ultimo-verde.json`. */
export interface UltimoVerdeDsh {
  sha: string;
  rama?: string;
  fecha: string;
}

/** Todo lo que la plantilla necesita. */
export interface CtxTestsDsh {
  /** Nombre de la app (lo que va en la huella `tests-<app>-<sha8>`). */
  app: string;
  /** Repositorio (`dueño/nombre` o la ruta local). */
  repo: string;
  /** Rama actual. */
  rama: string;
  /** SHA del commit que se está probando. */
  sha: string;
  /** Pruebas que salieron rojas, con su salida. */
  pruebasRojas: PruebaRojaDsh[];
  /** Pruebas que corrieron en total (para la proporción del triaje). */
  totalPruebas?: number;
  /** Archivos de spec que el encargo tiene que leer. */
  archivosSpec: string[];
  /** Archivos de test implicados. */
  archivosTest: string[];
  /** Últimos commits del repo. */
  commits: CommitDsh[];
  /** Diff resumido desde el último verde (o el texto de que no hay marca). */
  diffResumen?: string;
  /** La marca del último verde, si la hay. */
  ultimoVerde?: UltimoVerdeDsh;
  /** Contexto extra de la app (personalización): API, despliegue, endpoints. */
  extra?: string;
  /** Dónde está el texto del triaje en ESTE repo (ruta relativa). */
  rutaTriaje?: string;
}

/**
 * Las secciones que tiene que llevar el markdown (contrato de §3.3). Las comprueba el guardián
 * `agents/tests/gobernanza/trigger-test-all.test.ts`: si el contexto pierde una, el agente llega sin datos.
 */
export const SECCIONES_CONTEXTO = [
  'App y repo',
  'Paso 0 — triaje de refactor',
  'Tests rojos',
  'Archivos de spec',
  'Archivos de test',
  'Últimos commits',
  'Diff resumido desde el último verde',
] as const;

const lista = (items: string[], vacio: string): string =>
  items.length ? items.map((i) => `- ${i}`).join('\n') : `- ${vacio}`;

/** Fecha legible (ISO) para el encabezado. */
function ahora(): string {
  return new Date().toISOString();
}

/**
 * El markdown del contexto. Determinista salvo la fecha de generación.
 */
export function plantillaTestsDsh(ctx: CtxTestsDsh): string {
  const rojo = ctx.pruebasRojas ?? [];
  const commits = ctx.commits ?? [];
  const l: string[] = [];

  l.push(`# Contexto dsh — tests rojos de ${ctx.app}`);
  l.push('');
  l.push(`Generado el ${ahora()} por \`deno task test:all --trigger\`.`);
  l.push('');

  // 1
  l.push('## 1. App y repo');
  l.push('');
  l.push(`- **App**: ${ctx.app}`);
  l.push(`- **Repo**: ${ctx.repo}`);
  l.push(`- **Rama**: ${ctx.rama}`);
  l.push(`- **SHA**: ${ctx.sha}`);
  l.push('- **Gate**: `deno task test:all --trigger` (typecheck + test + audit)');
  l.push('');

  // 2
  l.push('## 2. Paso 0 — triaje de refactor');
  l.push('');
  l.push('Antes de tocar una línea, decide si los rojos vienen de un **refactor masivo**:');
  l.push('');
  l.push('1. Mide desde el último verde: archivos tocados, renombres o movidos y la proporción de tests rojos.');
  l.push('2. Es refactor masivo si los rojos son **más del 40 %** del total **y** hay renombres o movidos de módulos públicos **o** más de **30** archivos de `src/` tocados. Sin marca de último verde, decide con `git log`.');
  l.push('3. Si es refactor: **protocolo de borrado** (mover los tests no básicos a `.tmp/tests-retirados-<fecha>/`, dejar solo los de humo, dejar el gate en verde, commitear y luego regenerar los tests adaptados, uno por módulo).');
  l.push('4. Si no es refactor: corregir el código o el test según el caso, sin bajar la cobertura.');
  l.push('');
  l.push(`- Texto del protocolo: \`${ctx.rutaTriaje ?? 'agents/skills/iswc-foundation/TRIAJE-REFACTOR.md'}\``);
  l.push('- En el kit: `agents/skills/iswc-foundation/TRIAJE-REFACTOR.md` (lo antepone `dsh-trigger` cuando el origen es `test-all`).');
  l.push('');

  // 3
  l.push('## 3. Tests rojos');
  l.push('');
  if (!rojo.length) {
    l.push('- (sin detalle: mira el log del paso que falló)');
  } else {
    const totalPruebas = ctx.totalPruebas ?? rojo.length;
    const pct = totalPruebas > 0 ? `${((rojo.length / totalPruebas) * 100).toFixed(1)} %` : '—';
    l.push(
      `${rojo.length} prueba(s) roja(s) de ${totalPruebas} (${pct}) — el triaje del paso 0 usa esta proporción:`,
    );
    l.push('más del 40 % **y** cambio estructural = refactor masivo).');
    l.push('');
    for (const p of rojo) {
      l.push(`### ${p.nombre}`);
      if (p.archivo) l.push(`- Archivo: \`${p.archivo}\``);
      l.push('');
      l.push('```');
      l.push(p.salida?.trim() || '(sin salida)');
      l.push('```');
      l.push('');
    }
  }
  l.push('');

  // 4
  l.push('## 4. Archivos de spec');
  l.push('');
  l.push(lista(ctx.archivosSpec ?? [], '(sin specs declaradas)'));
  l.push('');

  // 5
  l.push('## 5. Archivos de test');
  l.push('');
  l.push(lista(ctx.archivosTest ?? [], '(sin archivos de test)'));
  l.push('');

  // 6
  l.push('## 6. Últimos commits');
  l.push('');
  if (!commits.length) l.push('- (sin commits)');
  else for (const c of commits) l.push(`- \`${c.sha.slice(0, 8)}\` ${c.mensaje}${c.fecha ? ` (${c.fecha})` : ''}`);
  l.push('');

  // 7
  l.push('## 7. Diff resumido desde el último verde');
  l.push('');
  if (ctx.ultimoVerde) {
    l.push(
      `- Último verde: \`${ctx.ultimoVerde.sha.slice(0, 8)}\` (${ctx.ultimoVerde.fecha}) — marca: \`.tmp/ultimo-verde.json\``,
    );
  } else {
    l.push('- Último verde: **sin marca** (`.tmp/ultimo-verde.json` no existe): decide con `git log`.');
  }
  l.push('');
  l.push('```');
  l.push((ctx.diffResumen ?? '(sin diff: no hay marca de último verde)').trim());
  l.push('```');
  l.push('');

  // 8 (personalización de la app)
  l.push('## 8. Contexto de la app');
  l.push('');
  l.push(
    ctx.extra?.trim() ||
      '(la app no personaliza el contexto: se puede ampliar con `plantillaTestsDsh({ ...ctx, extra })`).',
  );
  l.push('');
  l.push('---');
  l.push('');
  l.push('Al terminar: deja el gate en verde, commit/push de lo tocado y di qué se rompió y por qué.');
  l.push('');

  return l.join('\n');
}
