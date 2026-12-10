/* 画面：担当している案件の一覧 */
import { STATIC, openSample, renderSteps, view } from "../app.js";
import { FIXED_OPTS, SAMPLE } from "../data/sample.js";
import { fixedOpts } from "../personas.js";
import { S } from "../state.js";
import { esc } from "../util.js";
import { vForm } from "./form.js";
import { kbLog, vKobo } from "./kobo.js";
import { vNyusatsu } from "./nyusatsu.js";

export function vHome(){
  S.step=-1; renderSteps();
  view.innerHTML=`
  <h1>担当している案件</h1>
  <p class="lead">締切が近い順に並んでいます。提案書の読み込みから、プレゼンの質問づくり、採点、説明の書類づくりまでを一つの流れで進められます。</p>
  <h2>直近の予定（締切が近い順）</h2>
  <div class="tcard scroll"><table><thead><tr><th class="num">残り</th><th>予定</th><th>案件</th><th>いまの状況</th></tr></thead><tbody>
    <tr><td class="num"><span class="pill warn">2日</span></td><td>公募内容の確定（来年度の公募準備）</td><td>移住体験ツアー企画運営業務委託（令和9年度）</td><td>G4との対話を始めるところ</td></tr>
    <tr><td class="num"><span class="pill warn">3日</span></td><td>プレゼン質問の確定・審査員へ共有</td><td>${esc(SAMPLE.CASE.title)}</td><td>提案書を受付済み。読み比べはこれから</td></tr>
    <tr><td class="num"><span class="pill warn">7日</span></td><td>二次審査（プレゼン・ヒアリング）${SAMPLE.CASE.committee}</td><td>${esc(SAMPLE.CASE.title)}</td><td>—</td></tr>
    <tr><td class="num"><span class="pill">14日</span></td><td>審査委員会</td><td>県道橋梁定期点検業務（12橋）</td><td>資料を受付済み</td></tr>
    <tr><td class="num"><span class="pill">21日</span></td><td>審査結果の通知・公表</td><td>${esc(SAMPLE.CASE.title)}</td><td>—</td></tr>
    <tr><td class="num"><span class="pill">28日</span></td><td>提案書の提出期限</td><td>観光案内所の指定管理者選定</td><td>公募中（質問受付が終了）</td></tr>
  </tbody></table></div>
  <h2>案件</h2>
  <div class="cases">
    <button class="case live" id="openKobo" style="border-color:var(--ok)">
      <div class="row"><span class="pill ok">公募づくり</span><span class="pill">公募型プロポーザル（予定）</span></div>
      <h3>移住体験ツアー企画運営業務委託（令和9年度）</h3>
      <div class="row">これまで随意契約。来年度から公募にする</div>
      ${flowDots(0)}<div class="row">G4と目的を言葉にし、実施要領・評価基準のたたき台をつくる</div>
    </button>
    <button class="case live" id="open">
      <div class="row"><span class="pill warn">プレゼンまで7日</span><span class="pill">公募型プロポーザル</span></div>
      <h3>${esc(SAMPLE.CASE.title)}</h3>
      <div class="row">応募3者／提案書・見積書 6点／二次審査 ${SAMPLE.CASE.committee}</div>
      ${flowDots(2)}<div class="row">提案書を受付済み。読み比べと質問づくりはこれから</div>
    </button>
    <button class="case live" id="openK">
      <div class="row"><span class="pill">審査まで14日</span><span class="pill">総合評価落札方式（入札）</span></div>
      <h3>県道橋梁定期点検業務（12橋）</h3><div class="row">応募3者／技術提案書・入札内訳書 6点</div>
      ${flowDots(2)}<div class="row">必須要件のチェックと技術評価の参考点</div></button>
    <div class="case off"><div class="row"><span class="pill">提出期限まで28日</span><span class="pill">公募型プロポーザル</span></div><h3>観光案内所の指定管理者選定</h3><div class="row">応募2者（予定）／デモ対象外</div>${flowDots(0)}</div>
    ${STATIC?"":`<button class="case add" id="add"><h3>＋ 新しい案件で試す</h3><span class="note">案件の概要、必須要件、評価項目、各社の提案要点を入れると、AIがその場で整理と寄り合いを行います。</span></button>`}
  </div>
  <h2>寄り合いに毎回入れる視点（県の固定メンバー）</h2>
  <div class="card"><p style="margin:0 0 10px;font-size:14.5px">高知県として、どの案件でも毎回聞いておきたい視点を最大2つ選べます。選んだ視点は、案件ごとの専門家に加えて寄り合いに必ず入ります。</p>
    <div class="choices" id="fixedBox" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${FIXED_OPTS.map(o=>`<label class="choice ${S.FIXED.includes(o.key)?"sel":""}"><input type="checkbox" value="${o.key}" ${S.FIXED.includes(o.key)?"checked":""}><span><b>${esc(o.label)}</b><br><span class="note">${esc(o.who)}／${esc(o.desc)}</span></span></label>`).join("")}</div>
    <p class="note" id="fixedMsg" style="margin:4px 0 0">いま選んでいる視点：${fixedOpts().map(o=>esc(o.label)).join("、")||"なし"}</p></div>
  <h2>入札・プロポーザル支援AIが引き受ける作業</h2>
  <div class="helps">
    <div class="help"><b>公募づくり</b>G4との対話で目的を言葉にし、実施要領・必須要件・評価基準のたたき台をつくって、寄り合いで点検する</div>
    <div class="help"><b>入札の要件チェック</b>総合評価落札方式で、特記仕様書の必須要件を各社が満たしているかを一覧にする</div>
    <div class="help"><b>提案書の読み比べ</b>評価項目ごとに各社の記載を「記載あり／要確認／記載なし」で並べ、記載箇所を示す</div>
    <div class="help"><b>プレゼン質問の候補</b>要確認・記載なしの点を、審査員がプレゼンで聞く質問にまとめる</div>
    <div class="help"><b>採点の根拠づくり</b>多角的な視点の参考点と理由、割れた項目を示す</div>
    <div class="help"><b>説明の書類</b>選定理由書・結果通知・公表用の評価結果を下書き</div>
    <div class="help"><b>説明の練習</b>評価者との1on1や、議会答弁・事業者対応の練習ができる</div>
    <div class="help"><b>引き継ぎ</b>判断の経緯をログに残し、異動しても追える</div>
  </div>`;
  view.querySelector("#open").addEventListener("click",openSample);
  if(view.querySelector("#add")) view.querySelector("#add").addEventListener("click",()=>{ S.UP={case:[],hist:[],bid:{}}; vForm(); });
  view.querySelector("#openK").addEventListener("click",()=>vNyusatsu());
  view.querySelector("#openKobo").addEventListener("click",()=>{ if(!S.KBLOG.length) kbLog("職員","公募づくりを開始"); vKobo(S.KBS); });
  view.querySelectorAll("#fixedBox input").forEach(cb=>cb.addEventListener("change",()=>{
    if(cb.checked){ S.FIXED.push(cb.value); if(S.FIXED.length>2){ const drop=S.FIXED.shift(); const o=view.querySelector(`#fixedBox input[value="${drop}"]`); if(o) o.checked=false; } }
    else S.FIXED=S.FIXED.filter(k=>k!==cb.value);
    view.querySelectorAll("#fixedBox .choice").forEach(l=>l.classList.toggle("sel",l.querySelector("input").checked));
    view.querySelector("#fixedMsg").textContent="いま選んでいる視点："+(fixedOpts().map(o=>o.label).join("、")||"なし");
  }));
}
function flowDots(cur){
  const F=["公募","提案書の受付","読み比べ・質問づくり","プレゼン・審査","結果通知・契約"];
  return `<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;font-size:11.5px">${F.map((f,i)=>`<span style="padding:1px 8px;border-radius:999px;${i<cur?"background:var(--pri-soft);color:var(--pri)":i===cur?"background:var(--pri);color:var(--pri-ink);font-weight:700":"background:var(--bg);color:var(--sub)"}">${f}</span>`).join("")}</div>`;
}
