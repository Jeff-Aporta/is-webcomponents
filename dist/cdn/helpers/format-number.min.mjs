/*!
 * ISWC - docs (LLM)
 * component-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-number.md
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * component: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/format-number.md
 * category: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * kit: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * loader: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * blob: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/components/helpers/format-number.js
 */
import{i as l}from"../_chunks/chunk-ISL43DTZ.mjs";import"../_chunks/chunk-ABB7QZ5I.mjs";import{l as n}from"../_chunks/chunk-ZXJ4BNXC.mjs";import"../_chunks/chunk-ZDW54QUG.mjs";import"../_chunks/chunk-BA4QHCA4.mjs";import{f as i}from"../_chunks/chunk-7FKORVLD.mjs";var s='@charset "UTF-8";:host{display:inline}:host .number{display:inline;font-variant-numeric:tabular-nums}';var a=["value","type","currency","locale","minimum-fraction-digits","maximum-fraction-digits","minimum-integer-digits","pad-start","pad-length"],t=class extends l("number"){get value(){let e=this.getAttribute("value");if(e==null||e==="")return null;let r=parseFloat(e);return Number.isFinite(r)?r:null}set value(e){e==null||e===""?this.removeAttribute("value"):this.setAttribute("value",String(e))}};i(t,"tag","iswc-format-number"),i(t,"css",s),i(t,"observed",[...a]);n(t,"IswcFormatNumber");
