// @contexto INDICE.md · agents/scripts/README.md
// dead-code.schemas.ts — tipos del análisis de código muerto (`dead-code.ts`).
// category: "how"

/** Un export de un archivo: nombre público, nombre local y forma de la declaración. */
export type ExportLocal = { nombre: string; local: string; tipo: 'declaracion' | 'clase' | 'multiple' | 'lista' | 'reexport' | 'default'; linea: number; usoInternal?: boolean };

/** Lo que el análisis saca de un archivo de código. */
export type FileAnalizado = { route: string; exports: ExportLocal[]; usos: { especificador: string; nombres: string[] | '*' }[]; cadenas: { text: string; nombres: string[] | '*' }[]; define: boolean };

/** Export sin consumidor, con su archivo. */
export type ExportMuerto = ExportLocal & { archivo: string };

/** Excepciones (API pública): `archivo` = [patrón, razón] (prefijo con `/` final o `*`); `simbolo` = [archivo, nombre, razón]. */
export type Excepciones = { archivo: [string, string][]; simbolo: [string, string, string][] };

/** Resultado del análisis. */
export type InformeCodeMuerto = { muertos: ExportMuerto[]; conservados: { archivo: string; nombre: string; razon: string }[]; sinImportador: string[]; enteros: Record<string, string> };
