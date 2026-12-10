/* 点数の計算（参考点・確定点・価格点・順位）と、提案書の記載状況の判定 */
import { S } from "./state.js";
import { r1, sum } from "./util.js";

export const qualMax=()=>sum(S.D.CRIT.map(c=>c.max));
export const fullMax=()=>qualMax()+S.D.PRICE_MAX;
const minPrice=()=>Math.min(...S.D.BIDDERS.map(b=>b.price));
export function priceScore(b){ return b.price>0 ? r1(minPrice()/b.price*S.D.PRICE_MAX) : 0; }
export function critAvg(bid,i){ const P=S.D.PERSONAS; return P.length? r1(sum(P.map(p=>p.s[bid][i]))/P.length):0; }
export function critRange(bid,i){ const v=S.D.PERSONAS.map(p=>p.s[bid][i]); return Math.max(...v)-Math.min(...v); }
export function isSplit(bid,i){ return S.D.CRIT[i].max>0 && critRange(bid,i)/S.D.CRIT[i].max>0.25; }
export function total(bid){ const b=bidder(bid); return r1(sum(S.D.CRIT.map((c,i)=>critAvg(bid,i)))+priceScore(b)); }
export function rank(){ return S.D.BIDDERS.map(b=>({id:b.id,t:total(b.id)})).sort((a,b)=>b.t-a.t); }
export const bName=id=>(bidder(id)||{}).name||id;
export const ST={ok:["ok","記載あり","✓"],partial:["warn","要確認","△"],missing:["ng","記載なし","✕"]};
/* 評価項目ごとの比較：区分・不足情報・記載箇所 */
export function mxSt(id,i){ const s=(S.D.mxst&&S.D.mxst[id]||[])[i]; if(s) return s; const t=String((S.D.matrix[id]||[])[i]||""); if(!t||t==="—"||/記載なし|記載がない|言及なし/.test(t)) return "missing"; if(/未定|未確定|協議|不明|のみ|あいまい|不十分/.test(t)) return "partial"; return "ok"; }
export function mxGap(id,i){ return (S.D.mxgap&&S.D.mxgap[id]||[])[i]||""; }
export function pageRef(t){ const m=[...String(t||"").matchAll(/[（(]((?:p\.|スライド)[^）)]+)[）)]/g)].map(x=>x[1]); return m.length?m.join("、"):""; }
/* プレゼン質問の候補（サンプルは用意済み。AIの結果がない場合は点検結果から作る） */
export function buildQuestions(){
  if(S.D.questions) return S.D.questions;
  const Q={};
  S.D.BIDDERS.forEach(b=>{
    const arr=[];
    (S.D.reqs[b.id]||[]).forEach((r,i)=>{ if(r[0]==="missing") arr.push({about:`必須要件${i+1}`,q:`「${S.D.REQS[i]}」について提案書に記載がありません。どのように対応されますか。費用は見積に含まれていますか。`,why:r[1]}); else if(r[0]==="partial") arr.push({about:`必須要件${i+1}`,q:`「${S.D.REQS[i]}」について、提案書の記載では十分に読み取れません。具体的な方法と、要件を満たす根拠を教えてください。`,why:r[1]}); });
    S.D.CRIT.forEach((c,i)=>{ const s=mxSt(b.id,i); if(s!=="ok") arr.push({about:c.label,q:`「${c.label}」について、${mxGap(b.id,i)||"提案書の記載だけでは判断が難しい点"}があります。具体的にご説明ください。`,why:mxGap(b.id,i)||String((S.D.matrix[b.id]||[])[i]||"")}); });
    Q[b.id]=arr;
  });
  return Q;
}
/* ---- 画面まわりの共通部品 ---- */
export const bidder=id=>S.D.BIDDERS.find(b=>b.id===id);
export function initFinal(){ if(S.FINAL) return; S.FINAL={}; S.D.BIDDERS.forEach(b=>S.FINAL[b.id]=S.D.CRIT.map((c,i)=>Math.round(critAvg(b.id,i)))); }
function finalTotal(bid){ const b=bidder(bid); return r1(sum(S.FINAL[bid])+priceScore(b)); }
export function finalRank(){ return S.D.BIDDERS.map(b=>({id:b.id,t:finalTotal(b.id)})).sort((a,b)=>b.t-a.t); }
export function changes(){ const out=[]; S.D.BIDDERS.forEach(b=>S.D.CRIT.forEach((c,i)=>{ const r=Math.round(critAvg(b.id,i)); if(S.FINAL[b.id][i]!==r) out.push({b:b.id,c:c.label,from:r,to:S.FINAL[b.id][i]}); })); return out; }
