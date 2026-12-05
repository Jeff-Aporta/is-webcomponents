// @contexto INDICE.md · tests/componentes/README.md
// _css-compilado.ts — lectura del CSS COMPILADO (.tmp-scss/src/**) para los
// tests de componentes. No es un test (no termina en .test.ts).
//
// Sass emite los selectores de atributo sin comillas cuando el valor es un
// identificador (`:host([color="brand"])` → `:host([color=brand])`). Los tests
// afirman sobre lo observable (el CSS que llega al navegador), así que se
// normaliza a la forma canónica con comillas dobles antes de buscar; las dos
// formas son equivalentes para el motor CSS.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** `[attr=valor]` → `[attr="valor"]` (también `~=`, `|=`, `^=`, `$=`, `*=`). */
function normalizarCss(css: string): string {
  return css
    .replace(/\[\s*([\w-]+)\s*([~|^$*]?=)\s*'([^']*)'\s*\]/g, '[$1$2"$3"]')
    .replace(/\[\s*([\w-]+)\s*([~|^$*]?=)\s*(-?[A-Za-z_][\w-]*)\s*\]/g, '[$1$2"$3"]');
}

/** Lee `.tmp-scss/<rel>` (rel = ruta del .css bajo src/, p.ej. `src/components/actions/button.css`). */
export function leerCssCompilado(root: string, rel: string): string {
  return normalizarCss(readFileSync(join(root, '.tmp-scss', rel), 'utf8'));
}

