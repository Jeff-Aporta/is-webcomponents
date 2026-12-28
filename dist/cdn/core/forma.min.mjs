/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * source: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/core/forma.ts
 */
import{c as u,d as o}from"../_chunks/chunk-DVCGMOMG.mjs";import"../_chunks/chunk-7FKORVLD.mjs";var i=200,s="shape:",m=r=>typeof r=="number"&&Number.isInteger(r)&&r>=0&&r<=i;function c(r,n){return!r||!m(n)?!1:o(s+r,String(n))}function f(r,n){let e=r?u(s+r):null;if(e===null||!/^\d{1,3}$/.test(e))return n;let t=Number(e);return m(t)?t:n}export{i as SHAPE_MAX,c as rememberShape,f as shapeOf};
