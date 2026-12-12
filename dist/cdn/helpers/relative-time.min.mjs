/*!
 * ISWC - docs (LLM)
 * component-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/relative-time.md
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * component: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/relative-time.md
 * category: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * kit: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * loader: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * blob: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/components/helpers/relative-time.js
 */
import{i}from"../_chunks/chunk-KIMHNCLO.mjs";import"../_chunks/chunk-ABB7QZ5I.mjs";import{l as s}from"../_chunks/chunk-7GSMBIKG.mjs";import"../_chunks/chunk-ZDW54QUG.mjs";import"../_chunks/chunk-BA4QHCA4.mjs";import{f as r}from"../_chunks/chunk-7FKORVLD.mjs";var o='@charset "UTF-8";:host{display:inline}:host .time{display:inline}';var a=["date","value","format","numeric","locale","sync","label"],n=["long","short","narrow"],l=["always","auto"],e=class extends i("relative"){get format(){let t=this.getAttribute("format");return n.includes(t??"")?t:"long"}set format(t){t==null||t===""?this.removeAttribute("format"):this.setAttribute("format",t)}get numeric(){let t=this.getAttribute("numeric");return l.includes(t??"")?t:"auto"}set numeric(t){t==null||t===""?this.removeAttribute("numeric"):this.setAttribute("numeric",t)}get sync(){return this.hasAttribute("sync")}set sync(t){this.toggleAttribute("sync",!!t)}};r(e,"tag","iswc-relative-time"),r(e,"css",o),r(e,"observed",[...a]);s(e,"IswcRelativeTime");
