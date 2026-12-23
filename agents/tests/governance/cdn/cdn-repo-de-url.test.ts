// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián WHAT: el loader pide sus piezas al MISMO repo desde el que se sirve (jsDelivr, githack o
 * Pages), con su nombre actual o el anterior. Un nombre fijo que aún no existe en GitHub daba 404 en
 * todos los componentes del consumidor.
 */
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { repoOfUrl } from '../../../../src/core/app/cdn-ref.ts';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';
import { denoTestWith } from '../../_shared/deno-test.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const denoTest = denoTestWith(test);


denoTest('cdn: R1 dueño/repo desde jsDelivr, githack y Pages; null fuera de ellos', () => {
  assertEquals(repoOfUrl('https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@abc123/dist/cdn/core/loader.min.mjs'), 'Jeff-Aporta/is-webcomponents');
  assertEquals(repoOfUrl('https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-base@abc123/dist/cdn/core/loader.min.mjs'), 'Jeff-Aporta/iswc-base');
  assertEquals(repoOfUrl('https://raw.githack.com/Jeff-Aporta/is-webcomponents/abc123/dist/cdn/core/loader.min.mjs'), 'Jeff-Aporta/is-webcomponents');
  assertEquals(repoOfUrl('https://jeff-aporta.github.io/is-webcomponents/dist/cdn/core/loader.min.mjs'), 'jeff-aporta/is-webcomponents');
  assertEquals(repoOfUrl('http://localhost:8391/dist/cdn/core/loader.min.mjs'), null);
});

export default list();
