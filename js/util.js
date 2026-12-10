/* どこからでも使う小さな関数（エスケープ、金額表記、日付、コピーなど） */
export const clone=o=>JSON.parse(JSON.stringify(o));
export const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const r1=x=>Math.round(x*10)/10;
export const yen=n=>Number(n).toLocaleString("ja-JP")+"千円";
export const sum=a=>a.reduce((x,y)=>x+y,0);
export const lines=t=>String(t||"").split(/\n/).map(x=>x.trim()).filter(Boolean);
export const now=()=>{const d=new Date();return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;};
export const letter=i=>String.fromCharCode(65+i);
export const firstName=p=>p.name.split(/\s/)[0];
export const liList=(arr,empty)=>(arr||[]).map(x=>`<li>${esc(x)}</li>`).join("")||(empty||"");
export const todayJa=()=>{const d=new Date();return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;};
/* クリップボードにコピー。使えない環境では選択してコピーする方法に切り替える */
export async function copyText(txt){
  try{ await navigator.clipboard.writeText(txt); return true; }
  catch(e){ try{ const ta=document.createElement("textarea"); ta.value=txt; document.body.appendChild(ta); ta.select(); const ok=document.execCommand("copy"); ta.remove(); return ok; }catch(e2){ return false; } }
}
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
