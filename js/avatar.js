/* 評価者の似顔絵（ペルソナの設定からSVGで描く） */
import { esc } from "./util.js";

/* ---- 似顔絵（ペルソナの設定から描くイラスト） ---- */
let avN=0;
function hashStr(t){ let h=2166136261; for(const c of String(t)){ h^=c.codePointAt(0); h=Math.imul(h,16777619); } return h>>>0; }
export function avatarSVG(p,box){
  const h=hashStr(p.name+p.role), age=p.age||45, fem=/女/.test(p.gender||"")||(!p.gender&&h%2===0);
  const skin=["#F6D8C0","#EEC7A6","#E2B48F","#D5A27E"][h%4];
  const hair= age>=65?["#C9C9C9","#B3B3B3","#DADADA"][h%3] : age>=55?["#4B4540","#6A625B"][h%2] : ["#2A2220","#3C2D25","#4A3627"][h%3];
  const cloth=["#2F5D8C","#5E7A55","#8A5566","#4B5C6E","#98763A","#6B5B8E"][(h>>>4)%6];
  const bg=["#E3EEF8","#E6F3EA","#FBEFDD","#F1E9F6","#E9F2F1"][(h>>>8)%5];
  const glasses= ((h>>>12)%3===0) || (age>=60 && (h>>>13)%2===0);
  const id="av"+(avN++);
  let back="", front="";
  if(fem){
    if(age>=55){ back=`<path d="M29 44 C28 24 72 24 71 44 L72 58 C66 60 34 60 28 58 Z" fill="${hair}"/>`; front=`<path d="M30 42 C28 17 72 17 70 42 C61 32 43 31 30 42 Z" fill="${hair}"/>`; }
    else if(age>=38){ back=`<path d="M28 44 C26 22 74 22 72 44 L74 66 C66 69 34 69 26 66 Z" fill="${hair}"/>`; front=`<path d="M30 42 C28 17 72 17 70 42 C64 32 51 30 43 36 C38 38 34 39 30 42 Z" fill="${hair}"/>`; }
    else { back=`<path d="M27 44 C25 20 75 20 73 44 L76 80 C68 84 32 84 24 80 Z" fill="${hair}"/>`; front=`<path d="M30 43 C28 17 72 17 70 43 C62 31 44 31 30 43 Z" fill="${hair}"/>`; }
  } else {
    if(age>=65){ front=`<path d="M31 42 C30 36 33 33 36 33 L36 44 Z M69 42 C70 36 67 33 64 33 L64 44 Z" fill="${hair}"/><path d="M38 29 C44 26 56 26 62 29" stroke="${hair}" stroke-width="2" fill="none"/>`; }
    else if(age>=45){ front=`<path d="M30 43 C28 18 72 18 70 43 C67 35 62 31 50 31 C40 31 33 35 30 43 Z" fill="${hair}"/>`; }
    else { front=`<path d="M30 44 C27 16 73 16 70 44 C67 33 58 29 48 30 C41 31 34 35 30 44 Z" fill="${hair}"/><path d="M45 27 C52 25 60 27 64 31" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
  }
  const wr = age>=60?`<path d="M36 49 l-3 -1 M64 49 l3 -1 M41 60 q-2 3 0 6 M59 60 q2 3 0 6" stroke="#9C7B66" stroke-width=".8" fill="none" opacity=".7"/>`:"";
  const gl = glasses?`<g fill="none" stroke="#3B3B3B" stroke-width="1.4"><rect x="36" y="44" width="11" height="8" rx="3"/><rect x="53" y="44" width="11" height="8" rx="3"/><path d="M47 47 h6"/></g>`:"";
  const brow = fem?`<path d="M37 41 q5 -3 9 0 M54 41 q5 -3 9 0" stroke="${age>=65?"#9A9A9A":hair}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`:`<path d="M37 41 h9 M54 41 h9" stroke="${age>=65?"#8C8C8C":hair}" stroke-width="2" stroke-linecap="round"/>`;
  const collar = fem?`<path d="M42 76 L50 84 L58 76" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>`:`<path d="M42 75 L50 86 L58 75 L55 73 L50 80 L45 73 Z" fill="#FFFFFF"/><path d="M49 80 L51 80 L52 92 L50 95 L48 92 Z" fill="${["#A33B3B","#2B4C7E","#3D6B4F"][(h>>>6)%3]}"/>`;
  const pos = box?`x="${box.x}" y="${box.y}" width="${box.w}" height="${box.w}"`:"";
  return `<svg ${pos} viewBox="0 0 100 100" role="img" aria-label="${esc(p.name)}さんのイラスト"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="100" fill="${bg}"/>${back}<path d="M16 104 C18 82 33 73 50 73 C67 73 82 82 84 104 Z" fill="${cloth}"/>${collar}<rect x="44" y="62" width="12" height="12" rx="4" fill="${skin}"/><ellipse cx="31" cy="50" rx="3.5" ry="5" fill="${skin}"/><ellipse cx="69" cy="50" rx="3.5" ry="5" fill="${skin}"/><ellipse cx="50" cy="48" rx="19" ry="22" fill="${skin}"/>${front}${brow}<ellipse cx="41.5" cy="48" rx="1.9" ry="2.3" fill="#2B2B2B"/><ellipse cx="58.5" cy="48" rx="1.9" ry="2.3" fill="#2B2B2B"/>${gl}<path d="M50 51 q-1.5 5 1 6" stroke="#B98A6E" stroke-width="1" fill="none"/><ellipse cx="44" cy="58" rx="3" ry="1.6" fill="#F2A08E" opacity=".35"/><ellipse cx="56" cy="58" rx="3" ry="1.6" fill="#F2A08E" opacity=".35"/>${wr}<ellipse class="mo" cx="50" cy="63" rx="4" ry="1.3" fill="#8E3B35"/></g></svg>`;
}
