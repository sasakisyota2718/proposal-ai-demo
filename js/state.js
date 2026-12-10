/* 画面をまたいで共有する状態（いま開いている案件、進んだステップ、判断ログなど） */
import { SAMPLE } from "./data/sample.js";
import { clone } from "./util.js";

/* 値を変えるときは S.xxx を書きかえる */
export const S = {
  FIXED: ["zaisei","user"],
  D: clone(SAMPLE),
  QSEL: null,
  step: -1,
  reached: -1,
  heard: 0,
  decision: null,
  note: "",
  why: "",
  sealed: false,
  FINAL: null,
  LOG: [],
  ymode: "detail",
  sampleFn: null,
  busy: false,
  ctl: null,
  yTab: "voices",
  rTab: "req",
  dTab: "reason",
  maskNames: false,
  seq: 0,
  skipAll: false,
  UP: null,
  bidKey: 0,
  KBS: 0,
  KBLOG: [],
};
S.D.mode="sample";
