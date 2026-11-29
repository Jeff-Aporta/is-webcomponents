// @contexto INDICE.md · tests/componentes/README.md
// opciones-contrato.test.ts — el contrato de `<iswc-opciones>` y `<iswc-opcion>`: los cuatro archivos,
// el manifest, la superficie adaptativa, el backdrop, el scroll bloqueado y las fichas de eventos.
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const leer = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

const ts = leer('src/components/actions/opciones.ts');
const scss = leer('src/components/actions/opciones.scss');
const md = leer('src/components/actions/opciones.md');
const json = JSON.parse(leer('src/components/actions/opciones.json')) as {
  $schema: string;
  tag: string;
  category: string;
  events?: { name: string; detail: string; cancelable: boolean }[];
  sections: { id: string; title: string; blocks: { kind: string; controls?: unknown[] }[] }[];
};
const manifest = leer('src/manifest.ts');
const dialogTs = leer('src/components/layout/dialog.ts');
const drawerTs = leer('src/components/layout/drawer.ts');
const modalBase = leer('src/components/layout/utils/modal-base.ts');

test('iswc-opciones: los cuatro archivos y el manifest', () => {
  for (const f of [
    'src/components/actions/opciones.ts',
    'src/components/actions/opciones.scss',
    'src/components/actions/opciones.md',
    'src/components/actions/opciones.json',
    'src/components/actions/opcion.md',
    'src/components/actions/opcion.json',
  ]) {
    assert.ok(existsSync(join(ROOT, f)), `falta ${f}`);
  }
  assert.match(manifest, /\{ tag: 'iswc-opciones', title: '[^']+', category: 'actions', script: 'components\/actions\/opciones\.js', style: 'components\/actions\/opciones\.css', page: 'components\/actions\/opciones\.json' \}/);
  assert.match(manifest, /\{ tag: 'iswc-opcion', title: '[^']+', category: 'actions', script: 'components\/actions\/opciones\.js', style: 'components\/actions\/opciones\.css', page: 'components\/actions\/opcion\.json' \}/);
  assert.equal(json.$schema, 'iswc-preview/v1');
  assert.equal(json.tag, 'iswc-opciones');
  assert.equal(json.category, 'actions');
});

test('iswc-opciones: el playground tiene un bloque demo con controls', () => {
  const demos = json.sections.flatMap((s) => s.blocks).filter((b) => b.kind === 'demo');
  assert.ok(demos.length > 0, 'sin bloques demo');
  assert.ok(demos.every((d) => (d.controls?.length ?? 0) > 0), 'un demo sin controls');
});

test('iswc-opciones: la superficie es adaptativa (auto | dropdown | modal | drawer)', () => {
  assert.match(ts, /const MODOS = \['auto', 'dropdown', 'modal', 'drawer'\] as const;/);
  assert.match(ts, /@prop\(\{ enum: MODOS \}\) accessor modo: ModoOpciones = 'auto';/);
  // Estrecho -> hoja inferior; ancho -> desplegable si hay disparador, modal si no.
  assert.match(ts, /if \(this\.#medio\.matches\) modo = 'drawer';/);
  assert.match(ts, /modo = this\.#triggerEl \? 'dropdown' : 'modal';/);
  // Una confirmacion nunca se presenta como desplegable.
  assert.match(ts, /if \(modo === 'dropdown' && esConfirmacion\) modo = 'modal';/);
  // El corte de ancho (48rem) es el mismo que usa el drawer.
  assert.match(ts, /\(max-width: 47\.99rem\)/);
});

test('iswc-opciones: confirmar() devuelve Promise<boolean> y usa el modo adaptativo', () => {
  assert.match(ts, /export function confirmar\(opciones: OpcionesConfirmar = \{\}\): Promise<boolean>/);
  assert.match(ts, /static confirmar\(opciones: OpcionesConfirmar = \{\}\): Promise<boolean>/);
  assert.match(ts, /el\.modo = opciones\.modo \?\? 'auto';/);
  assert.match(ts, /terminar\(\(e as CustomEvent<\{ value\?: string \}>\)\.detail\?\.value === 'aceptar'\)/);
});

test('iswc-opciones: el evento de eleccion es iswc-elegir con { value }', () => {
  assert.match(ts, /this\.emit\('iswc-elegir', \{ value: valor \}\)/);
  const eventos = json.events ?? [];
  const elegir = eventos.find((e) => e.name === 'iswc-elegir');
  assert.ok(elegir, 'el .json no declara iswc-elegir');
  assert.equal(elegir.detail, '{ value: string }');
  assert.equal(elegir.cancelable, false);
  // La tabla del .md es la que genera la sonda de eventos.
  assert.match(md, /\n\| `iswc-elegir` \| `\{ value: string \}` \| no \|\n/);
});

test('iswc-opciones: el backdrop y el scroll del fondo', () => {
  assert.match(scss, /\.backdrop \{[^}]*@include velo\(/s);
  assert.match(scss, /--iswc-opciones-backdrop-color: var\(--iswc-backdrop-color/);
  assert.match(scss, /--iswc-opciones-backdrop-blur: var\(--iswc-backdrop-blur/);
  // El drawer (hoja inferior) lleva asa; el modal, no.
  assert.match(scss, /\.handle \{/);
  assert.match(ts, /@prop\(\{ type: 'bool' \}\) accessor noBackdrop = false;/);
  assert.match(ts, /this\.#bloquearScroll\(true\);/);
  // data-state management igual que ModalBase (opening, open, closing)
  assert.match(ts, /this\.dataset\.state = 'opening';/);
  assert.match(ts, /this\.dataset\.state = 'open';/);
  assert.match(ts, /this\.dataset\.state = 'closing';/);
  assert.match(ts, /delete this\.dataset\.state;/);
});

test('iswc-opciones: host oculto en modal/drawer sin data-state', () => {
  assert.match(scss, /:host\(:is\(\[data-modo=\"modal\"\]\, \[data-modo=\"drawer\"\]\)\)\s*\{[^}]*visibility:\s*hidden/s);
  assert.match(scss, /:host\(:is\(\[data-modo=\"modal\"\]\, \[data-modo=\"drawer\"\]\)\)\[data-state\]\s*\{[^}]*visibility:\s*visible/s);
});

test('iswc-opciones: las opciones tactiles miden al menos 2.75em', () => {
  assert.match(scss, /--iswc-opciones-option-height: 2\.75em;/);
  assert.match(scss, /min-block-size: var\(--iswc-opciones-option-height\);/);
});

test('iswc-opciones: la ficha tiene las secciones obligatorias', () => {
  for (const s of [
    'Propósito',
    'Cuándo usarlo',
    'Cuándo no usarlo',
    'Importación',
    'Ejemplo mínimo',
    'API',
    'Comportamiento',
    'Accesibilidad',
    'Reglas para LLM',
  ]) {
    assert.ok(md.includes(`## ${s}`), `falta la sección «${s}»`);
  }
  assert.match(md, /```html/);
});

test('drawer y dialog: el velo está siempre y `no-backdrop` es la única forma de quitarlo', () => {
  assert.match(modalBase, /'no-backdrop'/);
  assert.match(modalBase, /get noBackdrop\(\): boolean/);
  assert.match(modalBase, /if \(this\.noBackdrop\) return false;/);
  assert.match(leer('src/components/layout/drawer.scss'), /:host\(\[no-backdrop\]\) \.backdrop \{ display: none; \}/);
  assert.match(leer('src/components/layout/dialog.scss'), /:host\(\[no-backdrop\]\) \.backdrop \{ display: none; \}/);
  // El scroll del fondo bloqueado lo comparten los dos modales.
  assert.match(dialogTs, /bloquearScroll\(true\)/);
  assert.match(dialogTs, /this\.#bloquearScroll\(false\);/);
  assert.match(drawerTs, /bloquearScroll\(bloquear\)/);
});

console.log('opciones-contrato.test.ts: PASS — contrato de iswc-opciones/iswc-opcion + velo de drawer y dialog');

export default lista();
