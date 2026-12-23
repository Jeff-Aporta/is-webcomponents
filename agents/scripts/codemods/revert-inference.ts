// @contexto INDICE.md · agents/scripts/README.md
/**
 * ts-revert-inference.ts — Quita las anotaciones que el compilador desmiente.
 *
 * POR QUÉ EXISTE. `ts-inferir-params.ts` deduce el tipo de un parámetro por
 * cómo se usa, y una de sus reglas resultó demasiado laxa: en `Math.round(p.x)`
 * daba por número a `p`, cuando el número es `p.x`. El resultado son parámetros
 * anotados con el tipo de uno de sus campos, y cada uso posterior del objeto
 * pasa a ser un error.
 *
 * Una anotación equivocada es peor que ninguna: afirma algo falso y arrastra
 * errores lejos de donde está la causa. Este paso las retira usando como juez
 * al propio compilador —si `tsc` dice que `.x` no existe en `number`, la
 * anotación miente— y deja el parámetro sin tipo, que es un estado honesto:
 * vuelve a salir como TS7006 y se decide con criterio.
 *
 * SOLO REVIERTE LO QUE EL COMPILADOR SEÑALA. No adivina ni reinterpreta: se
 * limita a los parámetros que aparecen en un error de acceso a propiedad sobre
 * un tipo primitivo, y solo si la anotación es uno de los tipos que el paso de
 * inferencia sabe poner.
 *
 *   deno task typecheck > errores.txt
 *   deno run -A --no-check scripts/ts-revertir-inferencia.ts errores.txt
 */
import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';
import { keyParameter, saveDraftees, readDraftees, nameOfFunction } from './common-parameters.ts';

/** Tipos que pone `ts-inferir-params.ts`; no se tocan anotaciones de otra procedencia. */
const INFERIDOS = new Set(['number', 'string', 'HTMLElement', 'Event', 'KeyboardEvent', 'MouseEvent', 'CustomEvent']);

const RE_ERROR = /^(.+?)\((\d+),(\d+)\): error TS(?:2339|2571|18046):/;

const entrada = process.argv[2];
if (!entrada) {
  console.error('uso: deno run -A --no-check scripts/ts-revertir-inferencia.ts <fichero-con-la-salida-de-tsc>');
  process.exit(2);
}

/** fichero -> posiciones (línea, columna) señaladas por tsc */
const porFile = new Map<string, { linea: number; columna: number }[]>();
for (const linea of readFileSync(entrada, 'utf8').split(/\r?\n/)) {
  const m = RE_ERROR.exec(linea);
  if (!m) continue;
  const list = porFile.get(m[1]!) ?? [];
  list.push({ linea: Number(m[2]), columna: Number(m[3]) });
  porFile.set(m[1]!, list);
}

let ficheros = 0;
let quitadas = 0;
const draftees = readDraftees();

for (const [route, marcas] of porFile) {
  let text: string;
  try {
    text = readFileSync(route, 'utf8');
  } catch {
    continue;
  }
  const sf = ts.createSourceFile(route, text, ts.ScriptTarget.ESNext, true, ts.ScriptKind.TS);

  /**
   * Nombre señalado y dónde se señaló. La posición importa: un fichero puede
   * tener varias funciones con un parámetro llamado `a`, y solo una de ellas
   * es la que el compilador desmiente. Revirtiendo por nombre a secas se
   * borraban anotaciones correctas, que el paso de inferencia volvía a poner
   * en la pasada siguiente — los dos scripts se deshacían el trabajo en bucle.
   */
  const sospechosos: { nombre: string; pos: number }[] = [];
  for (const { linea, columna } of marcas) {
    let pos: number;
    try {
      pos = ts.getPositionOfLineAndCharacter(sf, linea - 1, columna - 1);
    } catch {
      continue;
    }
    // La columna del error apunta a la propiedad; el objeto está a su izquierda.
    const antes = text.slice(Math.max(0, pos - 80), pos);
    const m = /([A-Za-z_$][\w$]*)\s*[.?![]?\s*$/.exec(antes.replace(/\.$/, ''));
    if (m) sospechosos.push({ nombre: m[1]!, pos });
  }
  if (!sospechosos.length) continue;

  const cortes: { pos: number; fin: number }[] = [];
  const visitar = (n: ts.Node): void => {
    if (ts.isParameter(n) && n.type && ts.isIdentifier(n.name) && INFERIDOS.has(n.type.getText())) {
      const nombre = n.name.text;
      // El error tiene que caer dentro de la función que declara el parámetro:
      // ahí es donde ese nombre significa lo que el compilador desmiente.
      const ambito = n.parent;
      const dentro = sospechosos.some(
        (sos) => sos.nombre === nombre && sos.pos >= ambito.pos && sos.pos <= ambito.end,
      );
      // Del final del nombre al final del tipo: se lleva también los dos puntos.
      if (dentro) {
        cortes.push({ pos: n.name.end, fin: n.type!.end });
        // Se anota para que el inferidor no vuelva a proponer lo mismo.
        draftees.add(keyParameter(route, nameOfFunction(n), nombre));
      }
    }
    ts.forEachChild(n, visitar);
  };
  visitar(sf);
  if (!cortes.length) continue;

  cortes.sort((a, b) => a.pos - b.pos);
  let out = '';
  let ultimo = 0;
  for (const c of cortes) {
    if (c.pos < ultimo) continue;
    out += text.slice(ultimo, c.pos);
    ultimo = c.fin;
  }
  out += text.slice(ultimo);

  const rev = ts.createSourceFile(route, out, ts.ScriptTarget.ESNext, true, ts.ScriptKind.TS);
  if ((rev as unknown as { parseDiagnostics: unknown[] }).parseDiagnostics?.length) {
    console.error(`  ! ${route}: la reversión rompería la sintaxis, se deja intacto`);
    continue;
  }
  writeFileSync(route, out, 'utf8');
  ficheros++;
  quitadas += cortes.length;
}

saveDraftees(draftees);
console.log(
  `anotaciones desmentidas retiradas: ${quitadas} en ${ficheros} ficheros`
  + ` (${draftees.size} parámetros en la lista de descartes)`,
);
