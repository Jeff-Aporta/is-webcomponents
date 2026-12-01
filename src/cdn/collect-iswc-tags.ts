// @contexto INDICE.md · src/cdn/loader.md
/** Tags `is-*` en markup o JSON de preview. Sin DOM. */

export const GALLERY_CHROME_TAGS = [
  'iswc-dropdown',
  'iswc-copy-button',
  'iswc-code',
  'iswc-icon',
  'iswc-button',
  'iswc-cdn-snippet',
  'iswc-md-editor',
  'iswc-format-bytes',
  'iswc-tooltip',
  'iswc-dialog',
  'iswc-switch',
  'iswc-tab-group',
  // Playground de attrs (render.ts monta <iswc-playground> si el JSON
  // trae target+controls; no aparece en el HTML del demo → hay que pedirlo).
  'iswc-playground',
  'iswc-preview-controls',
  'iswc-select',
  'iswc-option',
  'iswc-input',
  'iswc-details',
];

export function collectIsTags(...chunks: unknown[]) {
  const set = new Set<string>();
  for (const chunk of chunks) {
    if (chunk == null) continue;
    const text = typeof chunk === 'string' ? chunk : JSON.stringify(chunk);
    for (const m of text.matchAll(/<(iswc-[a-z0-9-]+)/gi)) {
      set.add(m[1]!.toLowerCase());
    }
  }
  return [...set].sort();
}

/**
 * Tags de CUALQUIER custom element (`<prefijo-nombre>`), no solo `iswc-*`.
 *
 * Una app registra sus tags con `registerApp` (`<prefijo>-*`: `iswd-`, `paty-`…), y sus demos
 * los citan en el markup del bloque `demo`. Si la galería compartida solo recogiera `iswc-*`, el
 * componente de la app se quedaría sin definir en la demo. Por eso el navegador de demos pide
 * los dos: los del kit (chrome) y los de la app (propios), sea cual sea su prefijo.
 *
 * No es DOM: mira el texto (markup o JSON serializado) y devuelve los tags que encuentra.
 */
export function collectCustomTags(...chunks: unknown[]) {
  const set = new Set<string>();
  for (const chunk of chunks) {
    if (chunk == null) continue;
    const text = typeof chunk === 'string' ? chunk : JSON.stringify(chunk);
    // `<prefijo-nombre` seguido de espacio, `>` o `/`: evita capturar texto suelto o atributos.
    for (const m of text.matchAll(/<([a-z][a-z0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*)(?=[\s/>])/gi)) {
      set.add(m[1]!.toLowerCase());
    }
  }
  return [...set].sort();
}
