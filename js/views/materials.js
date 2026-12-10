/* 画面1：材料をそろえる */
import { go, pain, view, wireHome } from "../app.js";
import { fullMax } from "../scoring.js";
import { S } from "../state.js";
import { esc, liList, lines, yen } from "../util.js";

const ICON={doc:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
  list:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/></svg>',
  clock:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  voice:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>'};
export function vMaterials(){
  const h=lines(S.D.CASE.history), v=lines(S.D.CASE.voices);
  view.innerHTML=`
  <a href="#" class="back" id="home">担当案件の一覧へ</a>
  <h1>${esc(S.D.CASE.title)}</h1>
  ${pain("仕様書、各社の提案書、過去の発注資料、窓口の声がばらばらの場所にあり、集めるだけで時間がかかる。前任者がどう判断したかは、本人の頭の中にしか残っていない。","評価に使う材料を一か所にそろえます。過去の発注実績や現場の声も、提案書と同じ土台で読み込みます。")}
  <div class="grid2">
    <div class="card"><h3>案件の概要</h3><dl class="kv">
      <dt>方式</dt><dd>${esc(S.D.CASE.method)||"—"}</dd>
      <dt>上限額</dt><dd>${S.D.CASE.budget?yen(S.D.CASE.budget)+"（税込）":"—"}</dd>
      <dt>期間</dt><dd>${esc(S.D.CASE.period)||"—"}</dd>
      <dt>評価委員会</dt><dd>${esc(S.D.CASE.committee)||"—"}</dd></dl>
      <p class="note" style="margin:10px 0 0">${esc(S.D.CASE.purpose)}</p></div>
    <div class="card"><h3>評価項目と配点（${fullMax()}点）</h3>
      <table><tbody>${S.D.CRIT.map(c=>`<tr><td style="padding:5px 0">${esc(c.label)}</td><td class="num" style="padding:5px 0">${c.max}点</td></tr>`).join("")}
      <tr><td style="padding:5px 0">見積価格（算定式）</td><td class="num" style="padding:5px 0">${S.D.PRICE_MAX}点</td></tr></tbody></table></div>
  </div>
  <h2>読み込んだ材料</h2>
  <div class="grid2">
    <div class="card mat"><span class="ic">${ICON.doc}</span><div><h3>各社の提案書</h3>
      <div class="files">${S.D.BIDDERS.map(b=>(b.docs&&b.docs.length)?b.docs.map(x=>`<span class="file">${b.id}社　${esc(x.name)}<span class="pill ok">${esc(x.kind)}${x.pages?` ${x.pages}ページ`:""}</span></span>`).join(""):`<span class="file">${b.id}社 ${S.D.mode==="live"?"提案の要点（入力）":"提案書"}${b.pages?`（${b.pages}ページ）`:""}<span class="pill ok">読込済</span></span>`).join("")}</div>
      ${((S.D.CASE.docs||[]).length||(S.D.CASE.histDocs||[]).length)?`<h3 style="margin-top:14px">案件・実績の資料</h3><div class="files">${[...(S.D.CASE.docs||[]),...(S.D.CASE.histDocs||[])].map(x=>`<span class="file">${esc(x.name)}<span class="pill ok">${esc(x.kind)}${x.pages?` ${x.pages}ページ`:""}</span></span>`).join("")}</div>`:""}</div></div>
    <div class="card mat"><span class="ic">${ICON.list}</span><div><h3>仕様書の必須要件（${S.D.REQS.length}件）</h3>
      <ul>${liList(S.D.REQS,"<li>入力なし</li>")}</ul></div></div>
    <div class="card mat"><span class="ic">${ICON.clock}</span><div><h3>過去の発注実績</h3>
      <ul>${liList(h,"<li>入力なし</li>")}</ul></div></div>
    <div class="card mat"><span class="ic">${ICON.voice}</span><div><h3>現場の声</h3>
      <ul>${liList(v,"<li>入力なし</li>")}</ul></div></div>
  </div>
  <div class="actions"><button class="btn" id="next">提案を並べて読む</button></div>`;
  wireHome();
  view.querySelector("#next").addEventListener("click",()=>go(1));
}
