// @contexto INDICE.md · agents/skills/README.md
/**
 * migrar-a-plugin.schemas.ts — los tipos de `migrar-a-plugin.ts` (la tool que
 * mueve un dominio del núcleo a una LIB plugin).
 */

/** Un componente que se copia al plugin (lo que se registra en el manifiesto). */
export interface ComponenteCopiado {
  tag: string;
  file: string;
}

/** Un subcomponente copiado dentro de un dominio. */
export interface SubcomponenteCopiado {
  dominio: string;
  tag: string;
  [clave: string]: unknown;
}

/** Un dominio movido: de dónde sale, a dónde va y qué lleva. */
export interface DominioMovido {
  dominio: string;
  origen: string;
  destino: string;
  ficheros: number;
  excluidos: string[];
  compartidos: string[];
  tags: string[];
}

/** El informe que devuelve la tool (lo que lee el que la llama). */
export interface InformeMigracion {
  ok: boolean;
  simulado: boolean;
  base: string;
  plugin: string;
  app: string;
  prefijo: string;
  dominios: DominioMovido[];
  componentes: ComponenteCopiado[];
  tags: string[];
  ficherosCopiados: number;
  ficherosEliminados: number;
  importsReescritos: number;
  depsAnadidos: number;
  subcomponentes: SubcomponenteCopiado[];
  avisos: string[];
  errores: string[];
}
