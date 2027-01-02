/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * source: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/core/seleccion-menu.ts
 */
import{a as i}from"../_chunks/chunk-STLOV22W.mjs";import"../_chunks/chunk-7FKORVLD.mjs";function E(a){let e=null,o=()=>{};return({x:m,y:r,acciones:s,ejecutar:l})=>{e||(e=document.createElement("iswc-context-menu"),e.addEventListener("iswc-select",n=>{n.stopPropagation(),o(n.detail.value)}),a.append(e)),o=l,e.replaceChildren(...s.map(({id:n,titulo:p,icono:v})=>{let t=document.createElement("button");t.type="button",t.className="item",t.dataset.value=n;let c=document.createElement("iswc-icon");c.setAttribute("icon",v);let u=document.createElement("span");return u.textContent=p,t.append(c,u),t}));let d=e;Promise.resolve(i("iswc-context-menu")).then(()=>customElements.whenDefined("iswc-context-menu")).then(()=>d.openAt(m,r))}}export{E as menuSeleccion};
