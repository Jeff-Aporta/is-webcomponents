/*!
 * ISWC - docs (LLM)
 * component-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/actions/share-button.md
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * component: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/actions/share-button.md
 * category: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * kit: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md
 * loader: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * blob: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/components/actions/share-button.js
 */
import{a as f}from"../_chunks/chunk-Z7DPWDA4.mjs";import"../_chunks/chunk-P4H6Y2SQ.mjs";import{h as d,k as m,l as p}from"../_chunks/chunk-S6PZ5F4O.mjs";import"../_chunks/chunk-ZDW54QUG.mjs";import{i as h}from"../_chunks/chunk-5XFYD3KA.mjs";import{f as a,g as o,h as n,i as l,j as c}from"../_chunks/chunk-CMZVHIC2.mjs";var g=":host{display:inline-block;font:inherit;color:inherit}:host .btn{font:inherit}:host .lbl{margin-inline-start:.35em}";(()=>{var e,i,r,u;let b=document.createElement("template");b.innerHTML=`
    <iswc-button class="btn" variant="plain" type="button" part="button">
      <slot>
        <iswc-icon icon="mdi:share-variant-outline"></iswc-icon>
        <span class="lbl">Compartir</span>
      </slot>
    </iswc-button>
  `;class s extends m{constructor(){super();n(this,r);n(this,e);n(this,i,!1);let t=this.shadowRoot;t.appendChild(b.content.cloneNode(!0)),l(this,e,t.querySelector(".btn")),o(this,e).addEventListener("click",v=>{v.stopPropagation(),this.share()})}connectedCallback(){super.connectedCallback(),c(this,r,u).call(this)}attributeChangedCallback(){c(this,r,u).call(this)}get shareTitle(){return this.getAttribute("share-title")??""}set shareTitle(t){h(this,"share-title",t)}get text(){return this.getAttribute("text")??""}set text(t){h(this,"text",t)}get url(){return this.getAttribute("url")??location.href}set url(t){h(this,"url",t)}get disabled(){return this.hasAttribute("disabled")}set disabled(t){this.toggleAttribute("disabled",!!t)}async share(){if(this.disabled||o(this,i))return;l(this,i,!0);let t=await f({title:this.shareTitle||document.title,text:this.text,url:this.url||location.href});l(this,i,!1),t!=="abort"&&(t==="fail"?d(this,"iswc-error"):d(this,"iswc-share",{how:t,url:this.url,text:this.text,title:this.shareTitle}))}}e=new WeakMap,i=new WeakMap,r=new WeakSet,u=function(){o(this,e).toggleAttribute("disabled",this.disabled)},a(s,"tag","iswc-share-button"),a(s,"css",g),a(s,"deps",["iswc-icon"]),a(s,"observed",["share-title","text","url","disabled"]),p(s,"IswcShareButton")})();
