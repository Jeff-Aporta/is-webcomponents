/*!
 * ISWC - docs (LLM)
 * kit-skill: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-base/SKILL.md
 * cdn-install: https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/is-cdn-install/SKILL.md
 * source: https://github.com/Jeff-Aporta/is-webcomponents/blob/main/src/core/position/flecha.ts
 */
import{b as x}from"../../_chunks/chunk-VNNEUB5D.mjs";import"../../_chunks/chunk-7FKORVLD.mjs";function C(c){return c.split("-")[0]}function O(c,i,m,f,r,e,b){let o=C(c),n=b==="anchor"?"anchor":b,h=r*2,s={top:"",left:"",right:"",bottom:""},l=`${-r}px`;if(o==="top"||o==="bottom"){let t;n==="start"?t=e:n==="end"?t=f.width-h-e:n==="center"?t=(f.width-h)/2:(t=i.left+i.width/2-m.left-r,t=Math.max(e,Math.min(f.width-h-e,t))),s.left=`${t}px`,o==="top"?s.bottom=l:s.top=l}else{let t;n==="start"?t=e:n==="end"?t=f.height-h-e:n==="center"?t=(f.height-h)/2:(t=i.top+i.height/2-m.top-r,t=Math.max(e,Math.min(f.height-h-e,t))),s.top=`${t}px`,o==="left"?s.right=l:s.left=l}return s}x(O);export{O as arrowOffset};
