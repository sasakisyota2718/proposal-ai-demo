/* 入口。AIが使えるか（claude.ai上か）を確かめ、一覧画面を出す */
import { go } from "./app.js";
import { S } from "./state.js";
import { refreshLiveNote } from "./views/form.js";

(async()=>{ try{ if(window.claude&&window.claude.use){ S.sampleFn=await window.claude.use("sample"); } }catch(e){ S.sampleFn=null; } refreshLiveNote(); })();
go(-1);
