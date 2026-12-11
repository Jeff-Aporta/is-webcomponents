// @contexto INDICE.md · tests/gobernanza/README.md
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

/**
 * Un doble de elemento: el repo no trae DOM, asi que la prueba construye el objeto que
 * `ensureDefaultColor` necesita. La guarda lo estrecha a `Element` (sin forzar el tipo).
 */
function esElemento(v: unknown): v is HTMLElement {
  return typeof v === 'object' && v !== null;
}

/** El doble, ya visto como elemento (la API de `attrs.ts` pide un `Element`). */
function comoElemento(v: unknown): HTMLElement {
  if (!esElemento(v)) throw new Error('el doble de elemento no es un objeto');
  return v;
}


const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(dirname(here));

/* El "default brand" es la convención de esta app: cuando un componente
   tiene atributo `color`, el default debe ser 'brand' (color de marca),
   NO 'neutral'. Esto es por consistencia visual — neutral queda como
   opción para "informativo neutro" pero NO como el primer render que ve
   el usuario. Esta regla se aplica a todos los componentes con color:
   button, tag, callout, toast-item, badge. */

/**
 * Los componentes con atributo `color` que quedan en el NÚCLEO. Los que había en actions/,
 * feedback/ y layout/ se fueron a la LIB `iswc-ui` (protocolo 17): su regla la vigila la LIB.
 * Aquí se busca por código (no por lista fija): si un componente del núcleo declara `color`,
 * la regla del default brand le aplica igual.
 */
function componentesConColor(): string[] {
  const salida: string[] = [];
  for (const cat of readdirSync(join(root, 'src', 'components'), { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    for (const f of readdirSync(join(root, 'src', 'components', cat.name))) {
      if (!f.endsWith('.ts')) continue;
      const src = readFileSync(join(root, 'src', 'components', cat.name, f), 'utf8');
      // Solo cuenta como «componente con color» el que GESTIONA el default de color
      // (el helper `ensureDefaultColor(this)`): un 'color' de ejemplo en un comentario
      // o en un JSON no es un atributo del componente.
      if (/ensureDefaultColor\(\s*this/.test(src)) salida.push(`src/components/${cat.name}/${f}`);
    }
  }
  return salida;
}

test('Todos los componentes con color tienen default="brand" (no "neutral")', () => {
  for (const file of componentesConColor()) {
    const expected = 'brand';
    const src = readFileSync(join(root, file), 'utf8');
    // Busca patrón "setAttribute('color', 'XXX')" o "|| 'XXX'"
    const setAttr = new RegExp(
      `setAttribute\\(\\s*['"]color['"]\\s*,\\s*['"](${expected})['"]\\s*\\)`,
    ).test(src);
    const fallback = new RegExp(
      `getAttribute\\(\\s*['"]color['"]\\s*\\)\\s*\\|\\|\\s*['"](${expected})['"]`,
    ).test(src);
    // Forma actual: el helper compartido `ensureDefaultColor(this[, DEFAULT_INTENT])`
    // de core/attrs (su comportamiento se afirma en el caso «ensureDefaultColor…»).
    const helper = /ensureDefaultColor\(\s*this\s*(?:,\s*(?:DEFAULT_INTENT|['"]brand['"])\s*)?\)/.test(src);
    assert.ok(
      setAttr || fallback || helper,
      `${file} debe setear color='${expected}' cuando no se proporciona el atributo`,
    );
    // NO debe haber fallback 'neutral' en connectedCallback.
    // (es OK que attributeChangedCallback revierta a 'neutral' como red
    // de seguridad para valores inválidos).
    // Buscamos el patrón solo dentro del bloque connectedCallback { ... }.
    const ccb = src.match(/connectedCallback\s*\(\s*\)\s*\{([\s\S]*?)\n\s*\}/);
    const ccbBlock = ccb ? ccb[1] : '';
    if (ccbBlock) {
      const wrongInCCB = /setAttribute\(\s*['"]color['"]\s*,\s*['"]neutral['"]/.test(ccbBlock);
      const wrongFallbackInCCB = /getAttribute\(\s*['"]color['"]\s*\)\s*\|\|\s*['"]neutral['"]/.test(ccbBlock);
      assert.ok(
        !wrongInCCB && !wrongFallbackInCCB,
        `${file} connectedCallback() NO debe tener color='neutral' como default (regla: brand por defecto)`,
      );
    }
  }
});

test('ensureDefaultColor: sin atributo pone DEFAULT_INTENT (brand); con atributo válido no lo toca', async () => {
  const { DEFAULT_INTENT, ensureDefaultColor } = await import('../../src/core/attrs.ts');
  assert.equal(DEFAULT_INTENT, 'brand');
  const fake = (attrs: Record<string, string>) => ({
    hasAttribute: (n: string) => n in attrs,
    getAttribute: (n: string) => attrs[n] ?? null,
    setAttribute: (n: string, v: string) => { attrs[n] = v; },
    attrs,
  });
  const vacio = fake({});
  assert.equal(ensureDefaultColor(comoElemento(vacio)), 'brand');
  assert.equal(vacio.attrs.color, 'brand');
  const danger = fake({ color: 'danger' });
  ensureDefaultColor(comoElemento(danger));
  assert.equal(danger.attrs.color, 'danger');
});

test('Documentación (.md) refleja default brand en componentes migrados', () => {
  for (const file of componentesConColor()) {
    const mdPath = file.replace(/\.(ts|js)$/, '.md');
    if (!existsSync(join(root, mdPath))) continue;
    const md = readFileSync(join(root, mdPath), 'utf8');
    // El doc-block del .md debe mencionar "default brand" o "(default: brand)"
    const ok = /default[\s:]*['"]?brand/.test(md) || /\(default: brand\)/.test(md);
    assert.ok(ok, `${mdPath} debe documentar default brand en su doc-block`);
    // Y NO debe mencionar "default neutral" como default
    const wrong = /color\s+brand\s*\|\s*neutral[^\n]*\(default\s+neutral\)/.test(md) ||
                  /color\s+brand\s*\|\s*neutral[^\n]*\(default:\s*neutral\)/.test(md);
    assert.ok(!wrong, `${mdPath} NO debe seguir diciendo "default neutral"`);
  }
});

export default lista();
