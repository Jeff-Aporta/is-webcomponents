/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * source: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/cdn/loader-hashes.ts
 */
import{e as o}from"../_chunks/chunk-ZDW54QUG.mjs";import"../_chunks/chunk-7FKORVLD.mjs";async function h(r){var e;let a=r.raizPrimaria()??r.cdnRoot;if(!o(a))try{let t=await fetch(new URL("asset-hashes.json",a).href,{cache:"no-cache"});if(!t.ok)return;let i=await t.json();for(let[s,n]of Object.entries(i.files??{}))(e=r.hashes)[s]??(e[s]=n)}catch{}}export{h as cargar};
