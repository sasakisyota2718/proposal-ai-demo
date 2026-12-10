/* 画面3：寄り合いの意見を聞く */
import { go, hasLog, log, modeName, pain, reduce, scrollTop, view } from "../app.js";
import { avatarSVG } from "../avatar.js";
import { runYoriai } from "../live.js";
import { wireTalk } from "../oneonone.js";
import { NP } from "../personas.js";
import { critAvg, critRange, fullMax, isSplit, priceScore, qualMax, rank, total } from "../scoring.js";
import { S } from "../state.js";
import { esc, firstName, liList, r1, sum, wait } from "../util.js";

export function seatSVG(n,blank){
  const cx=180,cy=130,rx=128,ry=86;
  const seats=Array.from({length:n},(_,i)=>{
    const a=-Math.PI/2+i*2*Math.PI/n; const x=cx+rx*Math.cos(a), y=cy+ry*Math.sin(a);
    const p=blank?null:S.D.PERSONAS[i];
    return `<g class="seat" id="seat-${i}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <circle r="23"></circle><text class="ini" text-anchor="middle" dy="5">${p?esc(p.name[0]):"・"}</text>
      <text class="nm" text-anchor="middle" y="39" font-size="12">${p?esc(firstName(p)):""}</text></g>`;
  }).join("");
  const title=S.D.CASE.title.length>11?S.D.CASE.title.slice(0,10)+"…":S.D.CASE.title;
  return `<svg class="round" viewBox="0 0 360 272" role="img" aria-label="寄り合いの席">
    <ellipse class="tbl" cx="${cx}" cy="${cy}" rx="80" ry="45"></ellipse>
    <text class="tbl-t" x="${cx}" y="${cy-4}" text-anchor="middle">${esc(title)}</text>
    <text class="tbl-t" x="${cx}" y="${cy+14}" text-anchor="middle" style="font-weight:400">応募${S.D.BIDDERS.length}者</text>${seats}</svg>`;
}
function drawSeat(g,p){ g.dataset.face="1"; g.innerHTML=`<circle r="25"></circle>${avatarSVG(p,{x:-22,y:-22,w:44})}<text class="nm" text-anchor="middle" y="40" font-size="12">${esc(firstName(p))}</text>`; }
function setSpeaking(i){ const g=document.getElementById("seat-"+i); if(!g) return; g.classList.add("speaking"); const p=S.D.PERSONAS[i]; if(p&&!g.dataset.face) drawSeat(g,p); }
export function markSeat(i,p){ const g=document.getElementById("seat-"+i); if(!g) return; if(!g.dataset.face) drawSeat(g,p); g.classList.remove("speaking"); g.classList.add("done"); }
export function detailHTML(p){
  if(p.detail) return `<h4>評価の根拠</h4><p>${esc(p.detail.basis)}</p><h4>懸念とリスク</h4><p>${esc(p.detail.concern)}</p><h4>選ぶなら付ける条件</h4><p>${esc(p.detail.condition)}</p>${p.detail.question?`<h4>ほかの評価者への問い</h4><p class="q4">${esc(p.detail.question)}</p>`:""}`;
  if(p.detailErr) return `<p class="note">詳しい見解を作れませんでした。要旨と結論をご覧ください。</p>`;
  return `<div class="thinking" style="padding:6px 0"><span></span><span></span><span></span> 詳しい見解を書いています</div>`;
}
function voiceHTML(p,live){
  const idx=S.D.PERSONAS.indexOf(p);
  return `<article class="voice ${live?"enter talking":"said"}" data-i="${idx}">
    <div class="face">${avatarSVG(p)}<div class="nmf">${esc(p.name)}</div></div>
    <div class="bubble">
      <div style="font-size:13px;color:var(--sub);line-height:1.5;margin-bottom:6px">${p.fixed?'<span class="pill pri" style="margin-right:6px">県の固定メンバー</span>':""}${p.age?p.age+"歳　":""}${esc(p.role)}</div>
      <blockquote style="margin:0 0 4px;font-size:15.5px">${live?'<span class="said-t"></span><span class="caret"></span>':esc(p.text)}</blockquote>
      <div class="after">
        <div class="concl" style="margin-top:8px"><b>結論</b>${esc(p.concl)}</div>
        <div class="mini"><span class="pill pri">推す：${p.pick}社</span><span>参考点</span>${S.D.BIDDERS.map(b=>`<span>${b.id}社 <b>${sum(p.s[b.id])}</b>/${qualMax()}</span>`).join("")}</div>
        <details class="prof"><summary>${esc(firstName(p))}さんの設定を見る</summary><dl>
          <dt>年齢・性別</dt><dd>${p.age||"—"}歳${p.gender?"・"+esc(p.gender):""}</dd>
          <dt>経歴</dt><dd>${esc(p.role)}</dd>
          <dt>思考スタイル</dt><dd>${esc(p.style)}</dd>
          <dt>大事にしていること</dt><dd>${(p.values||[]).map(esc).join("、")||"—"}</dd>
          <dt>陥りやすい見方</dt><dd>${esc(p.bias||"—")}</dd>
          <dt>リスク許容度</dt><dd>${p.risk}/10（${p.risk<=3?"慎重派":p.risk>=7?"積極派":"中立"}）</dd>
          <dt>信頼度</dt><dd>${p.conf.toFixed(1)}/10</dd></dl></details>
        <div class="detail">${detailHTML(p)}</div>
        <div style="margin-top:10px"><button class="btn sub" data-talk="${idx}" style="padding:6px 14px;font-size:14px">${esc(firstName(p))}さんと話す（1on1）</button></div>
      </div>
    </div></article>`;
}
export async function present(i,token){
  const p=S.D.PERSONAS[i]; const feed=document.getElementById("feed"); if(!feed) return;
  setSpeaking(i);
  const typing=!reduce&&!S.skipAll;
  feed.insertAdjacentHTML("beforeend",voiceHTML(p,typing));
  const card=feed.lastElementChild;
  if(typing){
    const out=card.querySelector(".said-t"); const t=p.text;
    for(let k=0;k<t.length;k+=2){ if(token!==S.seq) return; if(S.skipAll) break; out.textContent=t.slice(0,k+2); await wait(28); }
    out.textContent=t; const c=card.querySelector(".caret"); if(c) c.remove();
    card.classList.remove("talking"); card.classList.add("said");
  }
  wireTalk(card);
  markSeat(i,p);
}
export function yoriFrame(live){
  view.innerHTML=`
  <h1>寄り合いの意見を聞く</h1>
  ${pain("評価委員によって採点の甘辛が違い、なぜその点なのかが記録に残らない。外部の有識者に意見を聞くと、日程調整だけで数日かかる。","立場の異なる評価者の視点から、参考点と理由をその場で出します。意見が割れた項目や見落としやすい論点も示します。点数はあくまで参考点です。")}
  <div class="tabs" role="tablist" id="ytabs" ${S.heard<S.D.PERSONAS.length||live?"hidden":""}>
    <button class="tab" role="tab" data-t="voices">${live?NP():S.D.PERSONAS.length}名の発言（${modeName()}）</button>
    <button class="tab" role="tab" data-t="sum">参考点と論点</button>
  </div>
  <div id="ybody"><p class="illu">評価者の似顔絵は、ペルソナの設定（年齢・性別・経歴）から自動で描いたイラストです。実在の人物ではありません。</p><div class="yoriai">
    <div class="round-wrap">${seatSVG(live?NP():S.D.PERSONAS.length,true)}<div class="progress" id="prog"></div>
      <div class="actions" style="justify-content:center;margin-top:8px" id="yact"></div></div>
    <div id="feed" aria-live="polite"></div></div></div>
  <div id="ysum" hidden></div>
  <div class="actions" id="ynext" hidden><button class="btn" id="next">採点して選ぶ</button></div>`;
  view.querySelector("#next").addEventListener("click",()=>go(3));
  view.querySelectorAll("#ytabs .tab").forEach(t=>t.addEventListener("click",()=>{S.yTab=t.dataset.t;showYTab();}));
}
function showYTab(){
  document.querySelectorAll("#ytabs .tab").forEach(t=>t.setAttribute("aria-selected",t.dataset.t===S.yTab));
  document.getElementById("ybody").hidden=S.yTab!=="voices";
  const s=document.getElementById("ysum"); s.hidden=S.yTab!=="sum"; if(!s.innerHTML) s.innerHTML=summaryHTML();
  if(S.yTab==="sum") requestAnimationFrame(()=>requestAnimationFrame(()=>s.querySelectorAll(".fill").forEach(f=>f.style.width=f.dataset.w+"%")));
}
export function vYoriai(){
  if(S.D.mode==="live" && !S.D.PERSONAS.length){ return runYoriai(); }
  const token=++S.seq; S.skipAll=false;
  yoriFrame(false);
  const feed=document.getElementById("feed");
  for(let i=0;i<S.heard;i++){ feed.insertAdjacentHTML("beforeend",voiceHTML(S.D.PERSONAS[i],false)); markSeat(i,S.D.PERSONAS[i]); }
  wireTalk(feed); updateProg();
  if(S.heard>=S.D.PERSONAS.length){ yDone(); return; }
  document.getElementById("yact").innerHTML=`<button class="btn sub" id="skip">全員分をすぐに表示</button>`;
  document.getElementById("skip").addEventListener("click",()=>{ S.skipAll=true; });
  (async()=>{
    while(S.heard<S.D.PERSONAS.length){ if(token!==S.seq) return; await present(S.heard,token); if(token!==S.seq) return; S.heard++; updateProg(); if(!S.skipAll&&S.heard<S.D.PERSONAS.length) await wait(reduce?0:700); }
    if(token===S.seq) yDone();
  })();
}
export function updateProg(){ const el=document.getElementById("prog"); if(el) el.textContent = S.heard<S.D.PERSONAS.length ? `${S.heard} / ${S.D.PERSONAS.length} 名が発言しました` : "全員の意見がそろいました"; }
export function yDone(){
  const a=document.getElementById("yact"); if(a) a.innerHTML="";
  if(!hasLog("寄り合い")) log("G4+YORI-AI",`寄り合い（${modeName()}・${S.D.PERSONAS.length}名）で参考点と論点を整理。推奨は${rank()[0].id}社`);
  const votes={}; S.D.PERSONAS.forEach(p=>votes[p.pick]=(votes[p.pick]||0)+1); const R=rank();
  document.getElementById("feed").insertAdjacentHTML("beforeend",`<div class="reco"><h3>寄り合いのまとめ</h3>
    <p style="margin:0 0 10px;font-size:15px">推す事業者は ${S.D.BIDDERS.map(b=>`${b.id}社 ${votes[b.id]||0}名`).join("、")} に分かれました。参考点の合計では${R[0].id}社が${r1(R[0].t-R[1].t)<3?"わずかに":""}上回っています。</p>
    <button class="btn sub" id="toSum">参考点と論点を見る</button></div>
    <div class="g4"><div class="who4"><span class="g4mk">G4</span>寄り合いが終わりました</div>
      <p style="margin:0">${S.D.PERSONAS.length}名の見解が出そろいました。これらの声を聴いて、あなたの中で何が起きましたか。</p>
      <ul><li>いちばん「そうだ」と感じた意見はありましたか</li><li>逆に「それは違う」と感じた部分はありましたか</li><li>考えに何か変化はありましたか</li></ul>
      <b style="font-size:14px">評価者ともっと話してみる（1on1）</b>
      <div class="peeps">${S.D.PERSONAS.map((p,i)=>`<button class="peep" data-talk="${i}">${avatarSVG(p)}${esc(p.name)}</button>`).join("")}</div>
      <b style="font-size:14px">説明の練習をする</b>
      <div class="peeps"><button class="peep" data-practice="giin">🏛 議会で答弁する練習</button><button class="peep" data-practice="vendor">📞 選ばれなかった事業者への説明の練習</button></div>
    </div>`);
  wireTalk(document.getElementById("feed"));
  document.getElementById("toSum").addEventListener("click",()=>{S.yTab="sum";showYTab();scrollTop();});
  document.getElementById("ytabs").hidden=false; document.getElementById("ynext").hidden=false;
  showYTab();
}
function summaryHTML(){
  const R=rank(), TOP=R[0].id;
  const splits=[]; S.D.BIDDERS.forEach(b=>S.D.CRIT.forEach((c,i)=>{ if(isSplit(b.id,i)) splits.push({b:b.id,c:c.label,range:critRange(b.id,i)}); }));
  const minority=S.D.PERSONAS.filter(p=>p.pick!==TOP);
  return `
  <div class="card"><h3>寄り合いに諮った問い</h3><p style="margin:0;font-size:15.5px">「${esc(S.D.CASE.title)}」について、応募${S.D.BIDDERS.length}者のうちどの事業者を優先交渉権者とし、どのような条件をつけるべきか。</p>
    <p class="note" style="margin:6px 0 0">出力モード：${S.ymode==="detail"?"詳細モード（評価者7名・各1,500字前後）":"標準モード（評価者5名）"}／集約の方法：${esc((S.D.aggregate||{}).method||"コンセンサス型")}</p></div>
  <h2>選定した評価者（${S.D.PERSONAS.length}名）</h2>
  <div class="tcard scroll"><table><thead><tr><th>評価者</th><th>立場・経歴</th><th>思考スタイル</th><th class="num">リスク許容度</th><th class="num">信頼度</th><th>推す事業者</th></tr></thead>
    <tbody>${S.D.PERSONAS.map(p=>`<tr><td style="white-space:nowrap">${esc(p.name)}（${p.age}）${p.fixed?'<br><span class="pill pri">固定メンバー</span>':""}</td><td>${esc(p.role)}</td><td style="white-space:nowrap">${esc(p.style)}</td><td class="num">${p.risk}/10</td><td class="num">${p.conf.toFixed(1)}/10</td><td>${p.pick}社</td></tr>`).join("")}</tbody></table></div>
  <h2>参考点の合計</h2>
  <div class="card"><h3>参考点の合計（${fullMax()}点満点）</h3>
    <div class="totals">${R.map(r=>`<div class="trow"><span>${r.id}社</span><div class="track"><div class="fill ${r.id===TOP?"best":""}" data-w="${(r.t/fullMax()*100).toFixed(1)}"></div></div><span class="v">${r.t.toFixed(1)}</span></div>`).join("")}</div>
    <p class="note" style="margin:10px 0 0">${S.D.PERSONAS.length}名の参考点の平均に、算定式による価格点を足した値です。確定点は次の画面で職員がつけます。</p></div>
  <h2>項目ごとの参考点</h2>
  <div class="tcard scroll"><table><thead><tr><th>評価項目</th><th class="num">配点</th>${S.D.BIDDERS.map(b=>`<th class="num">${b.id}社</th>`).join("")}</tr></thead>
    <tbody>${S.D.CRIT.map((c,i)=>`<tr><td>${esc(c.label)}</td><td class="num">${c.max}</td>${S.D.BIDDERS.map(b=>`<td class="num">${critAvg(b.id,i).toFixed(1)}${isSplit(b.id,i)?' <span class="pill warn flag">割れ</span>':""}</td>`).join("")}</tr>`).join("")}
    <tr><td>見積価格（算定式）</td><td class="num">${S.D.PRICE_MAX}</td>${S.D.BIDDERS.map(b=>`<td class="num">${priceScore(b).toFixed(1)}</td>`).join("")}</tr>
    <tr><td><b>合計</b></td><td class="num">${fullMax()}</td>${S.D.BIDDERS.map(b=>`<td class="num"><b>${total(b.id).toFixed(1)}</b></td>`).join("")}</tr></tbody></table></div>
  <h2>価格の妥当性</h2>
  <div class="card"><p style="margin:0">${esc(S.D.priceCheck)}</p></div>
  <h2>寄り合いで見えたこと</h2>
  <div class="grid2 find">
    <div class="card"><h3>共通の見方</h3><ul>${liList(S.D.common)}</ul></div>
    <div class="card"><h3>意見が分かれた点</h3><ul>${liList(S.D.conflicts)}${splits.map(s=>`<li>${s.b}社の「${esc(s.c)}」は評価者間で${s.range}点の開きがある。</li>`).join("")}</ul></div>
    <div class="card"><h3>見落としやすい論点</h3><ul>${liList(S.D.hidden,"<li>特になし</li>")}</ul></div>
    <div class="card"><h3>少数意見（記録に残します）</h3><ul>${minority.map(p=>`<li>${esc(firstName(p))}（${p.pick}社）：${esc(p.concl)}</li>`).join("")||"<li>全員が同じ事業者を推しました。</li>"}</ul></div>
  </div>
  <div class="reco"><h3>寄り合いの推奨：${TOP}社を優先交渉権者とし、次の条件をつける</h3>
    <ol>${liList(S.D.conditions[TOP])}</ol></div>
  ${aggHTML()}`;
}
function aggHTML(){
  const A=S.D.aggregate||{}; if(!A.integrated) return "";
  const votes={}; S.D.PERSONAS.forEach(p=>votes[p.pick]=(votes[p.pick]||[]).concat(firstName(p)));
  const st=A.strategy||{};
  return `<h2>集約と総合推奨</h2>
  <div class="grid2">
    <div class="card"><h3>集約の方法：${esc(A.method||"コンセンサス型")}</h3><p style="margin:0 0 8px;font-size:14.5px">${esc(A.integrated)}</p>
      <h3 style="margin-top:10px">見解の分布</h3><ul style="margin:0;padding-left:1.1em;font-size:14.5px">${S.D.BIDDERS.map(b=>`<li>${b.id}社を推す：${(votes[b.id]||[]).join("、")||"なし"}</li>`).join("")}</ul></div>
    <div class="card"><h3>実行の道筋</h3><dl class="kv"><dt>短期</dt><dd>${esc(st.short||"")}</dd><dt>中期</dt><dd>${esc(st.mid||"")}</dd><dt>長期</dt><dd>${esc(st.long||"")}</dd></dl></div>
  </div>
  ${(A.risks||[]).length?`<h2>リスクと対策</h2><div class="tcard scroll"><table><thead><tr><th>リスク</th><th>起こりやすさ</th><th>影響</th><th>対策</th></tr></thead><tbody>${A.risks.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join("")}</tbody></table></div>`:""}
  ${A.alt?`<div class="card" style="margin-top:14px"><h3>代わりの筋道</h3><p style="margin:0;font-size:14.5px">${esc(A.alt)}</p></div>`:""}
  <p class="note" style="margin-top:14px">この分析は「正解」ではなく、判断を後押しするための参考材料です。最終的な判断は職員が行います。</p>`;
}
