// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián: controles de demos alineados al API del CE
 * (shape vs pill, enums VALID_*, options).
 *
 * Fuente: `node agents/scripts/sondas/preview-controls.mjs` (sin --fix).
 */
import { assertEquals } from 'jsr:@std/assert@1';
import { dirname, fromFileUrl, join } from 'jsr:@std/path@1';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);


const root = join(dirname(fromFileUrl(import.meta.url)), '../../..');

denoTest('preview controls: auditoría homogénea sin hallazgos', async () => {
  const script = join(root, 'agents/scripts/sondas/preview-controls.mjs');
  const cmd = new Deno.Command('node', {
    args: [script],
    cwd: root,
    stdout: 'piped',
    stderr: 'piped',
  });
  const { code, stdout, stderr } = await cmd.output();
  const out = new TextDecoder().decode(stdout);
  const err = new TextDecoder().decode(stderr);
  assertEquals(code, 0, err || out);
  const report = JSON.parse(out);
  assertEquals(report.total, 0, JSON.stringify(report.findings?.slice(0, 20), null, 2));
});

export default lista();
