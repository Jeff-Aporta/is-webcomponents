// @contexto INDICE.md · agents/tests/README.md
/**
 * catalogo-ecosistema.test.ts — el CATÁLOGO DEL ECOSISTEMA (skill iswc-base) no envejece.
 *
 * El QUÉ que se exige (sin red):
 *   E1 todo tag publicado (los `tags`/`modulos` del registro, copiados del `plugin.json` de cada repo) está en el catálogo;
 *   E2 el catálogo no trae SHA viejos: cada repo y cada componente llevan el SHA fijado en el registro (el núcleo, el PIN);
 *   E3 cada componente trae tag, repo, prefijo, SHA de 40 hex, resumen y el bloque de carga como plugin
 *      (`<script type="application/json" data-iswc-plugin>{usuario, repo, sha, tipo}</script>`) con ese mismo SHA;
 *   E4 ningún tag está en dos repos;
 *   E5 `ecosistema.md` sale de `ecosistema.json` (nadie lo editó a mano);
 *   E6 la skill `iswc-base` (SKILL.md) y el `AGENTS.md` del kit enlazan el catálogo y escriben la regla de reuso por plugin.
 *
 * Con red (`ISWC_GUARDIAN_RED=1`): E7 los tags del `plugin.json` de cada repo, al SHA fijado, están todos en el catálogo.
 * Arreglo de cualquier fallo: `deno task catalogo:ecosistema` (o `deno task pin-update` para subir los pines al HEAD).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import {
  aMarkdown, bloqueCarga, leerArchivoRemoto, leerRegistro, problemas, rutaDe, SALIDA_JSON, SALIDA_MD, type Catalogo,
} from '../../scripts/catalogo-ecosistema.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });
const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const catalogo = (): Catalogo => JSON.parse(readFileSync(SALIDA_JSON, 'utf8'));

test('gobernanza/catalogo-ecosistema: E1+E2 todo tag publicado esta y ningun SHA es viejo', () => {
  const p = problemas(catalogo()).filter((x) => !x.startsWith('ecosistema.md'));
  assert.deepEqual(p, [], `catálogo desactualizado (deno task catalogo:ecosistema):\n  ${p.join('\n  ')}`);
});

test('gobernanza/catalogo-ecosistema: E3 cada componente trae sus datos y su bloque de carga', () => {
  const c = catalogo();
  for (const x of c.componentes) {
    const r = c.repos.find((y) => y.repo === x.repo)!;
    assert.ok(r, `${x.tag}: su repo está en el catálogo`);
    assert.ok(x.tag.startsWith(x.prefijo) || r.app === 'iswc-ui-kit' || r.app === 'iswc-data-kit', `${x.tag}: empieza por el prefijo ${x.prefijo} (o es un iswc-* de un kit)`);
    assert.match(x.sha, /^[0-9a-f]{40}$/, `${x.tag}: SHA de 40 hex`);
    assert.equal(x.carga, bloqueCarga(x.repo, x.sha, r.ruta, r.nucleo), `${x.tag}: bloque de carga del plugin`);
    if (!r.nucleo) {
      const j = JSON.parse(/data-iswc-plugin>(.*)<\/script>$/.exec(x.carga)![1]);
      assert.deepEqual(Object.keys(j).filter((k) => k !== 'ruta'), ['usuario', 'repo', 'sha', 'tipo'], `${x.tag}: {usuario, repo, sha, tipo}`);
      assert.equal(`${j.usuario}/${j.repo}`, x.repo);
      assert.equal(j.sha, x.sha);
    }
  }
  const sinResumen = c.componentes.filter((x) => x.ficha && !x.resumen).map((x) => x.tag);
  assert.ok(sinResumen.length <= c.componentes.length / 10, `demasiadas fichas sin resumen de una línea: ${sinResumen.slice(0, 20).join(', ')}`);
});

test('gobernanza/catalogo-ecosistema: E4 ningun tag esta en dos repos', () => {
  const visto = new Map<string, string>();
  for (const x of catalogo().componentes) {
    assert.ok(!visto.has(x.tag), `el tag ${x.tag} está en ${visto.get(x.tag)} y en ${x.repo}`);
    visto.set(x.tag, x.repo);
  }
});

test('gobernanza/catalogo-ecosistema: E5 ecosistema.md sale de ecosistema.json', () => {
  assert.equal(readFileSync(SALIDA_MD, 'utf8').replaceAll('\r\n', '\n'), aMarkdown(catalogo()) + '\n', 'ecosistema.md se editó a mano o quedó atrás: deno task catalogo:ecosistema');
});

test('gobernanza/catalogo-ecosistema: E6 la skill y AGENTS.md enlazan el catalogo y escriben la regla', () => {
  const docs: Record<string, string> = {
    'agents/skills/iswc-base/SKILL.md': readFileSync(join(RAIZ, 'agents', 'skills', 'iswc-base', 'SKILL.md'), 'utf8'),
    'AGENTS.md': readFileSync(join(RAIZ, 'AGENTS.md'), 'utf8'),
  };
  for (const [nombre, txt] of Object.entries(docs)) {
    assert.match(txt, /references\/ecosistema\.md/, `${nombre}: enlaza references/ecosistema.md`);
    assert.match(txt, /<!-- catalogo-ecosistema:inicio -->[\s\S]*plugin[\s\S]*SHA[\s\S]*<!-- catalogo-ecosistema:fin -->/, `${nombre}: trae la regla de reuso por plugin con SHA fijado`);
  }
});

if (Deno.env.get('ISWC_GUARDIAN_RED') === '1') {
  test('gobernanza/catalogo-ecosistema: E7 (red) los tags del plugin.json de cada repo al SHA fijado estan en el catalogo', async () => {
    const c = catalogo();
    for (const p of leerRegistro().plugins) {
      const txt = await leerArchivoRemoto(p.repo, p.sha, `${rutaDe(p)}plugin.json`);
      if (!txt) continue;
      const m = JSON.parse(txt) as { tags?: Record<string, unknown> | string[] };
      const tags = Array.isArray(m.tags) ? m.tags : Object.keys(m.tags ?? {});
      const r = c.repos.find((x) => x.repo === p.repo)!;
      const faltan = tags.filter((t) => !r.tags.includes(t));
      assert.deepEqual(faltan, [], `${p.app}@${p.sha.slice(0, 7)}: tags publicados fuera del catálogo`);
    }
  });
}

export default lista();
