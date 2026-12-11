// @contexto INDICE.md · tests/navegador/README.md
/**
 * entorno-navegador.schemas.ts — los tipos que comparten las pruebas de navegador.
 *
 * Son dos cosas: el dev server que las pruebas levantan y lo que el init script deja dentro de la pagina (el log
 * de red que inyecta el script de Stagehand). Viven aqui para que ningun fichero de prueba declare un `type` (la
 * regla del repo: los tipos SOLO en ficheros `*.schemas.ts`).
 */
import type { ChildProcess } from 'node:child_process';

/** El dev server (`scripts/serve.mjs`) que levanta una prueba: su proceso y el puerto que escucha. */
export type ServidorDev = { proc: ChildProcess; port: number };

/** Una entrada del log de red que inyecta el init script de Stagehand (recursos, fetch, scripts, errores). */
export type EntradaRed = { kind: string; name?: string; status?: number; error?: string; duration?: number; size?: number; type?: string };
