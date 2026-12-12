/*!
 * ISWC - docs (LLM)
 * component-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-bytes.md
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * component: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-bytes.md
 * category: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * kit: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * loader: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * blob: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/components/helpers/format-bytes.js
 */
import{i as o}from"../_chunks/chunk-3QXFRMT4.mjs";import"../_chunks/chunk-ABB7QZ5I.mjs";import{l as a}from"../_chunks/chunk-VKP2BYDE.mjs";import"../_chunks/chunk-ZDW54QUG.mjs";import"../_chunks/chunk-BA4QHCA4.mjs";import{f as i}from"../_chunks/chunk-7FKORVLD.mjs";var n='@charset "UTF-8";:host{display:inline}:host .bytes{display:inline;font-variant-numeric:tabular-nums}';var l=["value","unit","display","locale","autofit"],t=class extends o("bytes"){get value(){let e=this.getAttribute("value");if(e==null||e==="")return null;let r=parseFloat(e);return Number.isFinite(r)?r:null}get autofit(){return this.hasAttribute("autofit")}set autofit(e){this.toggleAttribute("autofit",!!e)}};i(t,"tag","iswc-format-bytes"),i(t,"css",n),i(t,"observed",[...l]);a(t,"IswcFormatBytes");
