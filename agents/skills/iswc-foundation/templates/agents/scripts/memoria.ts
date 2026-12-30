// @contexto INDICE.md · agents/skills/README.md
/**
 * memoria.ts — la memoria de pruebas de esta app (cooldown y tiempos), una por equipo y común a todos los agentes.
 *
 * La pone el plugin `iswc-salud` del kit, guardado con DER y traído por CDN: la app no lleva SQL ni copia el plugin.
 * Se importa una vez en cada guion que lanza pruebas. REGLA DURA: el cooldown no se salta jamás.
 */
import { usarMemoria } from "@iswc/salud/memoria.ts";

export const memoria = usarMemoria("__APP__");
