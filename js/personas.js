/* 寄り合いの評価者の選び方（県の固定メンバー、詳細／標準モードの人数） */
import { FIXED_OPTS, SAMPLE } from "./data/sample.js";
import { S } from "./state.js";
import { clone } from "./util.js";

export const fixedOpts=()=>S.FIXED.map(k=>FIXED_OPTS.find(o=>o.key===k)).filter(Boolean);
export function samplePersonas(){
  const all=SAMPLE.PERSONAS_ALL, n=NP();
  const fixedNames=fixedOpts().map(o=>o.who.split("（")[0]);
  const fixed=all.filter(p=>fixedNames.includes(p.name)), rest=all.filter(p=>!fixedNames.includes(p.name));
  return clone(fixed.concat(rest).slice(0,n)).map(p=>(p.fixed=fixedNames.includes(p.name),p));
}
export const NP=()=>S.ymode==="detail"?7:5;
