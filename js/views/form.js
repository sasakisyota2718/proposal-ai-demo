/* 画面：新しい案件で試す（入力フォーム。AI実行時のみ） */
import { go, log, renderSteps, resetFlow, scrollTop, view, wireHome } from "../app.js";
import { PRESETS } from "../data/presets.js";
import { SAMPLE } from "../data/sample.js";
import { errMsg } from "../live.js";
import { S } from "../state.js";
import { capText, caps, drawChips, dropHTML, okFiles, updateMeter, wireDrop } from "../upload.js";
import { esc, letter, lines } from "../util.js";

async function autofill(){
  const btn=document.getElementById("autofill"), st=document.getElementById("afst"), f=document.getElementById("f");
  const fs=[...document.querySelectorAll(".bf")]; const c=caps(fs.length);
  const src=`# 案件の資料\n${capText(S.UP.case,c.case)||"なし"}\n\n# 過去の発注実績の資料\n${capText(S.UP.hist,c.hist)||"なし"}\n\n`+fs.map((el,i)=>`# 応募者${letter(i)}の資料\n${capText(S.UP.bid[el.dataset.key],c.bid)||"なし"}`).join("\n\n");
  const prompt=`自治体の入札・プロポーザルの資料から、入力欄に入れる情報を抜き出してください。資料に書かれていないことは空文字や空配列にし、推測で作らないでください。

${src}

# 出力（JSONのみ）
{"title":"件名","method":"方式（例：公募型プロポーザル）","budget":上限額を千円単位の数値（不明なら0）,"committee":"評価委員会・審査の日付","purpose":"目的・概要を2文以内","reqs":["仕様書の必須要件を1件ずつ、30字以内（最大10件）"],"crit":[{"label":"評価項目名","max":配点}],"pmax":価格点の配点（不明なら0）,"history":["過去の発注実績を1件ずつ"],"bidders":[{"name":"事業者名","place":"所在地","price":見積額を千円単位の数値（不明なら0）,"pts":["提案の要点を1件ずつ、40字以内（5〜8件）"]}]}
bidders は応募者A、B、…の順に${fs.length}件。`;
  btn.disabled=true; st.textContent="資料を読んで入力欄を埋めています（30秒〜1分）…";
  try{
    const o=await S.sampleFn.json(prompt,{modelTier:"default",cache:false});
    const set=(n,v)=>{ if(v!==undefined&&v!==null&&v!==""&&!(Array.isArray(v)&&!v.length)&&v!==0) f.elements[n].value=Array.isArray(v)?v.join("\n"):v; };
    set("title",o.title); set("method",o.method); set("budget",Number(o.budget)||0); set("committee",o.committee); set("purpose",o.purpose);
    set("reqs",o.reqs); if(Array.isArray(o.crit)&&o.crit.length) f.elements.crit.value=o.crit.filter(x=>x&&x.label).map(x=>`${x.label}:${Number(x.max)||0}`).join("\n");
    set("pmax",Number(o.pmax)||0); if(Array.isArray(o.history)&&o.history.length){ f.elements.history.value=o.history.join("\n"); }
    (o.bidders||[]).forEach((b,i)=>{ const el=fs[i]; if(!el||!b) return; const q=n=>el.querySelector(`[name=${n}]`);
      if(b.name) q("bn").value=b.name; if(b.place) q("bp").value=b.place; if(Number(b.price)>0) q("bv").value=Math.round(Number(b.price)); if(Array.isArray(b.pts)&&b.pts.length) q("bt").value=b.pts.join("\n"); });
    st.textContent="入力欄を埋めました。内容を確認して、違うところは直してください。";
  }catch(e){ st.textContent=errMsg(e); }
  btn.disabled=false; updateMeter();
}
export function refreshLiveNote(){
  const n=document.getElementById("liveNote"); if(n) n.textContent = S.sampleFn ? "AIで実行する場合、初回に実行の許可を求められます。提案の整理と寄り合いで、それぞれ1〜2分ほどかかります。" : "AIでの実行は、claude.ai上でこのページを開いたときに使えます。ここではサンプル案件で流れをご覧いただけます。";
  const b=document.getElementById("runLive"); if(b) b.disabled=!S.sampleFn;
}
export function vForm(base){
  S.step=-1; renderSteps();
  const src=base||SAMPLE;
  if(!S.UP) S.UP={case:[],hist:[],bid:{}};
  const bRow=(b,i)=>{ const k=String(S.bidKey++); S.UP.bid[k]=S.UP.bid[k]||[]; return `<fieldset class="bf" data-key="${k}"><legend>応募者 ${letter(i)}</legend>
    ${dropHTML("bid:"+k,"提案書・見積書","PDF・Word・PowerPoint・Excel")}
    <div class="f2"><label>名称<input name="bn" value="${esc(b.name)}"></label><label>所在地<input name="bp" value="${esc(b.place)}"></label>
      <label>見積（千円）<input name="bv" type="number" min="1" inputmode="numeric" value="${b.price||""}"></label></div>
    <label>提案の要点（1行に1つ。資料をアップロードした場合は空でも構いません）<textarea name="bt" rows="5">${esc((b.pts||[]).join("\n"))}</textarea></label>
    ${i>=2?'<button type="button" class="link rm">この応募者を外す</button>':""}</fieldset>`; };
  view.innerHTML=`
  <a href="#" class="back" id="home">担当案件の一覧へ</a>
  <h1>新しい案件で試す</h1>
  <p class="lead">入っているのはサンプル案件の内容です。実際の案件に書き換えて実行してください。</p>
  <div class="notice">非公開の情報や個人情報は入力しないでください。デモでは、公開済みの公告や架空の内容で試すことをおすすめします。</div>
  <form id="f" class="card form" novalidate>
    <div class="autofill"><p><b>資料をアップロードすると、AIが入力欄を埋めます。</b><br><span class="note">公告・仕様書、過去の発注実績、各社の提案書・見積書を入れてから押してください。PDF・Word（.docx）・PowerPoint（.pptx）・Excel・CSVに対応しています。</span></p>
      <button type="button" class="btn" id="autofill" disabled>資料から入力欄を埋める</button>
      <button type="button" class="link" id="clearAll">サンプルの入力を消す</button>
      <div style="flex-basis:100%"><span class="note" id="afst" aria-live="polite"></span><div class="meter" id="meter"></div></div></div>
    <div><b style="font-size:14px">素材セットで試す</b><span class="note">（デモ用に用意した架空の案件資料を、アップロードした状態にします）</span>
      <div class="presets" style="margin-top:6px">${PRESETS.map(x=>`<button type="button" class="preset" data-preset="${x.key}"><b>${esc(x.title)}</b>${x.key==="iju"?"Web構築・公募型プロポーザル":"建設・総合評価落札方式"}／資料${x.case.length+x.hist.length+x.bidders.reduce((a,b)=>a+b.length,0)}点</button>`).join("")}</div></div>
    ${dropHTML("case","案件の資料","公告・仕様書・募集要項・評価基準など")}
    <label>件名<input name="title" value="${esc(src.CASE.title)}"></label>
    <div class="f2"><label>方式<input name="method" value="${esc(src.CASE.method)}"></label>
      <label>上限額（千円・税込）<input name="budget" type="number" min="0" inputmode="numeric" value="${src.CASE.budget||""}"></label>
      <label>評価委員会の日付<input name="committee" value="${esc(src.CASE.committee||"")}"></label></div>
    <label>目的・概要<textarea name="purpose" rows="3">${esc(src.CASE.purpose)}</textarea></label>
    <div class="f2"><label>仕様書の必須要件（1行に1つ）<textarea name="reqs" rows="6">${esc(src.REQS.join("\n"))}</textarea></label>
      <label>評価項目（1行に「項目名:配点」）<textarea name="crit" rows="6">${esc(src.CRIT.map(c=>c.label+":"+c.max).join("\n"))}</textarea></label></div>
    <label style="max-width:260px">価格点の配点<input name="pmax" type="number" min="0" inputmode="numeric" value="${src.PRICE_MAX}"></label>
    <div class="f2"><label>過去の発注実績（1行に1件）<textarea name="history" rows="3">${esc(src.CASE.history||"")}</textarea></label>
      <label>現場の声（1行に1件）<textarea name="voices" rows="3">${esc(src.CASE.voices||"")}</textarea></label></div>
    ${dropHTML("hist","過去の発注実績の資料","発注一覧のExcelや過去の契約資料など（任意）")}
    <div id="bids">${src.BIDDERS.map(bRow).join("")}</div>
    <button type="button" class="btn sub" id="addB" style="justify-self:start">応募者を追加</button>
    <p class="err" id="err" role="alert"></p>
    <div class="actions" style="margin-top:0"><button type="submit" class="btn" id="runLive">この案件で始める</button></div>
    <p class="note" id="liveNote" style="margin:0"></p>
  </form>`;
  wireHome();
  const bids=view.querySelector("#bids");
  const renum=()=>bids.querySelectorAll(".bf").forEach((f,i)=>{f.querySelector("legend").textContent="応募者 "+letter(i);});
  const wire=()=>bids.querySelectorAll(".rm").forEach(b=>b.onclick=()=>{const fs=b.closest(".bf"); delete S.UP.bid[fs.dataset.key]; fs.remove();renum();updateMeter();});
  wire();
  view.querySelectorAll(".drop").forEach(wireDrop);
  view.querySelector("#addB").addEventListener("click",()=>{ const n=bids.querySelectorAll(".bf").length; if(n>=5) return; bids.insertAdjacentHTML("beforeend",bRow({name:"",place:"",price:"",pts:[]},n)); wire(); renum(); wireDrop(bids.lastElementChild.querySelector(".drop")); });
  view.querySelector("#autofill").addEventListener("click",autofill);
  view.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>loadPreset(b.dataset.preset)));
  view.querySelector("#clearAll").addEventListener("click",()=>{ const f=view.querySelector("#f"); ["title","method","budget","committee","purpose","reqs","crit","history","voices"].forEach(n=>f.elements[n].value=""); f.elements.pmax.value=""; bids.querySelectorAll(".bf").forEach(fs=>fs.querySelectorAll("input:not([type=file]),textarea").forEach(x=>x.value="")); });
  view.querySelector("#f").addEventListener("submit",e=>{ e.preventDefault(); const d=readForm(); if(!d) return; if(!S.sampleFn){refreshLiveNote();return;} S.D=d; resetFlow(); { const nd=(S.D.CASE.docs||[]).length+(S.D.CASE.histDocs||[]).length+S.D.BIDDERS.reduce((a,b)=>a+(b.docs||[]).length,0); log("職員",`新しい案件を登録し、材料を読み込み${nd?`（資料${nd}件）`:""}`); } go(0); });
  refreshLiveNote(); updateMeter();
}
function loadPreset(key){
  const P=PRESETS.find(x=>x.key===key); if(!P) return;
  S.UP={case:[],hist:[],bid:{}};
  const blank={CASE:{title:"",method:"",budget:"",committee:"",purpose:"",history:"",voices:""},CRIT:[],PRICE_MAX:"",REQS:[],BIDDERS:P.bidders.map(()=>({name:"",place:"",price:"",pts:[]}))};
  vForm(blank);
  const cp=l=>l.map(x=>Object.assign({},x));
  S.UP.case=cp(P.case); S.UP.hist=cp(P.hist);
  document.querySelectorAll(".bf").forEach((fs,i)=>{ S.UP.bid[fs.dataset.key]=cp(P.bidders[i]||[]); });
  document.querySelectorAll(".drop").forEach(drawChips); updateMeter();
  const st=document.getElementById("afst"); const btn=document.getElementById("autofill");
  if(S.sampleFn){ st.textContent=`「${P.title}」の資料を読み込みました。続けて、資料から入力欄を埋めます。`; setTimeout(autofill,400); }
  else { st.textContent=`「${P.title}」の資料を読み込みました。`; btn.classList.add("pulse"); }
  scrollTop();
}
function readForm(){
  const f=document.getElementById("f"), err=document.getElementById("err"); err.textContent="";
  const v=n=>f.elements[n].value.trim();
  const crit=lines(v("crit")).map(l=>{const m=l.match(/^(.+?)[:：]\s*(\d+)\s*点?$/); return m?{label:m[1].trim(),max:+m[2]}:null;});
  if(!v("title")){err.textContent="件名を入力してください。";return null;}
  if(!crit.length||crit.some(c=>!c)){err.textContent="評価項目は1行に「項目名:配点」の形で入力してください（例：業務理解度:15）。";return null;}
  const pick=l=>okFiles(l).map(x=>({name:x.name,kind:x.kind,pages:x.pages||0,sheets:x.sheets||0,text:x.text}));
  if(document.querySelector(".chip .pill:not(.ok):not(.ng)")){err.textContent="資料を読み込み中です。終わるまでお待ちください。";return null;}
  const bidders=[...f.querySelectorAll(".bf")].map((fs,i)=>({id:letter(i),name:fs.querySelector("[name=bn]").value.trim(),place:fs.querySelector("[name=bp]").value.trim(),price:+fs.querySelector("[name=bv]").value,pts:lines(fs.querySelector("[name=bt]").value),docs:pick(S.UP.bid[fs.dataset.key])}));
  if(bidders.length<2){err.textContent="応募者は2者以上入力してください。";return null;}
  const bad=bidders.find(b=>!b.name||!(b.price>0)); if(bad){err.textContent=`応募者${bad.id}の名称と見積額を入力してください。資料をアップロードした場合は「資料から入力欄を埋める」も使えます。`;return null;}
  const nop=bidders.find(b=>!b.pts.length&&!b.docs.length); if(nop){err.textContent=`応募者${nop.id}の提案の要点を入力するか、提案書をアップロードしてください。`;return null;}
  return {CASE:{title:v("title"),method:v("method"),budget:+v("budget")||0,committee:v("committee"),period:"",purpose:v("purpose"),history:v("history"),voices:v("voices"),docs:pick(S.UP.case),histDocs:pick(S.UP.hist)},
    CRIT:crit,PRICE_MAX:+v("pmax")||0,REQS:lines(v("reqs")),BIDDERS:bidders,reqs:null,matrix:null,PERSONAS:[],common:[],conflicts:[],hidden:[],priceCheck:"",rejects:{},reasons:{},conditions:{},mode:"live"};
}
