// claude.ai のアーティファクト用に、分けたファイルを1つのHTMLにまとめる。
// 使い方: node tools/build-artifact.mjs   → dist/claude-artifact.html
// 依存パッケージなし。js/ の import は `import { a, b } from "./x.js";` の形だけを想定している。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const IMPORT = /^import \{[^}]*\} from "([^"]+)";\n/gm;

// main.js から依存をたどり、依存されるファイルが先に来る順に並べる
const order = [], seen = new Set();
(function visit(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const src = read(file);
  const rest = src.replace(IMPORT, "");
  if (/^\s*(import|export)\s+(?!const|let|function|async function)/m.test(rest)) throw new Error(`${file}: 想定していない import/export の書き方があります`);
  for (const m of src.matchAll(IMPORT)) visit(path.posix.join(path.posix.dirname(file), m[1]));
  order.push(file);
})("js/main.js");

// 1つのスコープにまとめるので、トップレベルの名前の重複を確かめる
const owner = {};
const parts = order.map(file => {
  const code = read(file).replace(IMPORT, "").replace(/^export /gm, "");
  for (const m of code.matchAll(/^(?:const|let|function|async function)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (owner[m[1]]) throw new Error(`名前「${m[1]}」が ${owner[m[1]]} と ${file} の両方にあります`);
    owner[m[1]] = file;
  }
  return `/* ---- ${file} ---- */\n${code.trim()}`;
});

let html = read("index.html");
const css = `<style>\n${read("css/style.css")}</style>`;
const js = `<script>\n(function(){\n"use strict";\n${parts.join("\n\n")}\n})();\n</script>`;
if (!html.includes('<link rel="stylesheet" href="css/style.css">') || !html.includes('<script type="module" src="js/main.js"></script>')) throw new Error("index.html の読み込み部分が想定と違います");
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => css).replace('<script type="module" src="js/main.js"></script>', () => js);

fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/claude-artifact.html"), html);
console.log(`dist/claude-artifact.html（${order.length}ファイル、${Math.round(html.length / 1024)}KB）`);
