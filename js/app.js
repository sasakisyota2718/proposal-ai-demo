/* 画面の切りかえ（go）、ステップ表示、判断ログ、画面まわりの共通部品 */
import { SAMPLE } from "./data/sample.js";
import { samplePersonas } from "./personas.js";
import { ST } from "./scoring.js";
import { S } from "./state.js";
import { clone, now } from "./util.js";
import { vDocs } from "./views/docs.js";
import { vHome } from "./views/home.js";
import { vMaterials } from "./views/materials.js";
import { vRead } from "./views/read.js";
import { vScore } from "./views/score.js";
import { vYoriai } from "./views/yoriai.js";

export const stPill=s=>{const x=ST[s]||ST.partial; return `<span class="pill ${x[0]}"><span aria-hidden="true">${x[2]}</span>${x[1]}</span>`;};
const STEPS=["材料をそろえる","提案を並べて読む","寄り合いの意見を聞く","採点して選ぶ","説明の書類をつくる"];
export const view=document.getElementById("view");
export const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export function log(by,text){ S.LOG.push({t:now(),by,text}); }
export const hasLog=prefix=>S.LOG.some(l=>l.text.startsWith(prefix));
export const modeName=()=>S.ymode==="detail"?"詳細モード":"標準モード";
export const scrollTop=()=>window.scrollTo({top:0,behavior:reduce?"auto":"smooth"});
export function wireHome(){ view.querySelector("#home").addEventListener("click",e=>{e.preventDefault();go(-1);}); }
/* サンプル案件を最初から開き直す */
export function resetSample(){ S.D=clone(SAMPLE); S.D.mode="sample"; resetFlow(); }
export function openSample(){ resetSample(); log("職員","案件を開き、評価を開始"); go(0); }
export const freshPersonas=()=>S.D.mode==="sample"?samplePersonas():[];
export function renderSteps(){
  const nav=document.getElementById("steps");
  if(S.step<0){ nav.innerHTML=""; nav.hidden=true; return; }
  nav.hidden=false;
  nav.innerHTML=STEPS.map((s,i)=>{
    const cls=i===S.step?"now":(i<=S.reached?"done":"");
    const ok=i<=S.reached&&i!==S.step&&!S.busy;
    return `<button class="st ${cls}" data-go="${i}" ${ok?"":"tabindex='-1'"} aria-current="${i===S.step?"step":"false"}"><span class="c">${i<S.step||(i<=S.reached&&i!==S.step)?"✓":i+1}</span>${s}</button>`;
  }).join("");
  nav.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{const i=+b.dataset.go; if(i<=S.reached&&i!==S.step&&!S.busy) go(i);}));
}
export function go(i){
  S.seq++;
  S.step=i; S.reached=Math.max(S.reached,i);
  renderSteps(); scrollTop();
  if(i<0) return vHome();
  [vMaterials,vRead,vYoriai,vScore,vDocs][i]();
}
export function pain(q,a){ return `<div class="pain"><div class="q"><b>いま困っていること</b>${q}</div><div class="a"><b>この画面でできること</b>${a}</div></div>`; }
export function resetFlow(){ S.D.PERSONAS=freshPersonas(); S.heard=0; S.decision=null; S.note=""; S.why=""; S.sealed=false; S.FINAL=null; S.LOG=[]; S.reached=-1; S.yTab="voices"; S.rTab="req"; S.dTab="reason"; S.QSEL=null; }
export const STATIC=!(window.claude&&window.claude.use);
