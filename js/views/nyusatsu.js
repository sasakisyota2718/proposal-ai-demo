/* 画面：入札（総合評価落札方式）の必須要件チェック */
import { go, pain, renderSteps, scrollTop, stPill, view, wireHome } from "../app.js";
import { NY } from "../data/nyusatsu.js";
import { S } from "../state.js";
import { esc, liList, r1, sum, yen } from "../util.js";

let NYOPEN=false;
export function vNyusatsu(){
  S.step=-1; renderSteps(); scrollTop();
  const T=b=>sum(b.tech), minP=Math.min(...NY.bidders.map(b=>b.price)), ps=b=>r1(minP/b.price*NY.pmax);
  const fail=b=>b.r.some(x=>x[0]==="ng");
  const rows=NY.bidders.map(b=>({b,t:T(b),p:ps(b),all:r1(T(b)+ps(b))})).sort((x,y)=>(fail(x.b)-fail(y.b))||(NYOPEN?y.all-x.all:y.t-x.t));
  const techMax=sum(NY.crit.map(c=>c.max)), allOf=id=>rows.find(x=>x.b.id===id).all;
  const low=NY.bidders.reduce((a,b)=>b.price<a.price?b:a);
  const pillN=s=>s==="ng"?`<span class="pill ng"><span aria-hidden="true">✕</span>満たさない疑い</span>`:stPill(s);
  view.innerHTML=`<a href="#" class="back" id="home">担当案件の一覧へ</a>
  <div class="row" style="display:flex;gap:8px;flex-wrap:wrap"><span class="pill">${esc(NY.method)}</span><span class="pill">土木事務所</span><span class="pill warn">評価委員会まで14日</span></div>
  <h1>${esc(NY.title)}</h1>
  ${pain("技術職員は1名。3社の技術提案書が特記仕様書の必須要件を満たしているかを、一つずつ照らし合わせるだけで時間がかかる。見落とせば、要件を満たさない事業者が落札するおそれがある。","必須要件を各社が満たしているかを一覧にし、満たさない疑いがある点を先に示します。技術評価の参考点と理由を添え、開札後に価格点を合わせた総合評価点を示します。")}
  <div class="card" style="border-left:5px solid var(--pri)"><h3 style="margin-top:0">プロポーザルとの違い</h3>
    <ul style="margin:0"><li>入札は、仕様が決まっていて、<b>必須要件を満たすことが前提</b>です。満たさない場合は点数ではなく、失格かどうかの判断になります。</li>
    <li>総合評価落札方式では、技術評価を先に済ませ、<b>開札で価格を合わせて</b>落札者を決めます。プロポーザルのように選んだ後で仕様を詰めることはしません。</li>
    <li>そのため、このAIは「どの提案が良いか」よりも先に、<b>要件の抜けと、確認すべき点</b>を示します。</li></ul></div>
  <div class="grid2" style="margin-top:16px">
    <div class="card"><h3 style="margin-top:0">案件の概要</h3><dl class="kv"><dt>予定価格の上限</dt><dd>${yen(NY.cap)}（税込）</dd><dt>履行期間</dt><dd>${esc(NY.period)}</dd><dt>評価委員会</dt><dd>${esc(NY.committee)}</dd><dt>開札</dt><dd>${esc(NY.open)}</dd></dl></div>
    <div class="card"><h3 style="margin-top:0">過去の発注と現場の声</h3><ul style="margin:0;font-size:14.5px">${liList(NY.hist.concat(NY.voices))}</ul></div></div>
  <h2>必須要件のチェック</h2>
  <div class="tcard scroll"><table><thead><tr><th>必須要件（特記仕様書）</th>${NY.bidders.map(b=>`<th>${b.id}社 ${esc(b.name)}<br><span class="note">${esc(b.place)}</span></th>`).join("")}</tr></thead><tbody>
  ${NY.reqs.map((rq,i)=>`<tr><td><b>${i+1}</b>　${esc(rq)}</td>${NY.bidders.map(b=>`<td>${pillN(b.r[i][0])}<br><span style="font-size:13.5px">${esc(b.r[i][1])}</span></td>`).join("")}</tr>`).join("")}
  </tbody></table></div>
  <div class="card" style="margin-top:12px;border-left:5px solid var(--ng)"><b style="color:var(--ng)">要件を満たさない疑い：B社（必須要件2）</b><br>ドローン撮影を主とする計画で、法定の近接目視を満たさないおそれがあります。AI画像解析による定量化は土木事務所の悩み（読み解きに時間がかかる）に応える魅力的な提案ですが、まず適合性を確認する必要があります。</div>
  <h2>評価委員会の前に確認すること</h2>
  <div class="tcard scroll"><table><thead><tr><th>対象</th><th>確認すること</th><th>理由</th></tr></thead><tbody>${NY.checks.map(c=>`<tr><td>${esc(c.about)}</td><td>${esc(c.q)}</td><td><span class="note">${esc(c.why)}</span></td></tr>`).join("")}</tbody></table></div>
  <h2>技術評価の参考点${NYOPEN?"と総合評価点":""}</h2>
  <p class="note">AIの点数は参考点です。確定点は評価委員会が決めます。${NYOPEN?"":"価格は開札まで見えない前提で、技術評価だけを示しています。"}</p>
  <div class="tcard scroll"><table><thead><tr><th>事業者</th>${NY.crit.map(c=>`<th class="num">${esc(c.label)}<br><span class="note">${c.max}点</span></th>`).join("")}<th class="num">技術点<br><span class="note">${techMax}点</span></th>${NYOPEN?`<th class="num">入札価格</th><th class="num">価格点<br><span class="note">${NY.pmax}点</span></th><th class="num">総合評価点</th>`:""}</tr></thead><tbody>
  ${rows.map(x=>`<tr><td><b>${x.b.id}社</b> ${esc(x.b.name)}${fail(x.b)?`<br><span class="pill ng">要件の確認が必要</span>`:""}</td>${x.b.tech.map((v,i)=>`<td class="num" title="${esc(x.b.why[i])}">${v}</td>`).join("")}<td class="num"><b>${x.t}</b></td>${NYOPEN?`<td class="num">${yen(x.b.price)}</td><td class="num">${x.p}</td><td class="num"><b>${x.all}</b></td>`:""}</tr>`).join("")}
  </tbody></table></div>
  <details class="card" style="margin-top:12px"><summary><b>参考点の理由を見る</b></summary>${NY.bidders.map(b=>`<h3>${b.id}社 ${esc(b.name)}</h3><ul>${NY.crit.map((c,i)=>`<li><b>${esc(c.label)}（${b.tech[i]}/${c.max}）</b>：${esc(b.why[i])}</li>`).join("")}</ul>`).join("")}</details>
  ${NYOPEN?`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">開札後の整理</h3><ul style="margin:0"><li>価格は${NY.bidders.length}社とも予定価格の上限（${yen(NY.cap)}）以内。最も低いのは${low.id}社（${yen(low.price)}、上限の${Math.round(low.price/NY.cap*100)}%）。</li><li>B社が必須要件2を満たさないと判断された場合、総合評価点にかかわらず落札者にはなりません。</li><li>A社とC社の総合評価点の差は${r1(allOf("A")-allOf("C"))}点。技術点ではA社、価格点と地域精通度ではC社が上回ります。</li><li>前回（2021年度）の契約額9,570千円と比べ、今回は3社とも高い水準です。他県（15橋・13,200千円）とあわせて、予定価格の根拠を説明できるようにしておきます。</li></ul></div>`:""}
  <div class="actions">${NYOPEN?`<button class="btn sub" id="nyClose">開札前の表示に戻す</button>`:`<button class="btn" id="nyOpen">開札する（価格点を加える）</button>`}<button class="btn sub" id="nyHome">担当案件の一覧へ</button></div>`;
  wireHome();
  view.querySelector("#nyHome").addEventListener("click",()=>go(-1));
  const o=view.querySelector("#nyOpen"); if(o) o.addEventListener("click",()=>{ NYOPEN=true; vNyusatsu(); });
  const c=view.querySelector("#nyClose"); if(c) c.addEventListener("click",()=>{ NYOPEN=false; vNyusatsu(); });
}
