/* 画面：公募づくり（G4との対話 → たたき台 → 寄り合い点検 → 確定） */
import { go, openSample, pain, reduce, renderSteps, scrollTop, view, wireHome } from "../app.js";
import { avatarSVG } from "../avatar.js";
import { KB0, KB_FIX, KB_SUM, KB_TALK } from "../data/kobo.js";
import { fixedOpts } from "../personas.js";
import { S } from "../state.js";
import { clone, copyText, esc, liList, now, sum, yen } from "../util.js";

let KBTALK=0;
let KBAPPLY=new Set();
let KBTAB="yoryo";
let KBMAX=null;
function kbDraft(){ const d=clone(KB0); KB_FIX.forEach(f=>{ if(KBAPPLY.has(f.key)) f.apply(d); }); if(KBMAX) d.crit.forEach((c,i)=>{ if(KBMAX[i]!=null) c.max=KBMAX[i]; }); return d; }
const srcTag=s=>s?`<span class="pill" style="font-size:11.5px">${esc(s)}</span>`:"";
const addTag=s=>s?`<span class="pill ok" style="font-size:11.5px">寄り合いで追加（${esc(s)}）</span>`:"";
const KB_STEPS=["G4と目的を言葉にする","たたき台をつくる","寄り合いで点検する","確定して公告へ"];
function kbNav(){
  return `<nav class="kbnav" aria-label="公募づくりの流れ">${KB_STEPS.map((s,i)=>`<button class="kbst ${i===S.KBS?"now":(i<S.KBS?"done":"")}" data-k="${i}" ${i<=S.KBS?"":"disabled"}><span class="c">${i<S.KBS?"✓":i+1}</span>${s}</button>`).join("")}</nav>`;
}
export function vKobo(i){
  if(i!=null) S.KBS=i;
  S.step=-1; renderSteps(); scrollTop();
  const d=kbDraft();
  let body="";
  if(S.KBS===0){
    body=`${pain("公募は数年に一度しか担当しない。何を書けばいいか分からず、前回の要領や他の自治体の公募を写すことになりがち。目的があいまいなまま評価基準を決めると、審査で点が割れ、選んだ理由も説明しにくい。","G4が問いかけて、事業の目的と、評価で何を重く見るかを言葉にします。ここで出た言葉が、そのまま公募のたたき台の材料になります。")}
    <div class="card"><h3 style="margin-top:0">G4との対話（移住促進担当）</h3>
      <div class="chatwrap">${KB_TALK.slice(0,Math.min(KBTALK+1,KB_TALK.length)).map((t,k)=>`<div class="msg g4m"><span class="lb">G4</span>${esc(t.g4)}</div>${k<KBTALK?`<div class="msg me"><span class="lb" style="color:inherit;opacity:.85">職員</span>${esc(t.me)}</div>`:""}`).join("")}</div>
      <div class="actions" style="margin-top:14px">${KBTALK<KB_TALK.length?`<button class="btn sub" id="kbAns">職員の答えを表示</button>`:""}</div>
    </div>
    ${KBTALK>=KB_TALK.length?`<div class="card" style="margin-top:16px;border-left:5px solid var(--pri)"><h3 style="margin-top:0">G4の整理：対話から見えてきたこと</h3><ul>${liList(KB_SUM)}</ul>
      <p class="note" style="margin:0">あわせて、現場ヒアリングメモ（相談窓口・商工会）と過去の発注実績（2025年度 随意契約 1,650千円）を材料として読み込みました。</p></div>
      <div class="actions"><button class="btn" id="kbNext">この内容でたたき台をつくる</button></div>`:""}`;
  } else if(S.KBS===1||S.KBS===3){
    const isFinal=S.KBS===3;
    const tabs=[["yoryo","実施要領"],["reqs","仕様書の必須要件"],["items","提案書の記載項目"],["crit","評価基準と配点"]];
    const qmax=sum(d.crit.map(c=>c.max)), tot=qmax+d.price;
    let tb="";
    if(KBTAB==="yoryo"){
      tb=`<dl class="kv">
        <dt>業務名</dt><dd>${esc(d.title)}</dd>
        <dt>趣旨</dt><dd>${esc(d.purpose)}${d.why?`<br>${esc(d.why)} ${addTag(d.whyAdd)}`:""}</dd>
        <dt>方式</dt><dd>${esc(d.method)}</dd>
        <dt>提案上限額</dt><dd>${yen(d.budget)}（税込） ${srcTag("過去の発注")}<br><span class="note">2025年度（随意契約）1,650千円。回数・内容の充実分を見込む</span></dd>
        ${d.fee?`<dt>参加者負担金</dt><dd>${esc(d.fee)} ${addTag(d.feeAdd)}</dd>`:""}
        <dt>履行期間</dt><dd>${esc(d.period)}</dd>
        <dt>参加資格</dt><dd><ul style="margin:0;padding-left:1.2em">${d.qual.map(q=>`<li>${esc(q.t)} ${q.add?addTag(q.add):srcTag(q.src)}</li>`).join("")}</ul></dd>
      </dl>
      <h3>日程</h3><div class="tcard scroll"><table><tbody>${d.sched.map(s=>`<tr><td>${esc(s[0])}</td><td>${esc(s[1])} ${s[2]?`<span class="pill ok" style="font-size:11.5px">寄り合いで変更（大西）</span>`:""}</td></tr>`).join("")}</tbody></table></div>`;
    } else if(KBTAB==="reqs"){
      tb=`<p class="note">提案書に対応方法を必ず書いてもらう項目です。審査の画面では、各社がこれを満たしているかを「記載あり／要確認／記載なし」で点検します。</p><ol>${d.reqs.map(r=>`<li>${esc(r.t)} ${r.add?addTag(r.add):srcTag(r.src)}</li>`).join("")}</ol>`;
    } else if(KBTAB==="items"){
      tb=`<p class="note">評価項目と対応がわかるよう、この順に見出しをつけて書いてもらいます。</p><ol>${d.items.map(r=>`<li>${esc(r.t)} ${r.add?addTag(r.add):srcTag(r.src)}</li>`).join("")}</ol>`;
    } else {
      tb=`<p class="note">配点は${isFinal?"確定済みです":"その場で変えられます。合計が100点になるように調整してください"}。価格以外は5段階（A 100%〜E 0%）で評価し、委員の平均を評価点とします。</p>
      <div class="tcard scroll"><table><thead><tr><th>評価項目</th><th>評価の視点</th><th class="num">配点</th></tr></thead><tbody>
      ${d.crit.map((c,k)=>`<tr><td><b>${esc(c.label)}</b><br>${c.add?addTag(c.add):srcTag(c.src)}</td><td>${esc(c.view)}</td><td class="num">${isFinal?`${c.max}点`:`<input type="number" min="0" max="50" step="5" value="${c.max}" data-m="${k}" class="kbmax" aria-label="${esc(c.label)}の配点">`}</td></tr>`).join("")}
      <tr><td><b>見積価格</b></td><td>最低見積額 ÷ 当該見積額 × ${d.price}</td><td class="num">${d.price}点</td></tr>
      <tr><td colspan="2" style="text-align:right"><b>合計</b></td><td class="num"><b id="kbTot" style="color:${tot===100?"var(--ok)":"var(--ng)"}">${tot}点</b></td></tr></tbody></table></div>`;
    }
    const n=KBAPPLY.size;
    body=`${isFinal?"":pain("たたき台を一からつくるには、要領・仕様・評価基準の3つを、目的と食い違わないように書く必要がある。前回の写しでは、今回の目的に合わない評価項目が残りやすい。","対話で決めた目的と、ヒアリングメモ・過去の発注実績から、実施要領・必須要件・提案書の記載項目・評価基準のたたき台をつくります。各項目に、どの材料から来たかを示します。")}
    ${isFinal?`<div class="card" style="border-left:5px solid var(--ok)"><h3 style="margin-top:0">公募の内容を確定しました</h3><p style="margin:0">寄り合いの指摘を${n}件反映しました。下のタブで最終版を確認できます。確定した評価項目と必須要件は、提案書が届いたあとの審査（読み比べ・プレゼン質問・採点・選定理由書）にそのまま使われます。</p></div>`:""}
    <div class="tabs" role="tablist" style="margin-top:18px">${tabs.map(t=>`<button class="tab" role="tab" data-kt="${t[0]}" aria-selected="${KBTAB===t[0]}">${t[1]}</button>`).join("")}</div>
    <div class="card">${tb}</div>
    ${isFinal?`<h2>公告文の下書き</h2><div class="card"><pre class="kbpre" id="kbNotice">${esc(kbNotice(d))}</pre><div class="actions" style="margin-top:8px"><button class="btn sub" id="kbCopy">下書きをコピー</button><span class="note" id="kbCopied"></span></div></div>
      <h2>判断の記録</h2><div class="tcard scroll"><table><thead><tr><th>時刻</th><th>だれが</th><th>内容</th></tr></thead><tbody>${S.KBLOG.map(l=>`<tr><td class="num">${esc(l.t)}</td><td>${esc(l.by)}</td><td>${esc(l.text)}</td></tr>`).join("")}</tbody></table></div>
      <div class="actions"><button class="btn" id="kbToReview">提案書が届いたら：審査の画面の例を見る</button><button class="btn sub" id="kbHome">担当案件の一覧へ</button></div>`
     :`<div class="actions"><button class="btn" id="kbNext">寄り合いで点検する</button><span class="note">点検の前でも、配点はここで変えられます。</span></div>`}`;
  } else if(S.KBS===2){
    const fk=S.FIXED;
    const isF=f=>!!(f.fixedKey&&fk.includes(f.fixedKey));
    const ord=KB_FIX.filter(isF).concat(KB_FIX.filter(f=>!isF(f)));
    body=`${pain("公募は職員だけで書くため、使う人・応募する事業者・議会から見た抜けや偏りに、公告してから気づく。質問が殺到したり、応募が1者だけになったりする。","住民・利用者・財政・議会・応募する事業者・調達の専門家の視点で、公募そのものを点検します。指摘を「反映する」と、たたき台がその場で書き換わります。")}
    <p class="note">県の固定メンバー（${fixedOpts().map(o=>esc(o.label)).join("、")||"なし"}）に、この案件に合わせた視点を加えています。反映するかどうかは職員が決めます。</p>
    <div class="kbfix">${ord.map(f=>{ const on=KBAPPLY.has(f.key); return `<div class="card kbf ${on?"on":""}">
      <div class="kbf-h"><span class="kbf-av">${avatarSVG(Object.assign({},f.p))}</span><div><b>${esc(f.p.name)}</b>（${f.p.age}）${isF(f)?` <span class="pill pri" style="font-size:11.5px">県の固定メンバー</span>`:""}<br><span class="note">${esc(f.p.role)}／${esc(f.view)}の視点</span></div></div>
      <p style="margin:8px 0">「${esc(f.say)}」</p>
      <div class="kbf-fix"><b>修正の提案</b>${esc(f.fix)}</div>
      <div class="actions" style="margin-top:10px"><button class="btn ${on?"sub":""}" data-fx="${f.key}">${on?"反映を取り消す":"反映する"}</button>${on?`<span class="pill ok">反映済み</span>`:""}</div></div>`; }).join("")}</div>
    <div class="actions"><button class="btn sub" id="kbBack">たたき台を見る（反映${KBAPPLY.size}件）</button><button class="btn" id="kbNext">この内容で確定する</button></div>`;
  }
  view.innerHTML=`<a href="#" class="back" id="home">担当案件の一覧へ</a>
  <div class="row" style="display:flex;gap:8px;flex-wrap:wrap"><span class="pill pri">公募づくり</span><span class="pill">${esc(KB0.method)}</span><span class="pill">${esc(KB0.dept)}</span></div>
  <h1>${esc(KB0.title)}</h1>${kbNav()}${body}`;
  wireHome();
  view.querySelectorAll("[data-k]").forEach(b=>b.addEventListener("click",()=>{const k=+b.dataset.k; if(k<=S.KBS) vKobo(k);}));
  const q=s=>view.querySelector(s);
  if(q("#kbAns")) q("#kbAns").addEventListener("click",()=>{ KBTALK++; if(KBTALK>=KB_TALK.length){ kbLog("G4","職員との対話から、事業の目的と評価で重く見る点を整理"); } vKobo(); setTimeout(()=>{ const m=view.querySelectorAll(".chatwrap .msg"); if(m.length) m[m.length-1].scrollIntoView({block:"nearest",behavior:reduce?"auto":"smooth"}); },30); });
  if(q("#kbNext")) q("#kbNext").addEventListener("click",()=>{
    if(S.KBS===0) kbLog("G4+YORI-AI","実施要領・必須要件・提案書の記載項目・評価基準のたたき台を作成");
    if(S.KBS===1){ const t=sum(kbDraft().crit.map(c=>c.max))+KB0.price; if(t!==100){ alertTot(); return; } }
    if(S.KBS===2){ kbLog("職員",`寄り合いの指摘${KBAPPLY.size}件を反映し、公募の内容を確定`); KBTAB="yoryo"; }
    vKobo(S.KBS+1); });
  if(q("#kbBack")) q("#kbBack").addEventListener("click",()=>{ KBTAB="reqs"; vKobo(1); });
  view.querySelectorAll("[data-kt]").forEach(b=>b.addEventListener("click",()=>{ KBTAB=b.dataset.kt; vKobo(); }));
  view.querySelectorAll(".kbmax").forEach(inp=>inp.addEventListener("change",()=>{
    if(!KBMAX) KBMAX=KB0.crit.map(()=>null); KBMAX[+inp.dataset.m]=Math.max(0,Math.min(50,+inp.value||0));
    const t=sum(kbDraft().crit.map(c=>c.max))+KB0.price; const el=q("#kbTot"); el.textContent=t+"点"; el.style.color=t===100?"var(--ok)":"var(--ng)";
    kbLog("職員",`配点を変更（${KB0.crit[+inp.dataset.m].label}：${KBMAX[+inp.dataset.m]}点）`); }));
  view.querySelectorAll("[data-fx]").forEach(b=>b.addEventListener("click",()=>{
    const k=b.dataset.fx, f=KB_FIX.find(x=>x.key===k);
    if(KBAPPLY.has(k)){ KBAPPLY.delete(k); kbLog("職員",`${f.p.name}さんの指摘の反映を取り消し`); }
    else { KBAPPLY.add(k); kbLog("職員",`${f.p.name}さんの指摘を反映：${f.fix}`); }
    const y=window.scrollY; vKobo(); window.scrollTo({top:y}); }));
  if(q("#kbCopy")) q("#kbCopy").addEventListener("click",async()=>{ q("#kbCopied").textContent=(await copyText(q("#kbNotice").textContent))?"コピーしました":"コピーできませんでした。文章を選択してコピーしてください"; });
  if(q("#kbToReview")) q("#kbToReview").addEventListener("click",openSample);
  if(q("#kbHome")) q("#kbHome").addEventListener("click",()=>go(-1));
  function alertTot(){ KBTAB="crit"; vKobo(); const n=view.querySelector(".actions .note"); if(n){ n.textContent="評価基準の配点の合計が100点になるように調整してください。"; n.style.color="var(--ng)"; n.scrollIntoView({block:"center"}); } }
}
export function kbLog(by,text){ S.KBLOG.push({t:now(),by,text}); }
function kbNotice(d){
  return `高知県告示第〇号

${d.title}に係る公募型プロポーザルの実施について

次のとおり、企画提案を募集します。

1　業務名　${d.title}
2　業務の目的　${d.purpose}${d.why?"\n　　　　　　　"+d.why:""}
3　提案上限額　${yen(d.budget)}（消費税及び地方消費税を含む）${d.fee?"\n　　　　　　　"+d.fee:""}
4　履行期間　${d.period}
5　参加資格　実施要領に定めるとおり${d.qual.some(q=>q.add)?"（共同企業体での参加を認める）":""}
6　日程
${d.sched.map(s=>`　　${s[0]}：${s[1]}`).join("\n")}
7　評価基準　${d.crit.map(c=>`${c.label}（${c.max}点）`).join("、")}、見積価格（${d.price}点）
8　実施要領等の配布　県ホームページに掲載
9　問い合わせ先　高知県 ${d.dept}

令和9年2月1日
高知県知事　〇〇 〇〇

※デモ用の架空の自治体・案件です。`;
}
