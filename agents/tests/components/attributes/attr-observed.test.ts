// @contexto INDICE.md · agents/tests/README.md
// tests/attr-observed.test.ts
//
// `customElements.define` congela `observedAttributes` en ese instante. Desde F8 los atributos declarados por campo
// salen de `@prop` (core/iswc-reactive.ts), que los guarda en `Clase[Symbol.metadata]` al evaluar la clase: el getter
// estático `observedAttributes` de `IswcReactive` ya los ve en el `define`, sin cola ni `new Clase()` (Illegal
// constructor antes del define). Los antiguos `@attrBool/@attrStr/@attrEnum/@attrNum` se borraron al migrar
// `iswc-dropdown`, su único usuario. La parte de runtime (herencia, enum, num, bool) la cubre `navegador/core-f8`.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'what' });

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(dirname(dirname(here)));
const leer = (r: string) => readFileSync(join(root, r), 'utf8');

test('IswcReactive suma los @prop a observedAttributes desde los metadatos de la clase', () => {
  const src = leer('src/core/base/iswc-reactive.ts');
  assert.ok(/static override get observedAttributes\(\)[\s\S]{0,200}definiciones\(this\)/.test(src), 'observedAttributes debe unir definiciones(this)');
  assert.ok(/Symbol\.metadata/.test(src), 'los @prop viven en Symbol.metadata (sin cola global)');
});

test('el molde ya no tiene cola de @attr* (borrados en F8)', () => {
  const attrs = leer('src/core/dom/attrs.ts');
  const molde = leer('src/core/base/iswc-element.ts');
  for (const n of ['attrBool', 'attrStr', 'attrEnum', 'attrNum', 'materializarAtributos', 'atributosDeclarados']) {
    assert.ok(!new RegExp(`export function ${n}\\b`).test(attrs), `${n} debió borrarse de attrs.ts`);
    assert.ok(!new RegExp(`\\b${n}\\b`).test(molde), `iswc-element.ts no debe usar ${n}`);
  }
});

// El caso de `iswc-dropdown` (que declaraba `open`/`placement`/`distance`/`skidding` con `@prop`
// sobre `IswcReactive`) se fue con el dominio `actions` a la LIB `iswc-ui`: allí lo vigila su
// guardián. En el núcleo no queda ningún componente con `@prop` (el molde vive en `core/`).

export default list();
