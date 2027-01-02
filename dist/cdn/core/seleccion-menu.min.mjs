/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * source: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/core/seleccion-menu.ts
 */
import{a as u}from"../_chunks/chunk-STLOV22W.mjs";import"../_chunks/chunk-7FKORVLD.mjs";function E(i){let e=null,o=()=>{};return({x:s,y:l,acciones:r,ejecutar:m})=>{e||(e=document.createElement("iswc-context-menu"),e.addEventListener("iswc-select",n=>{n.stopPropagation(),o(n.detail.value)}),i.append(e)),o=m,e.replaceChildren(...r.map(({id:n,titulo:p,icono:v})=>{let t=document.createElement("button");t.type="button",t.className="item",t.dataset.value=n;let c=document.createElement("iswc-icon");c.setAttribute("icon",v);let a=document.createElement("span");return a.textContent=p,t.append(c,a),t}));let d=e;Promise.resolve(u("iswc-context-menu")).then(()=>customElements.whenDefined("iswc-context-menu")).then(()=>d.openAt(s,l))}}export{E as menuSeleccion};
