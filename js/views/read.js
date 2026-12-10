/* 画面2：提案を並べて読む（必須要件・評価項目ごとの比較・プレゼン質問） */
import { freshPersonas, go, hasLog, log, pain, stPill, view } from "../app.js";
import { runRead } from "../live.js";
import { fixedOpts } from "../personas.js";
import { buildQuestions, mxGap, mxSt, pageRef } from "../scoring.js";
import { S } from "../state.js";
import { copyText, esc, yen } from "../util.js";

export function vRead(){
  if(S.D.mode==="live" && !S.D.reqs){ return runRead(); }
  const tally=id=>{const c={ok:0,partial:0,missing:0}; (S.D.reqs[id]||[]).forEach(r=>c[r[0]]=(c[r[0]]||0)+1); return c;};
  const Q=buildQuestions(); if(!S.QSEL){ S.QSEL={}; S.D.BIDDERS.forEach(b=>S.QSEL[b.id]=(Q[b.id]||[]).map(()=>true)); }
  const qCount=()=>S.D.BIDDERS.reduce((a,b)=>a+(S.QSEL[b.id]||[]).filter(Boolean).length,0);
  const qTotal=S.D.BIDDERS.reduce((a,b)=>a+(Q[b.id]||[]).length,0);
  if(!hasLog("必須要件")){ const t={p:0,m:0}; S.D.BIDDERS.forEach(b=>{const c=tally(b.id); t.p+=c.partial; t.m+=c.missing;}); log("G4+YORI-AI",`必須要件を点検（要確認${t.p}件、記載なし${t.m}件）。プレゼンでの質問候補を${qTotal}件作成`); }
  const fx=fixedOpts();
  const pills=c=>`<span class="pill ok">✓ 記載あり ${c.ok}</span><span class="pill warn">△ 要確認 ${c.partial}</span><span class="pill ng">✕ 記載なし ${c.missing}</span>`;
  view.innerHTML=`
  <h1>提案を並べて読む</h1>
  ${pain("提案書は各社数十ページ。評価項目ごとに該当箇所を探して読み比べるだけで半日かかる。提出後は事業者に自由に問い合わせられないので、不明な点はプレゼンで聞くしかないが、質問を準備する時間がない。","必須要件と評価項目ごとに、各社の記載を「記載あり／要確認／記載なし」で並べ、記載箇所を示します。要確認・記載なしの点は、プレゼンで審査員が聞く質問の候補としてまとめます。")}
  <div class="tabs" role="tablist">
    <button class="tab" role="tab" data-t="req" aria-selected="${S.rTab==="req"}">必須要件のチェック</button>
    <button class="tab" role="tab" data-t="mx" aria-selected="${S.rTab==="mx"}">評価項目ごとの比較</button>
    <button class="tab" role="tab" data-t="q" aria-selected="${S.rTab==="q"}">プレゼン質問の候補（${qTotal}件）</button>
  </div>
  <div id="rbody"></div>
  <div class="modebar"><p><b>YORI-AIの寄り合いを開きます。</b><br><span class="note">詳細モードは7名が各1,500字前後で見解を述べます。標準モードは5名で、要点を短くまとめます。${fx.length?`<br>県の固定メンバー：${fx.map(o=>esc(o.label)).join("、")}を毎回入れます。`:""}</span></p>
    <button class="btn" id="next">詳細モードで開く（7名）</button><button class="btn sub" id="nextStd">標準モードで開く（5名）</button></div>`;
  const body=view.querySelector("#rbody");
  const draw=()=>{
    view.querySelectorAll(".tab").forEach(t=>t.setAttribute("aria-selected",t.dataset.t===S.rTab));
    if(S.rTab==="req"){
      body.innerHTML=`
      <div class="sumrow">${S.D.BIDDERS.map(b=>{const c=tally(b.id);return `<div class="sumbox"><h3>${b.id}社　${esc(b.name)}</h3>
        <div class="row" style="display:flex;gap:6px;flex-wrap:wrap">${pills(c)}</div></div>`;}).join("")}</div>
      <div class="tcard scroll"><table class="req"><thead><tr><th>必須要件</th>${S.D.BIDDERS.map(b=>`<th>${b.id}社</th>`).join("")}</tr></thead>
        <tbody>${S.D.REQS.map((q,i)=>`<tr><td style="min-width:160px"><b>${esc(q)}</b></td>${S.D.BIDDERS.map(b=>{const r=(S.D.reqs[b.id]||[])[i]||["partial","判定なし"];return `<td style="min-width:180px">${stPill(r[0])}<div class="nt">${esc(r[1])}</div></td>`;}).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="hear"><h3>要確認・記載なしの点は、プレゼンでの質問候補にまとめました</h3>
        <p class="note" style="margin:4px 0 10px">提案書の提出後は、事業者に自由に問い合わせることができません。確認が必要な点は、プレゼン・ヒアリングで審査員が質問する候補として整理しています。</p>
        <button class="btn sub" data-goq style="padding:6px 16px;font-size:14px">プレゼン質問の候補を見る（${qTotal}件）</button></div>`;
    } else if(S.rTab==="mx"){
      const t={ok:0,partial:0,missing:0}; S.D.BIDDERS.forEach(b=>S.D.CRIT.forEach((c,i)=>t[mxSt(b.id,i)]++));
      body.innerHTML=`<div class="sumrow"><div class="sumbox" style="flex:1 1 100%"><h3>評価項目ごとの記載状況（${S.D.BIDDERS.length}者 × ${S.D.CRIT.length}項目）</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${pills(t)}</div></div></div>
        <div class="tcard scroll"><table class="mx"><thead><tr><th>評価項目</th>${S.D.BIDDERS.map(b=>`<th>${b.id}社　${esc(b.name)}</th>`).join("")}</tr></thead>
        <tbody>${S.D.CRIT.map((c,i)=>`<tr><td>${esc(c.label)}<div class="note">${c.max}点</div></td>${S.D.BIDDERS.map(b=>{ const tx=(S.D.matrix[b.id]||[])[i]||"—", st=mxSt(b.id,i), gp=mxGap(b.id,i), pr=pageRef(tx);
          return `<td>${stPill(st)}<div style="margin-top:4px">${esc(tx)}</div>${gp?`<div class="nt" style="margin-top:4px;color:var(--warn)"><b>不足：</b>${esc(gp)}</div>`:""}<div class="nt" style="margin-top:2px">記載箇所：${pr?esc(pr):"ページ表記なし"}</div></td>`; }).join("")}</tr>`).join("")}
        <tr><td>見積価格<div class="note">${S.D.PRICE_MAX}点</div></td>${S.D.BIDDERS.map(b=>`<td><b>${yen(b.price)}</b>${S.D.CASE.budget?`<div class="note">上限額の${Math.round(b.price/S.D.CASE.budget*100)}%</div>`:""}</td>`).join("")}</tr></tbody></table></div>
        <p class="note" style="margin-top:8px">各セルは提案書の該当箇所の要約です。「要確認」「記載なし」は採点の減点ではなく、プレゼンで確かめる点の目印です。</p>`;
    } else {
      body.innerHTML=`<div class="notice">提案書の提出後は、事業者に自由に問い合わせることができません。ここに挙げた点は、<b>プレゼン・ヒアリングの場で審査員が質問する候補</b>です。使う質問を選んでコピーし、審査員に配れます。</div>
        ${S.D.BIDDERS.map(b=>`<h2>${b.id}社　${esc(b.name)}（${(Q[b.id]||[]).length}件）</h2>
        <div class="tcard scroll"><table><thead><tr><th style="width:3.5em;white-space:nowrap">使う</th><th style="min-width:130px">関係する項目</th><th style="min-width:280px">質問の候補</th><th style="min-width:200px">聞く理由（提案書の記載）</th></tr></thead>
        <tbody>${(Q[b.id]||[]).map((x,k)=>`<tr><td><input type="checkbox" data-q="${b.id}:${k}" ${S.QSEL[b.id][k]?"checked":""} aria-label="この質問を使う" style="width:18px;height:18px;accent-color:var(--pri)"></td><td><span class="pill pri" style="white-space:normal">${esc(x.about)}</span></td><td>${esc(x.q)}</td><td class="nt">${esc(x.why)}</td></tr>`).join("")||`<tr><td colspan="4">確認が必要な点はありません</td></tr>`}</tbody></table></div>`).join("")}
        <div class="actions"><button class="btn" id="copyQ">選んだ質問をコピー（<span id="qn">${qCount()}</span>件）</button><span class="note" id="qmsg"></span></div>`;
      body.querySelectorAll("[data-q]").forEach(cb=>cb.addEventListener("change",()=>{ const [id,k]=cb.dataset.q.split(":"); S.QSEL[id][+k]=cb.checked; body.querySelector("#qn").textContent=qCount(); }));
      body.querySelector("#copyQ").addEventListener("click",async()=>{
        const txt=S.D.BIDDERS.map(b=>{ const it=(Q[b.id]||[]).filter((x,k)=>S.QSEL[b.id][k]); return it.length?`【${b.id}社　${b.name}】\n`+it.map((x,k)=>`${k+1}. ${x.q}（${x.about}）`).join("\n"):""; }).filter(Boolean).join("\n\n");
        const ok=await copyText(txt);
        body.querySelector("#qmsg").textContent= ok?`${qCount()}件の質問をコピーしました。`:"コピーできませんでした。表から選んで写してください。";
        if(ok && !hasLog("プレゼン質問")) log("職員",`プレゼン質問を${qCount()}件確定し、審査員に共有`);
      });
    }
    const gq=body.querySelector("[data-goq]"); if(gq) gq.addEventListener("click",()=>{ S.rTab="q"; draw(); });
  };
  view.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>{S.rTab=t.dataset.t;draw();}));
  draw();
  const openY=m=>{ if(m!==S.ymode||!S.D.PERSONAS.length){ S.ymode=m; S.D.PERSONAS=freshPersonas(); S.heard=0; S.FINAL=null; S.decision=null; S.reached=Math.min(S.reached,1); S.LOG=S.LOG.filter(l=>!l.text.startsWith("寄り合い")); } go(2); };
  view.querySelector("#next").addEventListener("click",()=>openY("detail"));
  view.querySelector("#nextStd").addEventListener("click",()=>openY("std"));
}
