/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 */
import"../_chunks/chunk-7FKORVLD.mjs";var i=["iswc-dropdown","iswc-copy-button","iswc-code","iswc-icon","iswc-button","iswc-cdn-snippet","iswc-md-editor","iswc-format-bytes","iswc-tooltip","iswc-dialog","iswc-switch","iswc-tab-group","iswc-playground","iswc-preview-controls","iswc-select","iswc-option","iswc-input","iswc-details"];function e(...s){let o=new Set;for(let t of s){if(t==null)continue;let c=typeof t=="string"?t:JSON.stringify(t);for(let n of c.matchAll(/<(iswc-[a-z0-9-]+)/gi))o.add(n[1].toLowerCase())}return[...o].sort()}function r(...s){let o=new Set;for(let t of s){if(t==null)continue;let c=typeof t=="string"?t:JSON.stringify(t);for(let n of c.matchAll(/<([a-z][a-z0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*)(?=[\s/>])/gi))o.add(n[1].toLowerCase())}return[...o].sort()}export{i as GALLERY_CHROME_TAGS,r as collectCustomTags,e as collectIsTags};
