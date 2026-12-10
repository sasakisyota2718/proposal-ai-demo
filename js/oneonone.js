/* 評価者との1on1と、議会答弁・事業者対応の練習（AI版と、用意した受け答えの静的版） */
import { log, reduce } from "./app.js";
import { avatarSVG } from "./avatar.js";
import { CANNED_B } from "./data/canned.js";
import { errMsg } from "./live.js";
import { bidder, finalRank, rank } from "./scoring.js";
import { S } from "./state.js";
import { esc, firstName } from "./util.js";

let OO=null;
export function wireTalk(root){
  root.querySelectorAll("[data-talk]").forEach(b=>{ if(b.dataset.w) return; b.dataset.w="1"; b.addEventListener("click",()=>open1on1("C",+b.dataset.talk)); });
  root.querySelectorAll("[data-practice]").forEach(b=>{ if(b.dataset.w) return; b.dataset.w="1"; b.addEventListener("click",()=>open1on1(b.dataset.practice)); });
}
function caseBrief(){
  const R=rank(); const sel=S.decision||R[0].id;
  return `# 案件\n${S.D.CASE.title}（${S.D.CASE.method||""}、上限額${S.D.CASE.budget||"不明"}千円）\n# 応募者\n${S.D.BIDDERS.map(b=>`${b.id}社 ${b.name}（${b.place||""}）見積${b.price}千円：${b.pts.slice(0,5).join("／")}`).join("\n")}\n# 寄り合いの参考点の合計\n${R.map(r=>`${r.id}社 ${r.t.toFixed(1)}点`).join("、")}（推奨：${R[0].id}社）\n${S.decision?`# 職員の選定\n${S.decision}社を選定（確定点：${finalRank().map(r=>`${r.id}社${r.t.toFixed(1)}`).join("、")}）\n選定理由：${S.D.reasons[S.decision]||""}\n`:`# 選定\nまだ職員は選定していない。仮に${sel}社を選ぶ前提で話す。\n`}`;
}
function partner(kind){
  const R=rank(); const sel=S.decision||R[0].id; const lost=(S.decision?finalRank():R).find(r=>r.id!==sel).id;
  if(kind==="giin") return {kind,type:"B",p:{name:"堀田 恒夫",age:66,gender:"男性",role:"県議会議員（総務委員会）"},label:"議会で答弁する練習",
    rules:`あなたは高知県議会 総務委員会の委員、堀田 恒夫（66歳）です。委員会で、担当職員に「${S.D.CASE.title}」の事業者選定について質問します。住民の立場から、選定の理由、価格、地元への影響、リスクへの備えを具体的に問いただしてください。厳しめですが公正で、答えに筋が通っていれば納得を示します。`,
    sugg:[`${sel}社を選定した理由をご説明します。`,"価格については、上限額と過去の発注実績に照らして確認しています。","懸念点については、契約の条件として手当てしています。"]};
  const b=bidder(lost);
  return {kind,type:"B",p:{name:"奥村 亮",age:48,gender:"男性",role:`${b.name} 営業部長`},label:"選ばれなかった事業者への説明の練習",
    rules:`あなたは「${b.name}」の営業部長、奥村 亮（48歳）です。「${S.D.CASE.title}」で自社が選ばれなかったことに納得できず、担当職員に電話で理由の説明を求めています。評価の公平性を疑っており、自社の強みが正しく評価されたのかを問いただします。ただし暴言は使わず、筋の通った説明には一定の理解を示します。あなたの会社の提案の要点：${b.pts.join("／")}。見送り理由として県が考えていること（あなたはまだ知らない）：${S.D.rejects[b.id]||""}`,
    sugg:["このたびはご応募いただき、ありがとうございました。評価の結果をご説明します。","評価は、公表した評価項目と配点にもとづいて行いました。"]};
}
function ensureModal(){
  if(document.getElementById("ovl")) return;
  document.body.insertAdjacentHTML("beforeend",`<div class="ovl" id="ovl" hidden><div class="oo" role="dialog" aria-modal="true" aria-labelledby="ooTitle">
    <div class="oo-h"><span id="ooFace"></span><div class="t"><b id="ooTitle"></b><span id="ooSub"></span></div><button class="btn sub" id="ooStop" style="padding:8px 12px;font-size:14px">ストップ</button></div>
    <div class="oo-b" id="ooBody" aria-live="polite"></div>
    <div class="oo-f" id="ooFoot"><div class="sugg" id="ooSugg"></div><textarea id="ooIn" placeholder="あなたの言葉で話しかけてください"></textarea>
      <div class="row"><button class="btn" id="ooSend">送る</button><span class="note" id="ooNote"></span></div></div></div></div>`);
  document.getElementById("ooStop").onclick=()=>stop1on1();
  document.getElementById("ooSend").onclick=()=>send1on1();
  document.getElementById("ooIn").addEventListener("keydown",e=>{ if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){ e.preventDefault(); send1on1(); } });
  document.getElementById("ovl").addEventListener("click",e=>{ if(e.target.id==="ovl") stop1on1(); });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!document.getElementById("ovl").hidden) stop1on1(); });
}
const ooLabel=()=>`<span class="lb">${esc(OO.p.name)}として</span>`;
const ooSaid=(say,inner)=>`${ooLabel()}「${esc(say)}」${inner?`<span class="inner">（内心：${esc(inner)}）</span>`:""}`;
const ooWaiting=()=>addMsg("them",`${ooLabel()}<span class="thinking" style="padding:0;display:inline-flex"><span></span><span></span><span></span></span>`);
function addMsg(cls,html){ const b=document.getElementById("ooBody"); b.insertAdjacentHTML("beforeend",`<div class="msg ${cls}">${html}</div>`); b.scrollTop=b.scrollHeight; return b.lastElementChild; }
function open1on1(kind,idx){
  ensureModal();
  if(kind==="C"){ const p=S.D.PERSONAS[idx]; if(!p) return; OO={kind:"C",type:"C",p,label:"評価者との1on1",turns:[],n:0,sugg:[`${rank()[0].id}社を選ぶ場合、いちばん気をつけることは何ですか？`,"あなたと反対の意見を、どう受け止めていますか？","議会で説明するとき、どこを強調すべきですか？"]}; }
  else { OO=Object.assign(partner(kind),{turns:[],n:0}); }
  document.getElementById("ooFace").innerHTML=avatarSVG(OO.p);
  document.getElementById("ooTitle").textContent=OO.p.name+(OO.type==="C"?"さんとの1on1":"さん（練習相手）");
  document.getElementById("ooSub").textContent=OO.type==="C"?`${OO.p.role}／寄り合いでの発言を覚えています`:`${OO.p.role}／${OO.label}（内心も表示します）`;
  document.getElementById("ooBody").innerHTML="";
  document.getElementById("ooFoot").hidden=false;
  document.getElementById("ooSugg").innerHTML=OO.sugg.map(x=>`<button type="button">${esc(x)}</button>`).join("");
  document.querySelectorAll("#ooSugg button").forEach(b=>b.onclick=()=>{ const t=document.getElementById("ooIn"); t.value=b.textContent; t.focus(); });
  addMsg("g4m",`<span class="lb">G4</span>${OO.type==="C"?`${esc(OO.p.name)}さんとの対話を始めます。${esc(firstName(OO.p))}さんは寄り合いで「${esc(OO.p.concl)}」という見解を示しました。気になることを、そのまま聞いてみてください。`:`${esc(OO.label)}を始めます。私が${esc(OO.p.role)}の${esc(OO.p.name)}さんを務めます。実際の相手とは違う反応になることもありますが、言葉にしてみること自体に意味があります。途中で「ストップ」を押せば、いつでも振り返りに戻れます。`}`);
  document.getElementById("ovl").hidden=false;
  if(!S.sampleFn){ addMsg("g4m",`<span class="lb">G4</span>（このデモでは、用意した受け答えで1on1の流れをご覧いただけます。下の候補を選ぶか、自由に入力してください）`); }
  if(OO.type==="C"){ addMsg("them",`<span class="lb">${esc(OO.p.name)}として</span>「寄り合いでは、${esc(OO.p.concl.replace(/。$/,""))}、とお伝えしました。どんなことでも聞いてください。」`); }
  else { reply1on1(true); }
  setTimeout(()=>document.getElementById("ooIn").focus(),50);
}
function rulesC(){
  const p=OO.p; const d=p.detail||{};
  return `あなたは自治体の入札評価の寄り合い（G4+YORI-AI）に参加した評価者「${p.name}」です。寄り合いでの自分の発言を覚えたまま、担当職員と1対1で対話します。
# あなたの設定
${p.age}歳・${p.gender||""}／${p.role}／思考スタイル：${p.style}／大事にしていること：${(p.values||[]).join("、")}／陥りやすい見方：${p.bias||""}／リスク許容度${p.risk}
# 寄り合いでのあなたの発言
要旨：${p.text}
結論：${p.concl}（推す事業者：${p.pick}社）
${d.basis?`根拠：${d.basis}\n懸念：${d.concern}\n条件：${d.condition}`:""}
# ほかの評価者の結論
${S.D.PERSONAS.filter(x=>x!==p).map(x=>`- ${x.name}：${x.concl}`).join("\n")}
${caseBrief()}
# 話し方のルール
- ${p.name}として一人称で、その人らしい語り口で話す。150〜300字。
- 寄り合いでの見解と矛盾しない。新しい話を聞いて考えを変えるときは、その理由を言う。
- 最終判断は職員が行うことを尊重し、決めつけない。入力にない事実や数字を作らない。
- 出力は発言の本文だけ。名前やかぎかっこは付けない。`;
}
function rulesB(){
  return `${OO.rules}
${caseBrief()}
# ルール
- 一回の発言は100〜250字。現実にありそうな言い方で。入力にない事実や数字を作らない。
- 出力はJSONのみ：{"say":"相手に向けた発言","inner":"口に出さない本音を30〜60字"}`;
}
async function send1on1(){
  const t=document.getElementById("ooIn"); const v=t.value.trim(); if(!v||OO.busy) return;
  t.value=""; addMsg("me",esc(v)); OO.turns.push({role:"user",content:"職員："+v}); await reply1on1(false);
}
async function reply1on1(first){
  if(!S.sampleFn) return cannedReply(first);
  OO.busy=true; const btn=document.getElementById("ooSend"); btn.disabled=true;
  const wait=ooWaiting();
  try{
    if(OO.type==="C"){
      const turns=[{role:"user",content:rulesC()}].concat(OO.turns);
      const r=await S.sampleFn(turns,{modelTier:"default",cache:false,onText:({text})=>{ wait.innerHTML=ooSaid(text); }});
      const say=r.text.trim().replace(/^「|」$/g,"");
      wait.innerHTML=ooSaid(say); OO.turns.push({role:"assistant",content:say});
    } else {
      const turns=[{role:"user",content:rulesB()+(first?"\n\n（対話を始めてください。最初の一言をどうぞ）":"")}].concat(OO.turns);
      const o=await S.sampleFn.json(turns,{modelTier:"default",cache:false});
      const say=String(o.say||"").replace(/^「|」$/g,""), inner=String(o.inner||"");
      wait.innerHTML=ooSaid(say,inner);
      OO.turns.push({role:"assistant",content:say});
    }
    if(!first) OO.n++;
  }catch(e){ wait.innerHTML=`<span class="lb">G4</span>${esc(errMsg(e))}`; wait.className="msg g4m"; }
  OO.busy=false; btn.disabled=false; document.getElementById("ooBody").scrollTop=1e9;
}
function stop1on1(){
  if(!OO) { document.getElementById("ovl").hidden=true; return; }
  if(OO.ended||!OO.n){ close1on1(); return; }
  OO.ended=true; document.getElementById("ooFoot").hidden=true;
  const m=addMsg("g4m",`<span class="lb">G4</span>お疲れさまでした。今の対話、いかがでしたか。実際に言葉にしてみて、気づいたことはありますか。<div class="actions" style="margin-top:10px"><button class="btn sub" id="ooRef">振り返りをまとめる</button><button class="btn sub" id="ooMore">続ける</button><button class="btn" id="ooClose">閉じる</button></div>`);
  m.querySelector("#ooClose").onclick=close1on1;
  m.querySelector("#ooMore").onclick=()=>{ OO.ended=false; m.remove(); document.getElementById("ooFoot").hidden=false; };
  m.querySelector("#ooRef").onclick=async()=>{
    const b=m.querySelector("#ooRef"); b.disabled=true; b.textContent="まとめています…";
    if(!S.sampleFn){ addMsg("g4m",`<span class="lb">G4の振り返り</span>${esc(cannedReflect()).replace(/\n/g,"<br>")}`); b.textContent="振り返りをまとめました"; return; }
    try{
      const log1=OO.turns.map(t=>(t.role==="user"?"":OO.p.name+"：")+t.content).join("\n");
      const r=await S.sampleFn(`次の対話を、自治体の担当職員のために振り返ってください。「相手がいちばん気にしていたこと」「うまく伝わったこと」「本番までに準備しておくこと」の3つを、それぞれ1〜2文で。見出しは【】で囲む。\n\n${log1}`,{modelTier:"default",cache:false});
      addMsg("g4m",`<span class="lb">G4の振り返り</span>${esc(r.text).replace(/\n/g,"<br>")}`);
    }catch(e){ addMsg("g4m",`<span class="lb">G4</span>${esc(errMsg(e))}`); }
    b.textContent="振り返りをまとめました";
  };
}
function close1on1(){
  if(OO&&OO.n) log("職員",`1on1：${OO.p.name}（${OO.type==="C"?"評価者":OO.label}）と対話（${OO.n}往復）`);
  OO=null; document.getElementById("ovl").hidden=true;
}
function cannedC(text){
  const p=OO.p, d=p.detail||{};
  const k=OO.n;
  if(/気をつけ|注意|条件/.test(text)) return d.condition||p.concl;
  if(/反対|違う意見|ほかの/.test(text)) return d.concern||p.concl;
  if(/議会|説明|住民/.test(text)) return `議会で強調すべきなのは、点数よりも「何を大事にして選んだか」です。${p.concl}　そのうえで、弱いところは把握して条件をつけた、と言えるようにしておくことが大切だと思います。`;
  return [d.basis, d.concern, d.condition][k%3]||p.text;
}
function cannedReply(first){
  const btn=document.getElementById("ooSend");
  const wait=ooWaiting();
  OO.busy=true; btn.disabled=true;
  setTimeout(()=>{
    if(OO.type==="C"){
      const last=(OO.turns.filter(t=>t.role==="user").pop()||{}).content||"";
      const say=cannedC(last);
      wait.innerHTML=ooSaid(say); OO.turns.push({role:"assistant",content:say});
    } else {
      const arr=CANNED_B[OO.kind]||CANNED_B.jigyo; const o=arr[Math.min(OO.n+(first?0:1),arr.length-1)];
      wait.innerHTML=ooSaid(o.say,o.inner); OO.turns.push({role:"assistant",content:o.say});
    }
    if(!first) OO.n++;
    OO.busy=false; btn.disabled=false; document.getElementById("ooBody").scrollTop=1e9;
  }, reduce?50:900);
}
function cannedReflect(){
  const giin=OO.kind==="giin";
  return giin?"【相手がいちばん気にしていたこと】価格の差額が県民にとって何の得になるのか、そして弱点を選定時に把握していたかどうか。\n【うまく伝わったこと】弱点を把握したうえで、条件をつけて選んだという経緯。\n【本番までに準備しておくこと】差額の理由を一言で言えるようにし、条件をつけた経緯を書面（判断ログ・理由書）で用意しておく。"
   : OO.type==="C" ? `【相手がいちばん気にしていたこと】${OO.p.name}さんは「${OO.p.concl}」という立場から、選んだ後の条件づけを重く見ていた。\n【うまく伝わったこと】職員が最終判断を行うこと、そのうえで意見を材料にしたいこと。\n【本番までに準備しておくこと】この意見を、契約の条件や選定理由書のどこに反映するかを決めておく。`
   : "【相手がいちばん気にしていたこと】評価が公平だったか、自社の点数の理由は何か。\n【うまく伝わったこと】公表した評価項目と配点にもとづいて評価したこと。\n【本番までに準備しておくこと】説明できる範囲（自社の点数と理由）と、話せない範囲（他社の提案内容）を分けた回答メモを用意する。";
}
