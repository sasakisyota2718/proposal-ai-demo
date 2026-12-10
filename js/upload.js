/* 資料の読み込み（PDF・Word・PowerPoint・Excel）とAIに渡す分量の調整 */
import { S } from "./state.js";
import { esc } from "./util.js";

const LIBS={
  pdf:["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js","https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"],
  pdfAlt:["https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js","https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"],
  docx:["https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js"],
  docxAlt:["https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js"],
  xlsx:["https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"],
  pptx:["https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"],
  pptxAlt:["https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"],
  xlsxAlt:["https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"]
};
const loaded={};
function loadScript(url){ if(loaded[url]) return loaded[url]; loaded[url]=new Promise((res,rej)=>{ const sc=document.createElement("script"); sc.src=url; sc.onload=res; sc.onerror=()=>{delete loaded[url]; rej(new Error("load"));}; document.head.appendChild(sc); }); return loaded[url]; }
async function loadLib(k){ try{ for(const u of LIBS[k]) await loadScript(u); }catch(e){ for(const u of LIBS[k+"Alt"]) await loadScript(u); } }
const ACCEPT=".pdf,.docx,.pptx,.xlsx,.xls,.csv,.txt,.md";
async function extractFile(file){
  const ext=(file.name.split(".").pop()||"").toLowerCase();
  if(file.size>20*1024*1024) throw new Error("20MBを超えるファイルは読み込めません");
  if(ext==="pdf"){
    await loadLib("pdf"); const lib=window.pdfjsLib;
    const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
    let out=[]; for(let i=1;i<=doc.numPages;i++){ const pg=await doc.getPage(i); const tc=await pg.getTextContent(); out.push(`［p.${i}］`+tc.items.map(t=>t.str+(t.hasEOL?" ":"")).join("").replace(/\s+/g," ").trim()); }
    const text=out.join("\n"); const body=text.replace(/［p\.\d+］/g,"").trim();
    if(body.length<20) throw new Error("文字を読み取れませんでした（画像だけのPDFの可能性があります）");
    return {kind:"PDF",pages:doc.numPages,text};
  }
  if(ext==="docx"){ await loadLib("docx"); const r=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()}); return {kind:"Word",text:r.value.trim()}; }
  if(ext==="xlsx"||ext==="xls"||ext==="csv"){
    await loadLib("xlsx"); const wb=window.XLSX.read(new Uint8Array(await file.arrayBuffer()),{type:"array"});
    const text=wb.SheetNames.map(n=>`【${n}】\n`+window.XLSX.utils.sheet_to_csv(wb.Sheets[n],{blankrows:false})).join("\n");
    return {kind:ext==="csv"?"CSV":"Excel",sheets:wb.SheetNames.length,text:text.trim()};
  }
  if(ext==="pptx"){
    await loadLib("pptx"); const zip=await window.JSZip.loadAsync(await file.arrayBuffer());
    const names=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>(+a.match(/(\d+)\.xml$/)[1])-(+b.match(/(\d+)\.xml$/)[1]));
    const dec=t=>t.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&");
    const out=[];
    for(let i=0;i<names.length;i++){ const xml=await zip.file(names[i]).async("string");
      const paras=xml.split(/<\/a:p>/).map(pp=>(pp.match(/<a:t>([\s\S]*?)<\/a:t>/g)||[]).map(t=>dec(t.replace(/<\/?a:t>/g,""))).join("")).filter(x=>x.trim());
      out.push(`［スライド${i+1}］`+paras.join(" ")); }
    const text=out.join("\n"); if(text.replace(/［スライド\d+］/g,"").trim().length<20) throw new Error("文字を読み取れませんでした");
    return {kind:"PowerPoint",pages:names.length,text};
  }
  if(ext==="ppt") throw new Error("古い形式（.ppt）は読めません。.pptxかPDFで保存し直してください");
  if(ext==="txt"||ext==="md") return {kind:"テキスト",text:(await file.text()).trim()};
  if(ext==="doc") throw new Error("古い形式（.doc）は読めません。.docxかPDFで保存し直してください");
  throw new Error("この形式には対応していません");
}
export function dropHTML(zone,label,hint){
  return `<div class="drop" data-zone="${zone}"><div class="dh">${label}<label class="pickbtn">ファイルを選ぶ<input type="file" multiple accept="${ACCEPT}"></label><span class="note">${hint}</span></div><div class="chips"></div></div>`;
}
function filesOf(zone){ if(zone==="case") return S.UP.case; if(zone==="hist") return S.UP.hist; return S.UP.bid[zone.slice(4)]||(S.UP.bid[zone.slice(4)]=[]); }
export function drawChips(el){
  const list=filesOf(el.dataset.zone);
  el.querySelector(".chips").innerHTML=list.map((f,i)=>`<span class="chip ${f.error?"err":""}" title="${esc(f.error||"")}"><span class="fn">${esc(f.name)}</span>${f.loading?'<span class="pill">読込中…</span>':f.error?'<span class="pill ng">読めません</span>':`<span class="pill ok">${esc(f.kind)}${f.pages?` ${f.pages}${f.kind==="PowerPoint"?"枚":"ページ"}`:f.sheets?` ${f.sheets}シート`:""}・${f.text.length.toLocaleString()}字</span>`}<button type="button" class="x" data-rm="${i}" aria-label="${esc(f.name)}を外す">×</button></span>`).join("");
  el.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{ list.splice(+b.dataset.rm,1); drawChips(el); updateMeter(); });
  const bad=list.find(f=>f.error); const n=el.querySelector(".dh .note");
  if(bad&&n) n.textContent=`${bad.name}：${bad.error}`;
}
async function addFiles(el,files){
  const list=filesOf(el.dataset.zone);
  const items=[...files].map(f=>({name:f.name,loading:true,file:f}));
  list.push(...items); drawChips(el);
  for(const it of items){
    try{ Object.assign(it,await extractFile(it.file)); }
    catch(e){ it.error=(e&&e.message&&e.message!=="load")?e.message:"読み込みに失敗しました（通信環境をご確認ください）"; }
    it.loading=false; delete it.file; drawChips(el); updateMeter();
  }
}
export function wireDrop(el){
  const inp=el.querySelector("input[type=file]");
  inp.addEventListener("change",()=>{ if(inp.files.length) addFiles(el,inp.files); inp.value=""; });
  el.addEventListener("dragover",e=>{e.preventDefault(); el.classList.add("over");});
  el.addEventListener("dragleave",()=>el.classList.remove("over"));
  el.addEventListener("drop",e=>{e.preventDefault(); el.classList.remove("over"); if(e.dataTransfer.files.length) addFiles(el,e.dataTransfer.files);});
  drawChips(el);
}
export const okFiles=list=>(list||[]).filter(f=>!f.error&&!f.loading&&f.text);
export function capText(list,cap){
  let out="", left=cap;
  for(const f of okFiles(list)){ if(left<=200) { out+=`\n（${f.name} は分量の上限により省略）`; continue; } const t=f.text.length>left?f.text.slice(0,left)+"\n（以下、分量の上限により省略）":f.text; out+=`\n〈${f.name}〉\n${t}\n`; left-=t.length; }
  return out.trim();
}
export function caps(nb){ return {case:14000,hist:5000,bid:Math.floor(42000/Math.max(1,nb))}; }
export function updateMeter(){
  const m=document.getElementById("meter"); if(!m||!S.UP) return;
  const all=[...okFiles(S.UP.case),...okFiles(S.UP.hist),...Object.values(S.UP.bid).flatMap(okFiles)];
  const chars=all.reduce((a,f)=>a+f.text.length,0);
  const nb=document.querySelectorAll(".bf").length, c=caps(nb);
  const over=okFiles(S.UP.case).reduce((a,f)=>a+f.text.length,0)>c.case || Object.values(S.UP.bid).some(l=>okFiles(l).reduce((a,f)=>a+f.text.length,0)>c.bid);
  m.textContent= all.length ? `読み込んだ資料：${all.length}件・${chars.toLocaleString()}字${over?"（長い資料は、AIに渡すときに冒頭から一定量までに絞ります）":""}` : "";
  const af=document.getElementById("autofill"); if(af) af.disabled=!S.sampleFn||!all.length;
}
