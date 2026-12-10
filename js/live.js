/* AIをその場で動かす処理（提案の整理、寄り合い、詳しい見解）。claude.ai上でだけ使う */
import { openSample, renderSteps, view } from "./app.js";
import { NP, fixedOpts } from "./personas.js";
import { ST } from "./scoring.js";
import { S } from "./state.js";
import { capText, caps } from "./upload.js";
import { esc, lines } from "./util.js";
import { vRead } from "./views/read.js";
import { detailHTML, markSeat, present, seatSVG, updateProg, vYoriai, yDone, yoriFrame } from "./views/yoriai.js";

function caseText(scale){ scale=scale||1;
  return `# 案件
件名：${S.D.CASE.title}
方式：${S.D.CASE.method||"不明"}
上限額：${S.D.CASE.budget?S.D.CASE.budget+"千円（税込）":"不明"}
目的・概要：${S.D.CASE.purpose||"記載なし"}

# 仕様書の必須要件
${S.D.REQS.map((r,i)=>`${i+1}. ${r}`).join("\n")||"なし"}

# 評価項目
${S.D.CRIT.map((c,i)=>`${i+1}. ${c.label}（${c.max}点）`).join("\n")}
（ほかに見積価格${S.D.PRICE_MAX}点。価格点はページ側で算定式により計算する）

# 過去の発注実績
${lines(S.D.CASE.history).map(x=>"- "+x).join("\n")||"- 入力なし"}

# 現場の声
${lines(S.D.CASE.voices).map(x=>"- "+x).join("\n")||"- 入力なし"}

${(S.D.CASE.docs||[]).length?`# 案件の資料（原文の抜粋）\n${capText(S.D.CASE.docs,Math.floor(caps(S.D.BIDDERS.length).case*scale))}\n\n`:""}${(S.D.CASE.histDocs||[]).length?`# 過去の発注実績の資料（原文の抜粋）\n${capText(S.D.CASE.histDocs,Math.floor(caps(S.D.BIDDERS.length).hist*scale))}\n\n`:""}# 応募者
${S.D.BIDDERS.map(b=>`${b.id}：${b.name}（${b.place||"所在地不明"}）見積 ${b.price}千円${S.D.CASE.budget?`（上限額の${Math.round(b.price/S.D.CASE.budget*100)}%）`:""}\n提案の要点：\n${b.pts.map(p=>"- "+p).join("\n")||"- 入力なし"}${(b.docs||[]).length?`\n提案書・見積書（原文の抜粋。［p.数字］はページ番号、［スライド数字］はスライド番号）：\n${capText(b.docs,Math.floor(caps(S.D.BIDDERS.length).bid*scale))}`:""}`).join("\n\n")}`;
}
export function errMsg(e){
  const c=e&&e.code;
  return c==="cancelled"?"中止しました。":
    (c==="not_granted"||c==="sampling_disabled"||c==="capability_disabled")?"このページからAIを使う許可がありません。サンプル案件で流れをご覧ください。":
    c==="rate_limited"?"利用が混み合っています。少し時間をおいてからもう一度実行してください。":
    c==="prompt_too_large"?"入力が長すぎます。提案の内容を短くしてからもう一度実行してください。":
    c==="invalid_json"?"AIの出力を読み取れませんでした。もう一度実行してください。":
    c==="refused"?"この内容では実行できませんでした。入力内容を見直してください。":"通信が途中で切れました。もう一度実行してください。";
}
function failBox(el,msg,retry){
  el.innerHTML=`<div class="reco"><h3>${esc(msg)}</h3><div class="actions" style="margin-top:10px"><button class="btn" id="retry">もう一度実行する</button><button class="btn sub" id="toSample">サンプル案件で見る</button></div></div>`;
  el.querySelector("#retry").onclick=retry;
  el.querySelector("#toSample").onclick=()=>{ openSample(); };
}
export function runRead(){
  S.busy=true; renderSteps();
  view.innerHTML=`<h1>提案を並べて読む</h1><div class="card"><div class="thinking"><span></span><span></span><span></span> 提案を評価項目ごとに整理し、必須要件を点検しています（1〜2分）</div><button class="btn sub" id="stop">中止する</button></div><div id="fail"></div>`;
  S.ctl=new AbortController(); view.querySelector("#stop").onclick=()=>S.ctl.abort();
  const ids=S.D.BIDDERS.map(b=>b.id);
  const prompt=`あなたは自治体の入札・プロポーザルの事務を支援するAIです。応募者の提案を、仕様書の必須要件と評価項目に照らして整理してください。評価や採点はしないでください。入力に書かれていない事実は作らないでください。

${caseText()}

# 出力（JSONのみ）
{"reqs":{${ids.map(id=>`"${id}":[{"st":"ok|partial|missing","note":"根拠を40字以内"}]`).join(",")}},"matrix":{${ids.map(id=>`"${id}":[{"t":"評価項目ごとの提案の要点を60字以内","st":"ok|partial|missing","gap":"不足している情報を30字以内（okなら空）"}]`).join(",")}},"questions":{${ids.map(id=>`"${id}":[{"about":"関係する評価項目名か「必須要件N」","q":"プレゼンで審査員が聞く質問文（80字以内）","why":"聞く理由。提案書の記載状況を30字以内"}]`).join(",")}}}
- note と t には、提案書の原文にページ番号（［p.数字］）やスライド番号（［スライド数字］）がある場合は「（p.12）」「（スライド5）」のように添える。
- reqs の配列は必須要件の順に${S.D.REQS.length}件。st は ok（提案に明記）、partial（記載はあるが不十分・あいまい）、missing（記載なし）のいずれか。
- matrix の配列は評価項目の順に${S.D.CRIT.length}件。st の意味は reqs と同じ。
- questions は応募者ごとに2〜5件。提案書の提出後は事業者に問い合わせできないため、要確認・記載なしの点を、プレゼン・ヒアリングで審査員が聞く質問の形にする。責める言い方にせず、具体的な方法や根拠を尋ねる。`;
  S.sampleFn.json(prompt,{modelTier:"default",cache:false,signal:S.ctl.signal}).then(o=>{
    S.busy=false;
    S.D.reqs={}; S.D.matrix={}; S.D.mxst={}; S.D.mxgap={}; let qs={}, anyQ=false; S.QSEL=null;
    S.D.BIDDERS.forEach(b=>{
      const r=(o&&o.reqs&&Array.isArray(o.reqs[b.id]))?o.reqs[b.id]:[];
      S.D.reqs[b.id]=S.D.REQS.map((q,i)=>{const x=r[i]||{}; const st=["ok","partial","missing"].includes(x.st)?x.st:"partial"; return [st,String(x.note||"判定できませんでした")];});
      const m=(o&&o.matrix&&Array.isArray(o.matrix[b.id]))?o.matrix[b.id]:[];
      S.D.matrix[b.id]=S.D.CRIT.map((c,i)=>{ const x=m[i]; return typeof x==="string"?x:String((x&&x.t)||"—"); });
      S.D.mxst[b.id]=S.D.CRIT.map((c,i)=>{ const x=m[i]; return x&&typeof x==="object"&&["ok","partial","missing"].includes(x.st)?x.st:""; });
      S.D.mxgap[b.id]=S.D.CRIT.map((c,i)=>{ const x=m[i]; return x&&typeof x==="object"?String(x.gap||""):""; });
      const qa=(o&&o.questions&&Array.isArray(o.questions[b.id]))?o.questions[b.id]:[];
      qs[b.id]=qa.filter(x=>x&&x.q).map(x=>({about:String(x.about||""),q:String(x.q),why:String(x.why||"")}));
      if(qs[b.id].length) anyQ=true;
    });
    S.D.questions=anyQ?qs:null;
    renderSteps(); vRead();
  }).catch(e=>{ S.busy=false; renderSteps(); const s=view.querySelector("#stop"); if(s) s.remove(); failBox(view.querySelector("#fail"),errMsg(e),()=>vRead()); });
}
export function runYoriai(){
  S.busy=true; renderSteps(); yoriFrame(true);
  const feed=document.getElementById("feed");
  feed.innerHTML=`<div class="thinking"><span></span><span></span><span></span> 評価者をそろえています（1〜2分）</div>`;
  document.getElementById("yact").innerHTML=`<button class="btn sub" id="stop">中止する</button>`;
  S.ctl=new AbortController(); document.getElementById("stop").onclick=()=>S.ctl.abort();
  { const g=document.getElementById("seat-0"); if(g) g.classList.add("speaking"); }
  const ids=S.D.BIDDERS.map(b=>b.id); const ex={}; ids.forEach(id=>ex[id]=S.D.CRIT.map(()=>0));
  const reqSummary=S.D.BIDDERS.map(b=>`${b.id}：`+S.D.REQS.map((q,i)=>`${q}＝${ST[S.D.reqs[b.id][i][0]][1]}`).join("／")).join("\n");
  const prompt=`あなたは自治体の入札・プロポーザル評価を支援する「G4+YORI-AI」の寄り合いです。立場の異なる専門家5名が、応募者の提案を評価項目に沿って検討し、項目ごとに「参考点」をつけ、理由を述べます。参考点は職員が確定点をつけるための材料であり、確定点をつけて事業者を選ぶのは職員です。

${caseText()}

# 必須要件の点検結果
${reqSummary}

# 評価者のつくり方
${fixedOpts().length?`- この自治体が毎回入れる視点（固定メンバー）：${fixedOpts().map(o=>`${o.label}（${o.desc}）`).join("、")}。この視点を持つ評価者を必ず含め、その評価者には "fixed":true を付ける（ほかは false）。固定メンバーは先に書く。\n`:""}- ちょうど${NP()}名。この案件に合わせた具体的な立場にする（「経営コンサルタント」「中小企業診断士」のような定番は避ける）。少なくとも1名は公正性・説明責任（議会・住民・監査）の視点、1名はサービスを使う側・現場の視点、1名は技術や業務実務の視点を持つ。
- 苗字は次から重複なく選ぶ：岸本、片山、浜田、西村、島田、黒川、桐生、榊原、五十嵐、安達、栗原、塩田、白石、関根、谷口、土屋、永井、野口、細川、堀田、柳田、結城、若林、及川、奥村、倉田、瀬戸、滝沢、早川、広瀬。名前は年代に合ったものにする。
- 年齢は20〜30代、40〜50代、60代以上を必ず含める。リスク許容度（1〜10）は慎重派（1〜3）と積極派（7〜10）を必ず含める。信頼度は6.0〜9.3で散らす。
- 思考スタイルは次から重複なく：論理分析型、直感洞察型、システム思考型、創造発想型、リスク慎重型、革新推進型、共感重視型、歴史的視点型、倫理重視型、実践重視型、長期視点型。
- 推す事業者（pick）を全員一致にしない。結論・根拠・切り口がそれぞれ異なること。
- 発言（text）は150〜250字の一人称。提案の内容、必須要件の点検結果、過去の実績、現場の声に具体的に触れる。語り出しの型は5名とも変える。入力にない事実や数字を作らない。
- 参考点は各項目の配点以下の整数。
- 性別は男女が偏らないようにする。values はその人が評価で大事にしていること2件、bias はその人が陥りやすい見方を一文で。

# 出力形式（厳守）
1行に1つのJSONオブジェクトだけを書く。前置き、説明文、コードフェンスは書かない。評価者${NP()}行のあと、まとめを1行。
評価者：{"type":"persona","name":"岸本 澄江","age":64,"gender":"女性","values":["大事にしていること（2件）"],"bias":"陥りやすい見方を一文","role":"元県庁財政課長／入札監視委員 12年","style":"歴史的視点型","risk":2,"conf":8.4,"pick":"${ids[0]}","fixed":false,"text":"発言","concl":"一文の結論","s":${JSON.stringify(ex)}}
（s は応募者ごとに評価項目の順で${S.D.CRIT.length}個の参考点。${ids.join("、")}のすべてを含める）
まとめ：{"type":"summary","common":["共通の見方（3件）"],"conflicts":["意見が分かれた軸（1〜2件）"],"hidden":["見落としやすい論点（3件）"],"priceCheck":"上限額と過去の発注実績に照らした見積価格の妥当性を2〜3文","rejects":{${ids.map(id=>`"${id}":"選ばない場合の見送り理由。〜た。で終わる一文"`).join(",")}},"reasons":{${ids.map(id=>`"${id}":"選ぶ場合の選定理由。〜ため。で終わる一文"`).join(",")}},"conditions":{${ids.map(id=>`"${id}":["選ぶ場合に契約や仕様でつける条件（2〜3件）"]`).join(",")}},"aggregate":{"method":"コンセンサス型など集約の方法","integrated":"統合見解を2〜3文","strategy":{"short":"短期（契約前）にすること","mid":"中期（構築・履行中）にすること","long":"長期（運用・次年度）にすること"},"risks":[["リスク","高|中|低","大|中|小","対策"]],"alt":"代わりの筋道を一文"}}`;
  let pending=""; const token=++S.seq; S.skipAll=false; let chain=Promise.resolve();
  const handle=line=>{
    const t=line.trim(); if(!t||t[0]!=="{") return; let o; try{o=JSON.parse(t);}catch(e){return;}
    if(o.type==="persona"&&S.D.PERSONAS.length<NP()){ const p=normP(o); if(p){ const i=S.D.PERSONAS.length; S.D.PERSONAS.push(p);
      chain=chain.then(async()=>{ if(token!==S.seq) return; const th=feed.querySelector(".thinking"); if(th) th.remove();
        await present(i,token); S.heard=i+1; const pr=document.getElementById("prog"); if(pr) pr.textContent= i+1<NP()?`${i+1} / ${NP()} 名が発言しました`:"論点と見送り理由をまとめています";
        queueDetail(i,token); if(i+1<NP()){ const g=document.getElementById("seat-"+(i+1)); if(g) g.classList.add("speaking"); } }); } }
    else if(o.type==="summary") applySum(o);
  };
  S.sampleFn(prompt,{modelTier:"default",cache:false,signal:S.ctl.signal,onText:({delta})=>{ const ls=(pending+delta).split("\n"); pending=ls.pop(); ls.forEach(handle); }}).then(async()=>{
    if(pending.trim()) handle(pending); await chain; if(token!==S.seq) return; S.busy=false; renderSteps();
    if(S.D.PERSONAS.length<3){ const n=S.D.PERSONAS.length; S.D.PERSONAS=[]; S.heard=0; failBox(document.getElementById("feed"),"評価者の発言を十分に受け取れませんでした（"+n+"名）。もう一度実行してください。",()=>vYoriai()); return; }
    fillSum(); S.heard=S.D.PERSONAS.length;
    if(S.D.PERSONAS.length!==NP()){ const w=document.querySelector(".round-wrap svg.round"); w.outerHTML=seatSVG(S.D.PERSONAS.length,true); S.D.PERSONAS.forEach((p,i)=>markSeat(i,p)); }
    updateProg(); yDone();
  }).catch(e=>{ S.seq++; S.busy=false; renderSteps(); S.D.PERSONAS=[]; S.heard=0; failBox(document.getElementById("feed"),errMsg(e),()=>vYoriai()); document.getElementById("yact").innerHTML=""; });
}
/* ---- 詳しい見解（評価者ごとに生成） ---- */
let dRunning=0;
const dQueue=[];
function queueDetail(i,token){ dQueue.push([i,token]); pumpDetail(); }
function pumpDetail(){
  while(dRunning<2 && dQueue.length){
    const [i,token]=dQueue.shift(); if(token!==S.seq && !S.D.PERSONAS[i]) continue; dRunning++;
    fetchDetail(i).finally(()=>{ dRunning--; pumpDetail(); });
  }
}
async function fetchDetail(i){
  const p=S.D.PERSONAS[i]; if(!p||p.detail) return;
  const L=S.ymode==="detail"?{b:"500〜600字",c:"400〜500字",d:"250〜350字"}:{b:"250〜300字",c:"200〜250字",d:"120〜180字"};
  const others=S.D.PERSONAS.filter(x=>x!==p).map(x=>`- ${x.name}（${x.role}）：${x.concl}`).join("\n");
  const prompt=`あなたは自治体の入札評価の寄り合い（G4+YORI-AI）に参加している評価者「${p.name}」です。すでに述べた要旨と結論を踏まえ、詳しい見解を書いてください。

# あなたの設定
${p.age}歳・${p.gender||""}／${p.role}／思考スタイル：${p.style}／大事にしていること：${(p.values||[]).join("、")}／陥りやすい見方：${p.bias}／リスク許容度${p.risk}／推す事業者：${p.pick}社
# あなたの要旨
${p.text}
# あなたの結論
${p.concl}
# あなたの参考点
${S.D.BIDDERS.map(b=>`${b.id}社：`+S.D.CRIT.map((c,k)=>`${c.label}${p.s[b.id][k]}/${c.max}`).join("、")).join("\n")}
# ほかの評価者の結論
${others||"なし"}

${caseText(0.35)}

# 書き方
- 一人称で、その人らしい語り口で書く。入力にない事実や数字を作らない。提案の具体的な記載に触れる。
- 自分の見方の偏りにも触れる（concern の中で）。
# 出力（JSONのみ）
{"basis":"評価の根拠（${L.b}）","concern":"懸念とリスク（${L.c}）","condition":"その事業者を選ぶなら付ける条件（${L.d}）","question":"ほかの評価者一人を名指しして問いかける一文"}`;
  try{
    const o=await S.sampleFn.json(prompt,{modelTier:"default",cache:false});
    p.detail={basis:String(o.basis||""),concern:String(o.concern||""),condition:String(o.condition||""),question:String(o.question||"")};
  }catch(e){ p.detailErr=true; }
  const card=document.querySelector(`.voice[data-i="${i}"] .detail`); if(card) card.innerHTML=detailHTML(p);
}
function normP(o){
  if(!o.name||!o.s) return null; const s={};
  S.D.BIDDERS.forEach(b=>{ const a=Array.isArray(o.s[b.id])?o.s[b.id]:[]; s[b.id]=S.D.CRIT.map((c,i)=>{const v=Math.round(Number(a[i])); return isFinite(v)?Math.max(0,Math.min(c.max,v)):Math.round(c.max/2);}); });
  return {name:String(o.name),age:Number(o.age)||0,gender:/女/.test(String(o.gender||""))?"女性":/男/.test(String(o.gender||""))?"男性":"",values:Array.isArray(o.values)?o.values.map(String).slice(0,3):[],bias:String(o.bias||""),role:String(o.role||""),style:String(o.style||""),risk:Math.max(1,Math.min(10,Math.round(Number(o.risk)||5))),conf:Math.max(0,Math.min(10,Number(o.conf)||7)),pick:S.D.BIDDERS.some(b=>b.id===o.pick)?o.pick:S.D.BIDDERS[0].id,fixed:o.fixed===true,text:String(o.text||""),concl:String(o.concl||""),s};
}
function applySum(o){
  const arr=x=>Array.isArray(x)?x.map(String).filter(Boolean):[];
  if(o.aggregate&&typeof o.aggregate==="object"){ const a=o.aggregate; S.D.aggregate={method:String(a.method||"コンセンサス型"),integrated:String(a.integrated||""),strategy:a.strategy&&typeof a.strategy==="object"?{short:String(a.strategy.short||""),mid:String(a.strategy.mid||""),long:String(a.strategy.long||"")}:{},risks:Array.isArray(a.risks)?a.risks.filter(Array.isArray).map(r=>[0,1,2,3].map(k=>String(r[k]||""))):[],alt:String(a.alt||"")}; }
  S.D.common=arr(o.common); S.D.conflicts=arr(o.conflicts); S.D.hidden=arr(o.hidden); S.D.priceCheck=String(o.priceCheck||"");
  S.D.BIDDERS.forEach(b=>{ S.D.reasons[b.id]=String((o.reasons||{})[b.id]||""); S.D.rejects[b.id]=String((o.rejects||{})[b.id]||""); S.D.conditions[b.id]=arr((o.conditions||{})[b.id]); });
}
function fillSum(){
  if(!S.D.common.length) S.D.common=["各評価者の参考点は表をご確認ください。"];
  if(!S.D.priceCheck) S.D.priceCheck="見積価格の妥当性は、上限額と過去の発注実績に照らして職員が確認してください。";
  S.D.BIDDERS.forEach(b=>{ if(!S.D.reasons[b.id]) S.D.reasons[b.id]="評価項目に照らして総合的に最も優れると判断したため。"; if(!S.D.rejects[b.id]) S.D.rejects[b.id]="確定点が選定した事業者を下回った。"; if(!S.D.conditions[b.id]) S.D.conditions[b.id]=[]; });
}
