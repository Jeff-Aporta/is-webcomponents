// @contexto INDICE.md · tests/componentes/README.md
// token-vocabulary.test.ts — el kit habla UN solo vocabulario de color.
//
// Nace de un fallo que costo caro y que no dio ni un error: un refactor renombro la
// escala de color de numerica a relativa
//
//     --iswc-color-danger-600  ->  --iswc-color-danger-strong
//     --iswc-color-danger-50   ->  --iswc-color-danger-paler
//
// y un rebase lo dejo a medias: `styles/is-base.css` y `styles/palettes.css` quedaron
// con los nombres nuevos y 48 CSS de componente con los viejos.
//
// NADA fallo. Ni el build, ni el navegador, ni la vista. Porque cada componente trae
// en su `:host` un bloque de fallbacks con los hex numerados, asi que al no encontrar
// `--iswc-color-danger-600` en el tema, resolvia contra su propia copia y seguia
// pintando. El sintoma real era mudo: `color="danger"` se quedaba en el rojo viejo y
// **cambiar de paleta dejaba de afectar al componente**. Eso se ve mirando, no
// ejecutando, y solo si sabes que tienes que mirar.
//
// La invariante que lo cierra: todo `--iswc-color-*` que un componente CONSUME tiene que
// estar definido por la capa de tema. Si no lo esta, o el token murio o el componente
// se quedo hablando el idioma antiguo — en ambos casos el tema ya no manda.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEMA = ['is-base.css', 'palettes.css'].map(f => join(root, '.tmp-scss', 'src', 'styles', f));
const COMPONENTES = join(root, '.tmp-scss', 'src', 'components');

const cssBajo = (dir: string): string[] => readdirSync(dir).flatMap((n: string): string[] => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return cssBajo(p);
  return n.endsWith('.css') ? [p] : [];
});

/** Nombres que un CSS DEFINE: `--iswc-color-x: …` al principio de declaracion. */
const definidos = (txt: string): string[] =>
  [...txt.matchAll(/(--iswc-color-[\w-]+)\s*:/g)].map(m => m[1]);

/** Nombres que un CSS CONSUME: `var(--iswc-color-x …)`. */
const consumidos = (txt: string): string[] =>
  [...txt.matchAll(/var\(\s*(--iswc-color-[\w-]+)/g)].map(m => m[1]);

const tema = new Set(TEMA.flatMap(f => definidos(readFileSync(f, 'utf8'))));

test('la capa de tema define algun --iswc-color-*', () => {
  // Red de seguridad del propio test: si un move de carpetas deja los paths
  // apuntando a la nada, `tema` sale vacio y las demas comprobaciones pasarian
  // triunfalmente sin haber mirado nada.
  assert.ok(tema.size > 0, `no encontre tokens en ${TEMA.join(', ')} — ¿cambiaron de sitio?`);
});

test('ningun componente consume un --iswc-color-* que el tema no defina', () => {
  const huerfanos = new Map<string, string[]>();          // token -> [archivos]
  for (const f of cssBajo(COMPONENTES)) {
    for (const tk of new Set(consumidos(readFileSync(f, 'utf8')))) {
      if (tema.has(tk)) continue;
      const lista = huerfanos.get(tk) ?? [];
      lista.push(relative(root, f));
      huerfanos.set(tk, lista);
    }
  }
  if (huerfanos.size === 0) return;

  const detalle = [...huerfanos.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 12)
    .map(([tk, fs]) => `  ${tk}  (${fs.length} archivos, p.ej. ${fs[0]})`)
    .join('\n');
  assert.fail(
    `${huerfanos.size} tokens de color que ningun archivo de tema define.\n` +
    `El componente cae a su fallback de :host y el tema deja de alcanzarlo — sin ` +
    `error visible.\n${detalle}`,
  );
});

test('el vocabulario de color no mezcla escala numerica con modificadores', () => {
  // Las dos convenciones a la vez significan refactor a medias. Da igual cual gane;
  // lo que no puede es haber dos.
  const num = [...tema].filter(t => /^--iswc-color-[a-z]+-\d+$/.test(t));
  const rel = [...tema].filter(t => /-(paler|pale|strong|stronger|strongest)$/.test(t));
  assert.ok(
    num.length === 0 || rel.length === 0,
    `la capa de tema define ${num.length} tokens numerados y ${rel.length} relativos ` +
    `a la vez: ${num.slice(0, 3).join(', ')} vs ${rel.slice(0, 3).join(', ')}`,
  );
});

export default lista();
