#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * cooldown.mjs — FUERZA el cooldown de las pruebas que se quieren volver a correr.
 *
 * QUE HACE:
 *   1. Localiza la base de cooldown (`.tmp/test-cooldown.sqlite`, el SQLite de logs del kit;
 *      `$TEST_COOLDOWN_DB` si está puesta; el JSON legacy `.tmp/test-cooldown.json` si acaba en `.json`).
 *   2. Marca como "para rerun" las entradas pedidas (por id o por patrón) y las que están en rojo
 *      (`until: -1`): en el kit, un rojo NO aplica cooldown, pero forzar el `until` garantiza
 *      que la prueba se vuelva a ejecutar aunque su última entrada fuera verde.
 *   3. NO usa `--sin-cooldown` (el estándar lo prohíbe: quita el control de calidad de todo el gate).
 *
 * USO:  node cooldown.mjs [--repo=<ruta>] [--solo=<patrón>] [--todos-rojos] [--todos] [--simular] [--ayuda]
 *   --solo=<patrón>  substring del nombre de la prueba (se puede repetir).
 *   --todos-rojos     fuerza TODAS las entradas con `until: -1` o `failAt` (los rojos del último run).
 *   --todos           fuerza TODAS las entradas (las verdes también). Es lo que hace falta para
 *                     CERTIFICAR que el gate está verde: si solo se fuerzan los rojos, una prueba
 *                     verde con el cooldown vivo se SALTA sin ejecutarse y tapa un fallo real.
 * SALIDA: JSON por stdout. Codigos: 0 ok · 1 error · 2 datos invalidos.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const solo = argv.filter((a) => a.startsWith('--solo=')).map((a) => a.slice('--solo='.length));
const todosRojos = argv.includes('--todos-rojos');
const todos = argv.includes('--todos');
const simular = argv.includes('--simular');
const ayuda = argv.includes('--ayuda');
const repo = arg('repo') ?? process.cwd();

if (ayuda) {
  console.log(
    'cooldown.mjs [--repo=<ruta>] [--solo=<patrón>]... [--todos-rojos] [--todos] [--simular]\n' +
      '  Fuerza el cooldown (until: -1) de las pruebas indicadas en el SQLite de logs (.tmp/test-cooldown.sqlite).\n' +
      '  --todos: fuerza TODAS (también las verdes) para certificar que el gate está verde.\n' +
      '  NUNCA usa --sin-cooldown: eso desactiva el control de calidad de todo el gate.',
  );
  process.exit(0);
}

const db = process.env.TEST_COOLDOWN_DB ?? join(repo, '.tmp', 'test-cooldown.sqlite');
if (!existsSync(db)) {
  console.log(JSON.stringify({ ok: false, codigo: 2, motivo: `no existe la base de cooldown ${db}` }, null, 2));
  process.exit(2);
}

const app = basename(repo);

/** Fuerza las entradas de la base (JSON legacy o SQLite) y devuelve las claves forzadas. */
function forzar() {
  const forzadas = [];
  if (db.endsWith('.json')) {
    let datos;
    try {
      datos = JSON.parse(readFileSync(db, 'utf8'));
    } catch (e) {
      throw new Error(`la base de cooldown no es JSON: ${e.message}`);
    }
    for (const [id, entrada] of Object.entries(datos)) {
      const coincide = solo.some((p) => id.includes(p));
      const rojo = entrada.until === -1 || entrada.failAt !== undefined;
      if (!coincide && !todos && !(todosRojos && rojo)) continue;
      forzadas.push(id);
      if (!simular) {
        datos[id] = { ...entrada, until: -1 };
        delete datos[id].okAt;
      }
    }
    if (!simular && forzadas.length) writeFileSync(db, JSON.stringify(datos, null, 2));
    return forzadas;
  }
  const base = new DatabaseSync(db);
  const filas = base.prepare("SELECT clave, until, fail_at FROM salud_cooldowns WHERE app = ? AND contexto = ?").all(app, "e2e");
  for (const fila of filas) {
    const id = String(fila.clave);
    const coincide = solo.some((p) => id.includes(p));
    const rojo = Number(fila.until) === -1 || fila.fail_at !== null;
    if (!coincide && !todos && !(todosRojos && rojo)) continue;
    forzadas.push(id);
    if (!simular) {
      base.prepare("UPDATE salud_cooldowns SET until = -1, ok_at = NULL WHERE app = ? AND contexto = ? AND clave = ?").run(app, "e2e", id);
    }
  }
  base.close();
  return forzadas;
}

let forzadas;
try {
  forzadas = forzar();
} catch (e) {
  console.log(JSON.stringify({ ok: false, codigo: 2, motivo: e instanceof Error ? e.message : String(e) }, null, 2));
  process.exit(2);
}

const out = {
  ok: true,
  codigo: 0,
  base: db,
  forzadas: forzadas.length,
  ids: forzadas,
  patron: solo.length ? solo : null,
  todos_rojos: todosRojos,
  todos,
  simulado: simular,
  aviso: todos
    ? 'Se forzaron TODAS las entradas: el gate ejecuta cada prueba de verdad (sin --sin-cooldown).'
    : 'Nunca se usa --sin-cooldown: con --solo= se filtran por id; para lo demás, se força el `until` a -1.',
};

console.log(JSON.stringify(out, null, 2));
process.exit(0);
