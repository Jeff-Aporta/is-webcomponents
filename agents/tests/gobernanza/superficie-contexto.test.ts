// @contexto INDICE.md · agents/tests/README.md
/**
 * Una superficie que pinta un fondo del tema calcula su letra desde ESE fondo (`@include superficie(...)`): con panda la página va
 * al juego contrario y quien solo hereda la letra acaba en blanco sobre blanco. Se mira el CSS compilado, regla por regla.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const root = join(import.meta.dirname ?? '.', '..', '..', '..');
const staging = join(root, '.tmp-scss', 'src');

/** Reglas sin contexto propio, con su motivo. Una excepción que ya no hace falta también falla. */
const EXCEPTIONS: Record<string, string> = {
  'components/helpers/popover.css :host .body': 'el :host del popover incluye papel y su letra ya sale de ese fondo',
  'components/helpers/offscreen-canvas.css :host .cv': 'es un lienzo: no lleva texto',
};

/** Las hojas compiladas. */
const sheets = readdirSync(staging, { recursive: true }).map(String).filter((name) => name.endsWith('.css'));

/** Las reglas de una hoja que pintan un fondo del tema y no dicen su contexto. */
function withoutContext(css: string): string[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /(^|[;\s])background(-color|-image)?:[^;]*var\(--iswc-(bg|bg-soft|bg-elev|code-bg)[,)]/.test(body!) && !body!.includes('--iswc-surface-bg:'))
    .map(([, selector]) => selector!.split(';').at(-1)!.replace(/\s+/g, ' ').trim());
}

test('superficie: toda regla que pinta un fondo del tema calcula su letra desde él', () => {
  assert.ok(sheets.length > 20, `solo hay ${sheets.length} hojas compiladas en ${staging}`);
  const found = sheets.flatMap((name) => withoutContext(readFileSync(join(staging, name), 'utf8')).map((selector) => name.split(sep).join('/') + ' ' + selector));
  assert.deepEqual(found.filter((rule) => !EXCEPTIONS[rule]), [], 'añade @include superficie(<fondo>) al abrir la regla');
  assert.deepEqual(Object.keys(EXCEPTIONS).filter((rule) => !found.includes(rule)), [], 'excepciones que ya no hacen falta');
});

test('superficie: el vigía ve una regla sin contexto y acepta la que lo trae', () => {
  assert.deepEqual(withoutContext('.a { background: var(--iswc-bg-elev); color: red; }'), ['.a']);
  assert.deepEqual(withoutContext('.b { --iswc-surface-bg: var(--iswc-bg-elev); background: var(--iswc-bg-elev); }'), []);
});

test('radios: ningún componente escribe a mano una esquina que el tema decide', () => {
  const raw = sheets.flatMap((name) => [...readFileSync(join(staging, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/border(?:-[a-z]+)*-radius:\s*([^;}]+)/g)]
    .filter(([, value]) => !value!.includes('var(') && !/^(0|50%|1em|999(px|em)|inherit)( |$)/.test(value!.trim()))
    .map(([declaration]) => `${name} ${declaration}`));
  assert.deepEqual(raw, []);
});

export default lista();
