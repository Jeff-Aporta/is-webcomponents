/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * source: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/core/iswc-form-chrome.ts
 */
import{a as v}from"../_chunks/chunk-2OJ7V3AA.mjs";import{b as s}from"../_chunks/chunk-HFTLXWNG.mjs";import"../_chunks/chunk-ABB7QZ5I.mjs";import"../_chunks/chunk-24RAY3J3.mjs";import"../_chunks/chunk-ZDW54QUG.mjs";import"../_chunks/chunk-BA4QHCA4.mjs";import{b as u,c as f,d as i,e as r,h as e}from"../_chunks/chunk-7FKORVLD.mjs";var b,g,h,x,y,t,o,l,n,d,a=class extends(y=v,x=[s()],h=[s()],g=[s()],b=[s({type:"bool"})],y){constructor(){super(...arguments);e(this,o,i(t,8,this,"")),i(t,11,this);e(this,l,i(t,12,this,"")),i(t,15,this);e(this,n,i(t,16,this,"")),i(t,19,this);e(this,d,i(t,20,this,!1)),i(t,23,this)}estadoChrome(){let c=this.interactuado&&this.internals?.validity?.valid===!1,p=this.error||c;return{etiqueta:this.label.trim(),ayuda:this.hint.trim(),error:p?this.errorText||(c?this.validationMessage:""):"",invalido:p}}};t=u(y),o=new WeakMap,l=new WeakMap,n=new WeakMap,d=new WeakMap,r(t,4,"label",x,a,o),r(t,4,"hint",h,a,l),r(t,4,"errorText",g,a,n),r(t,4,"error",b,a,d),f(t,a);export{a as IswcFormChrome};
