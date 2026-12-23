// @contexto INDICE.md · demos/README.md
/**
 * _plugin.js — los demos de datos NO son del kit: los componentes `iswdt-*` los publica la LIB
 * `iswc-data-kit` y se cargan como PLUGIN (por tag, con el REGISTRO del kit).
 *
 * La implementacion es UNA (en `demos/_plugin.js`): aqui solo se re-exporta con el nombre que usan
 * estas demos.
 */
export { loadExternalPlugin as loadData } from '../_plugin.js';
