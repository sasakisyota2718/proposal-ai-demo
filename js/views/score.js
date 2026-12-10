/* 画面4：採点して選ぶ */
import { go, log, pain, view } from "../app.js";
import { bidder, changes, critAvg, finalRank, fullMax, initFinal, priceScore, rank, total } from "../scoring.js";
import { S } from "../state.js";
import { esc, yen } from "../util.js";

export function vScore(){
  initFinal();
  const refTop=rank()[0].id;
  view.innerHTML=`
  <h1>採点して選ぶ</h1>
  ${pain("採点表の集計や転記は手作業。点数を変えた理由が、あとから説明できない。","参考点を見ながら確定点を入力すると、合計と順位がその場で計算されます。参考点から変えた項目と理由は、判断ログに残ります。")}
  <div class="tcard scroll"><table class="score">
    <thead><tr><th>評価項目</th><th class="num">配点</th>${S.D.BIDDERS.map(b=>`<th class="num">${b.id}社</th>`).join("")}</tr></thead>
    <tbody>${S.D.CRIT.map((c,i)=>`<tr><td>${esc(c.label)}</td><td class="num">${c.max}</td>${S.D.BIDDERS.map(b=>`<td class="num"><input class="sc" type="number" min="0" max="${c.max}" step="1" inputmode="numeric" data-b="${b.id}" data-i="${i}" value="${S.FINAL[b.id][i]}" aria-label="${b.id}社 ${esc(c.label)} 確定点" ${S.sealed?"disabled":""}><div class="ref">参考 ${critAvg(b.id,i).toFixed(1)}</div></td>`).join("")}</tr>`).join("")}
    <tr><td>見積価格（算定式）</td><td class="num">${S.D.PRICE_MAX}</td>${S.D.BIDDERS.map(b=>`<td class="num">${priceScore(b).toFixed(1)}</td>`).join("")}</tr>
    <tr><td><b>確定点の合計</b></td><td class="num">${fullMax()}</td>${S.D.BIDDERS.map(b=>`<td class="num"><b id="ft-${b.id}" style="font-size:18px"></b><div class="ref">参考 ${total(b.id).toFixed(1)}</div></td>`).join("")}</tr></tbody></table></div>
  <p class="note" style="margin-top:8px">初期値は参考点の平均を丸めた値です。変更したマスは黄色で表示されます。</p>
  <div class="why" id="why"><label class="lbl" for="whyt">参考点から変えた理由（判断ログに残ります）</label>
    <textarea id="whyt" placeholder="例：プレゼン審査で欠員時の体制について具体的な回答があったため、実施体制を加点した">${esc(S.why)}</textarea></div>
  <h2>選定する事業者</h2>
  <div class="choices" role="radiogroup" aria-label="選定する事業者" id="choices"></div>
  <label class="lbl" for="memo">判断の補足（任意）</label>
  <textarea id="memo" placeholder="例：議会説明の前に、補欠体制を書面で確認する" ${S.sealed?"disabled":""}>${esc(S.note)}</textarea>
  <div class="actions"><button class="btn" id="rec" ${S.decision?"":"disabled"}>記録して、説明の書類をつくる</button></div>`;
  const refresh=()=>{
    const FR=finalRank();
    FR.forEach(r=>{ const el=document.getElementById("ft-"+r.id); if(el) el.textContent=r.t.toFixed(1); });
    view.querySelectorAll(".sc").forEach(inp=>inp.classList.toggle("chg",S.FINAL[inp.dataset.b][+inp.dataset.i]!==Math.round(critAvg(inp.dataset.b,+inp.dataset.i))));
    document.getElementById("why").classList.toggle("show",changes().length>0);
    document.getElementById("choices").innerHTML=FR.map((r,k)=>{const b=bidder(r.id);return `<label class="choice ${S.decision===b.id?"sel":""}">
      <input type="radio" name="pick" value="${b.id}" ${S.decision===b.id?"checked":""} ${S.sealed?"disabled":""}>
      <span><b>${b.id}社　${esc(b.name)}</b><br><span class="note">確定点 ${r.t.toFixed(1)}点${k===0?"（1位）":""}　見積 ${yen(b.price)}${b.id===refTop?"　／　寄り合いの推奨":""}</span></span></label>`;}).join("");
    document.querySelectorAll("input[name=pick]").forEach(r=>r.addEventListener("change",()=>{ S.decision=r.value; document.querySelectorAll(".choice").forEach(c=>c.classList.toggle("sel",c.querySelector("input").checked)); document.getElementById("rec").disabled=false; }));
  };
  refresh();
  view.querySelectorAll(".sc").forEach(inp=>inp.addEventListener("input",()=>{
    const i=+inp.dataset.i, max=S.D.CRIT[i].max; let v=Math.round(Number(inp.value)); if(!isFinite(v)) v=0; v=Math.max(0,Math.min(max,v));
    S.FINAL[inp.dataset.b][i]=v; if(inp.value!==""&&String(v)!==inp.value) inp.value=v; refresh();
  }));
  view.querySelector("#whyt").addEventListener("input",e=>S.why=e.target.value);
  view.querySelector("#memo").addEventListener("input",e=>S.note=e.target.value);
  view.querySelector("#rec").addEventListener("click",()=>{
    S.LOG=S.LOG.filter(l=>!(l.by==="職員"&&(l.text.startsWith("確定点")||/社を選定/.test(l.text))));
    const ch=changes();
    log("職員",ch.length?`確定点を入力（参考点から${ch.length}項目を調整：${ch.map(c=>`${c.b}社「${c.c}」${c.from}→${c.to}`).join("、")}）${S.why?`。理由：${S.why}`:""}`:"確定点を入力（参考点のとおり）");
    const FT=finalRank()[0].id;
    log("職員",`${S.decision}社を選定${S.decision!==refTop?`（寄り合いの推奨${refTop}社と異なる）`:""}${S.decision!==FT?`（確定点1位${FT}社と異なる）`:""}${S.note?`。補足：${S.note}`:""}`);
    go(4);
  });
}
