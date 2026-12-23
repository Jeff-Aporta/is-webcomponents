// @contexto INDICE.md · agents/scripts/README.md
/**
 * lock.mjs — el cerrojo del repo: un build y un gate no se pisan.
 *
 * `dist/cdn/` se BORRA y se rehace en cada build, y las pruebas del gate leen ese dist
 * (los guardianes de `dist/cdn/…`). Si dos gates del mismo repo corren a la vez (el del
 * gestor y el de una sesion, por ejemplo), el build del uno borra el dist mientras el otro
 * lo esta leyendo: aparecen rojos como «dist/cdn/_chunks/ vacio» o «ENOENT:
 * dist/cdn/deps/core.json» que no son fallos de codigo.
 *
 * Este cerrojo serializa lo que escribe (`deno task build`) y lo que lee el dist (las
 * pruebas del gate): quien llega segundo espera. El fichero del cerrojo lleva el pid: si
 * el proceso muere sin soltarlo, el siguiente lo ve "caducado" y lo rompe.
 *
 *   tomarCerrojo({ ruta, esperaMs })  → { ok, motivo, pid }
 *   soltarCerrojo({ ruta, pid })       → void
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** El pid del fichero de cerrojo (o `null` si no hay o no se puede leer). */
function pidOf(route) {
  try {
    const n = Number(readFileSync(route, 'utf8').trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/** ¿Ese proceso sigue vivo? (en Unix, la señal 0 no manda ninguna señal: solo pregunta). */
function vivo(pid) {
  if (!pid) return false;
  try {
    Deno.kill(pid, 0);
    return true;
  } catch (e) {
    // EPERM = existe pero no es nuestro: tambien cuenta como vivo.
    return e instanceof Deno.errors.PermissionDenied;
  }
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** ¿Es el error de «el fichero ya existe»? (Deno lo lanza como `AlreadyExists` o como `EEXIST` de node). */
function yaExiste(e) {
  return (e instanceof Deno.errors.AlreadyExists) || e?.code === 'EEXIST';
}

/**
 * Toma el cerrojo. Espera hasta `esperaMs` a que se libere.
 * Devuelve `{ ok: true, pid }` si lo toma, o `{ ok: false, motivo }` si se agota la espera.
 */
export async function tomarCerrojo({ route, esperaMs = 10 * 60 * 1000, nombre = 'build' }) {
  mkdirSync(dirname(route), { recursive: true });
  const limite = Date.now() + esperaMs;
  while (true) {
    try {
      writeFileSync(route, String(process.pid), { flag: 'wx' });
      return { ok: true, pid: process.pid };
    } catch (e) {
      if (!yaExiste(e)) throw e;
    }
    const pid = pidOf(route);
    if (pid && !vivo(pid)) {
      // Cerrojo caducado (el proceso murio sin soltarlo): se rompe y se vuelve a intentar.
      try {
        rmSync(route, { force: true });
      } catch { /* otro lo gano antes */ }
      continue;
    }
    if (Date.now() > limite) {
      return {
        ok: false,
        motivo: `otro proceso (pid ${pid ?? '?'}) tiene el cerrojo de ${nombre} en ${route} y no lo ha soltado en ${Math.round(esperaMs / 1000)} s`,
      };
    }
    await dormir(500);
  }
}

/** Suelta el cerrojo (solo si es el nuestro). */
export function soltarCerrojo({ route, pid }) {
  if (pidOf(route) !== pid) return;
  try {
    rmSync(route, { force: true });
  } catch { /* ya no estaba */ }
}
