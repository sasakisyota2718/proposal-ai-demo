/* 画面5：説明の書類をつくる（選定理由書・結果通知・公表用・判断ログ） */
import { go, log, pain, reduce, resetSample, view } from "../app.js";
import { wireTalk } from "../oneonone.js";
import { bName, bidder, finalRank, fullMax, priceScore, total } from "../scoring.js";
import { S } from "../state.js";
import { copyText, esc, todayJa, yen } from "../util.js";

function docReason(id){
  const FR=finalRank(), FTOP=FR[0].id, b=bidder(id);
  const ds=todayJa();
  const views=S.D.PERSONAS.map(p=>p.role.split(/[／/（(]/)[0]).filter(Boolean).join("、");
  const others=FR.filter(r=>r.id!==id); const conds=S.D.conditions[id]||[];
  let n=0; const no=()=>["一","二","三","四","五","六","七","八","九","十"][n++];
  return `<div class="doc" id="doc"><div class="date">${ds}</div><h2>選定理由書（案）</h2>
    <h4>${no()}　件名</h4><p>${esc(S.D.CASE.title)}</p>
    <h4>${no()}　選定方法</h4><p>${esc(S.D.CASE.method||"提案評価")}により、応募のあった${S.D.BIDDERS.length}者の提案について、仕様書の必須要件の充足を確認したうえで、評価項目（${fullMax()}点満点）に基づき評価を行った。評価にあたっては、G4+YORI-AIにより${esc(views)}の各視点からの参考点と論点の整理を得たうえで、職員が確定点をつけた。見積価格は算定式により機械的に点数化した。</p>
    <h4>${no()}　評価結果</h4><table><thead><tr><th>事業者</th><th class="num">確定点</th><th class="num">参考点</th></tr></thead><tbody>${FR.map(r=>`<tr><td>${r.id}　${esc(bName(r.id))}</td><td class="num">${r.t.toFixed(1)}</td><td class="num">${total(r.id).toFixed(1)}</td></tr>`).join("")}</tbody></table>
    <h4>${no()}　選定した事業者</h4><p>${b.id}　${esc(b.name)}（見積額 ${yen(b.price)}）</p>
    <h4>${no()}　選定の理由</h4><p>${esc(S.D.reasons[id]||"")}</p>${id!==FTOP?`<p>なお、確定点では${FTOP}社が上位であったが、上記の理由を重視し、職員の判断により本事業者を選定した。</p>`:""}
    <h4>${no()}　価格の妥当性</h4><p>${esc(S.D.priceCheck)}</p>
    <h4>${no()}　選定しなかった事業者と理由</h4>${others.map(r=>`<p>${r.id}　${esc(bName(r.id))}：${esc((S.D.rejects[r.id]||"").replace(/。$/,""))}。</p>`).join("")}
    ${conds.length?`<h4>${no()}　契約にあたっての条件</h4>${conds.map((x,i)=>`<p>（${i+1}）${esc(x.replace(/。$/,""))}。</p>`).join("")}`:""}
    <h4>${no()}　評価の公正性について</h4><p>AIの参考点は判断材料として用い、確定点と選定は職員が行った。評価者間で参考点に大きな開きが生じた項目、少数意見、参考点と確定点の差はすべて判断ログに記録し、照会に応じて開示できる。</p></div>`;
}
function docNotice(){
  const FR=finalRank(); const top=FR[0].t; const others=FR.filter(r=>r.id!==S.decision);
  const ds=todayJa();
  return others.map(r=>`<div class="doc" style="margin-bottom:18px"><div class="date">${ds}</div>
    <div class="to">${esc(bName(r.id))}　御中</div>
    <h2 style="font-size:17px;letter-spacing:.05em">審査結果について（通知）</h2>
    <p>先般ご応募いただいた「${esc(S.D.CASE.title)}」${esc(S.D.CASE.method||"")}について、審査の結果、貴社は優先交渉権者に選定されませんでしたので通知します。</p>
    <p>貴社の評価点：${r.t.toFixed(1)}点（${FR.findIndex(x=>x.id===r.id)+1}位／${FR.length}者中）<br>最高評価点：${top.toFixed(1)}点</p>
    <p>主な理由：${esc((S.D.rejects[r.id]||"").replace(/。$/,""))}。</p>
    <p>評価の内容についてご不明な点がある場合は、本通知の日の翌日から起算して7日以内に、企画課までお問い合わせください。</p></div>`).join("");
}
function docPublic(){
  const FR=finalRank();
  const nm=(id,k)=> (S.maskNames && id!==S.decision) ? `${["","甲","乙","丙","丁","戊"][k]||""}者` : esc(bName(id));
  let k=0;
  return `<label class="chk"><input type="checkbox" id="mask" ${S.maskNames?"checked":""}> 選定されなかった事業者の名称を伏せる</label>
  <div class="tcard scroll"><table><thead><tr><th>事業者</th>${S.D.CRIT.map(c=>`<th class="num">${esc(c.label)}<br>（${c.max}）</th>`).join("")}<th class="num">価格<br>（${S.D.PRICE_MAX}）</th><th class="num">合計<br>（${fullMax()}）</th><th>結果</th></tr></thead>
  <tbody>${FR.map(r=>{const b=bidder(r.id); const label=r.id===S.decision?esc(b.name):nm(r.id,++k); return `<tr><td>${label}</td>${S.FINAL[r.id].map(v=>`<td class="num">${v}</td>`).join("")}<td class="num">${priceScore(b).toFixed(1)}</td><td class="num"><b>${r.t.toFixed(1)}</b></td><td>${r.id===S.decision?'<span class="pill ok">優先交渉権者</span>':""}</td></tr>`;}).join("")}</tbody></table></div>
  <p class="note" style="margin-top:8px">県のホームページで公表する評価結果の表です。公表の範囲は県の方針に合わせて調整してください。</p>`;
}
function docLog(){
  return `<ol class="log">${S.LOG.map(l=>`<li class="${l.by==="職員"?"human":""}"><span class="t">${esc(l.t)}</span><span class="pill ${l.by==="職員"?"ok":"pri"} by">${esc(l.by)}</span><div>${esc(l.text)}</div></li>`).join("")}</ol>
  <p class="note">AIが行ったこと（青）と、職員が判断したこと（緑）を分けて記録します。監査や議会からの照会、担当者の異動時の引き継ぎに使えます。</p>`;
}
export function vDocs(){
  if(!S.decision){ go(3); return; }
  view.innerHTML=`
  <h1>説明の書類をつくる</h1>
  ${pain("選定理由書、選ばれなかった事業者への通知、ホームページでの公表。同じ内容を何度も書き直している。問い合わせや監査にも備えておきたい。","確定点と選定にもとづいて、説明に必要な書類をまとめて下書きします。判断の経緯はログとして残り、異動後も引き継げます。")}
  <div class="tabs" role="tablist">
    <button class="tab" data-t="reason">選定理由書</button>
    <button class="tab" data-t="notice">結果通知（${S.D.BIDDERS.length-1}通）</button>
    <button class="tab" data-t="public">公表用の評価結果</button>
    <button class="tab" data-t="log">判断ログ</button>
  </div>
  <div id="dbody"></div>
  <div class="g4"><div class="who4"><span class="g4mk">G4</span>説明の前に、一度声に出して練習しませんか</div>
    <div class="peeps"><button class="peep" data-practice="giin">🏛 議会で答弁する練習</button><button class="peep" data-practice="vendor">📞 選ばれなかった事業者への説明の練習</button></div></div>
  <div class="actions"><button class="btn sub" id="copy">この書類をコピー</button><button class="btn" id="seal" ${S.sealed?"disabled":""}>この内容で決裁に回す</button><span class="note" id="copied" aria-live="polite"></span></div>
  <div id="result"></div>`;
  const body=view.querySelector("#dbody");
  const draw=()=>{
    view.querySelectorAll(".tab").forEach(t=>t.setAttribute("aria-selected",t.dataset.t===S.dTab));
    body.innerHTML= S.dTab==="reason"?docReason(S.decision): S.dTab==="notice"?docNotice(): S.dTab==="public"?docPublic(): docLog();
    const m=body.querySelector("#mask"); if(m) m.addEventListener("change",()=>{S.maskNames=m.checked;draw();});
  };
  view.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>{S.dTab=t.dataset.t;draw();}));
  draw(); wireTalk(view);
  view.querySelector("#copy").addEventListener("click",async()=>{
    const m=document.getElementById("copied");
    m.textContent=(await copyText(body.innerText))?"コピーしました。":"この環境ではコピーできません。書類を選択してコピーしてください。";
  });
  view.querySelector("#seal").addEventListener("click",()=>{ S.sealed=true; log("職員","書類を確認し、決裁に回付"); vDocs(); });
  if(S.sealed) showResult();
}
function showResult(){
  document.getElementById("result").innerHTML=`<div class="final">
    <div class="stamp ${reduce?"":"enter"}" aria-label="決裁に回しました">決裁<br>回付済</div>
    <div class="card" style="padding-right:140px"><h3>決裁に回しました</h3>
      <p style="margin:0;font-size:15px">選定：${S.decision}社　${esc(bName(S.decision))}<br><span class="note">選定理由書・結果通知・公表用の評価結果・判断ログがそろっています。</span></p></div></div>
  <h2>この流れで変わること</h2>
  <div class="effect">
    <div><b>読み比べが速い</b>評価項目ごとに各社の記載が並び、必須要件の漏れも先にわかる</div>
    <div><b>同じ基準で見られる</b>担当者が代わっても、同じ項目と多角的な視点で比べられる</div>
    <div><b>書き直しが減る</b>理由書・通知・公表資料を一度にそろえられる</div>
    <div><b>経緯が残る</b>AIの参考点と職員の判断が分けて記録され、異動後も追える</div>
  </div>
  <div class="actions"><button class="btn sub" id="again">担当案件の一覧へ戻る</button></div>`;
  document.getElementById("again").addEventListener("click",()=>{ resetSample(); go(-1); });
}
