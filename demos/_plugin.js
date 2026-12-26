// @contexto INDICE.md · demos/README.md
/**
 * _plugin.js — los componentes que ya NO son del kit (interfaz, datos, diagramas) los publican las LIBs
 * (plugins) y se cargan por su TAG: el loader los enruta con el REGISTRO del kit
 * (`agents/scripts/plugins.json` -> `dist/cdn/plugins.json`), que dice de que repo y SHA sale cada tag.
 *
 * El SHA del plugin NO vive aqui: vive en el REGISTRO del kit, que es lo que usa `iswcLoader.load(tag)`.
 * Una sola fuente de verdad: si el SHA cambia, se sube el registro y las demos lo siguen.
 *
 * Esta es la implementacion UNICA: las demos de diagramas y de datos re-exportan estas funciones.
 */
import { iswcLoader as L } from '../dist/cdn/core/loader.min.mjs';

/**
 * Carga los tags de un plugin (por tag) y, si toca, pinta el aviso de donde salen.
 *
 * @param {string[]} tags  tags que publica el plugin.
 * @param {{ aviso?: boolean }} [opciones]  `aviso: false` para el chrome de la pagina (el pie), que no ensucia
 *   la demo con el aviso de origen.
 * @returns {Promise<object|null>}  la info del plugin en el registro.
 */
export async function cargarPlugin(tags, opciones = {}) {
  const { aviso = true } = opciones;
  const pedidos = [...new Set([...tags, 'iswc-callout'])];
  for (const tag of pedidos) await L.load(tag);
  // El origen es el del tag de la demo, no el del aviso (`iswc-callout`), que puede venir de otro plugin.
  const info = [...L.getPlugins()].find((p) => p.tags.some((t) => tags.includes(t)));
  if (!aviso || !info) return info ?? null;
  const avisoEl = document.createElement('iswc-callout');
  avisoEl.setAttribute('color', 'info');
  avisoEl.setAttribute('data-plugin-origen', '');
  avisoEl.style.margin = '0.5em';
  const repoUrl = `https://github.com/${info.repo}`;
  avisoEl.innerHTML = `<strong>Plugin</strong> · ${pedidos.map((t) => `<code>&lt;${t}&gt;</code>`).join(' ')} no son del kit: vienen del repo `
    + `<a href="${repoUrl}" target="_blank" rel="noopener">${info.repo}</a> en el commit `
    + `<a href="${repoUrl}/tree/${info.sha}" target="_blank" rel="noopener"><code>${info.sha.slice(0, 8)}</code></a> `
    + `(prefijo <code>${info.prefijo}</code>, <code>load</code>). `
    + `<a href="https://jeff-aporta.github.io/${info.repo.split('/')[1]}/view/demo/" target="_blank" rel="noopener">Galería del plugin</a>.`;
  const cuerpo = document.body;
  cuerpo.insertBefore(avisoEl, cuerpo.firstChild);
  return info;
}

/**
 * Interfaz: los tags `iswc-*` que publica el plugin `iswc-ui-kit`.
 *
 * @param {string[]} tags  tags `iswc-*` que publica el plugin.
 * @param {{ aviso?: boolean }} [opciones]  `aviso: false` para el chrome de la pagina (el pie).
 */
export const cargarUI = (tags, opciones = {}) => cargarPlugin(tags, opciones);
