// @contexto INDICE.md · tests/componentes/README.md
// tests/browser-native-apis.test.ts
//
// Las APIs nativas del navegador viven en tags concretos (o en el form que ya
// las cubre). Este test evita que se “documenten” y desaparezcan del JS.
//
// Uso: node tests/browser-native-apis.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('componentes/browser-native-apis', async () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const src = (...p) => readFileSync(join(root, 'src', 'components', ...p), 'utf8');
  
  const checks = [
    ['forms/color-picker.ts', ['EyeDropper', 'sRGBHex']],
    ['actions/utils/web-share.ts', ['navigator.share', 'AbortError']],
    ['actions/share-button.ts', ['sharePayload', 'share-title']],
    ['forms/utils/input-tokens.ts', ['OTPCredential', "transport: ['sms']"]],
    ['forms/input.ts', ['listenWebOtp', 'iswc-otp']],
    ['forms/pin-input.ts', ['listenWebOtp', 'one-time-code']],
    ['helpers/wake-lock.ts', ["wakeLock.request('screen')", 'visibilitychange']],
    ['helpers/offscreen-canvas.ts', ['transferControlToOffscreen', 'new Worker']],
  ];
  
  const failures = [];
  for (const [file, needles] of checks) {
    const text = src(...file.split('/'));
    for (const n of needles) {
      if (!text.includes(n)) failures.push(`${file}: falta "${n}"`);
    }
  }
  
  // `media/media-recorder.ts` y `media/image-editor.ts` ya NO estan en el kit (protocolo 17: se movieron a la
  // LIB `iswc-medios`); sus guardas viajan con el componente.
  
  assert.equal(failures.length, 0, failures.join('\n'));
  console.log(`browser-native-apis.test.ts: PASS — ${checks.length} módulos`);
});

export default lista();
