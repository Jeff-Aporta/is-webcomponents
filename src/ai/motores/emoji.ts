// @contexto INDICE.md · src/ai/README.md
/** emoji.ts — motor de la herramienta `emoji`. El modelo se entrenó en inglés: el español pasa antes por el traductor. */
import { Emojifier } from 'runonweb/emoji';
import { Translator } from 'runonweb/translate';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new Emojifier({ onProgress: alProgreso });
  const t = new Translator({ from: 'es', to: 'en', onProgress: alProgreso });
  await Promise.all([m.load(), t.load()]);
  return {
    async ejecutar(e) {
      const { text } = await t.translate(e as string);
      return { text: (await m.emojify(text)).text };
    },
    liberar() {
      m.dispose();
      t.dispose();
    },
  };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
