// @contexto INDICE.md · tests/gobernanza/README.md
// tests/component-sources.test.ts
import { resolveSourceFiles, manifestToComponentsPath } from '../../src/utils/source-paths.js';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('gobernanza/component-sources', async () => {
  const failures: string[] = [];
  const check = (cond: boolean, msg: string): void => {
    if (!cond) failures.push(msg);
  };
  
  check(
    manifestToComponentsPath('../../components/actions/button.js') === 'components/actions/button.js',
    'manifestToComponentsPath debe normalizar ../../',
  );
  
  const files = resolveSourceFiles({
    tag: 'iswc-button',
    script: '../../components/actions/button.js',
    style: '../../components/actions/button.scss',
  });
  
  check(files.js?.repoPath === 'src/components/actions/button.ts', `js path: ${files.js?.repoPath}`);
  check(files.css?.repoPath === 'src/components/actions/button.scss', `css path: ${files.css?.repoPath}`);
  check(files.md?.repoPath === 'src/components/actions/button.md', `md path: ${files.md?.repoPath}`);
  
  const noStyle = resolveSourceFiles({
    tag: 'iswc-x',
    script: '../../components/isp/heading.js',
  });
  check(noStyle.css?.repoPath === 'src/components/isp/heading.scss', 'css inferido desde script');
  check(noStyle.md?.repoPath === 'src/components/isp/heading.md', 'md inferido desde script');
  
  if (failures.length) {
    console.error(`component-sources.test.ts: FAIL — ${failures.length}`);
    for (const f of failures) console.error(`  - ${f}`);
    const salida = 1;
    if (salida) throw new Error(`salida ${salida}`);
    return;
  }
  console.log('component-sources.test.ts: PASS');
});

export default lista();
