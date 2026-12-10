# 入札・プロポーザル支援AI デモ

株式会社iDeaの自治体向け「入札・プロポーザル支援AI」（G4+YORI-AI）のデモ（高知県向け）。

- 公開URL: https://sasakisyota2718.github.io/proposal-ai-demo/

## 位置づけ

- 「AIが採点するサービス」ではなく、「審査員の判断に、案件ごとに必要な専門家・住民・利用者の視点を足し、公募の設計から審査・説明・引き継ぎまで一続きで支えるサービス」。
- AIの点数は参考点。確定点と選定は職員・審査員が行う。画面の文言もこれに合わせる。
- 「職員を代替する」「職員には評価できない」と読める表現は使わない。「専門家視点で補完する」。

## ファイル構成

ビルドなし。ブラウザの ES モジュール（`import` / `export`）で読み込む。

```
index.html          画面の枠だけ。css/style.css と js/main.js を読み込む
css/style.css
js/
  main.js           入口（AIが使えるかを確かめ、一覧画面を出す）
  state.js          画面をまたいで共有する状態 S（案件 S.D、ステップ、判断ログ S.LOG など）
  app.js            画面の切りかえ go()、ステップ表示、log()、pain() などの共通部品
  util.js           esc / yen / todayJa / copyText などの小さな関数
  scoring.js        参考点・確定点・価格点・順位の計算、記載状況の判定
  personas.js       寄り合いの評価者の選び方（県の固定メンバー、モードごとの人数）
  avatar.js         似顔絵
  upload.js         資料の読み込み（PDF・Word・PowerPoint・Excel）
  live.js           AIをその場で動かす処理（claude.ai上でだけ使う）
  oneonone.js       1on1・答弁練習（AI版と、用意した受け答えの静的版）
  views/            画面ごとの描画（home / materials / read / yoriai / score / docs / form / kobo / nyusatsu）
  data/             サンプルデータ（sample / kobo / nyusatsu / canned / presets）。すべて架空
tools/build-artifact.mjs   claude.ai用に1つのHTMLにまとめるスクリプト
```

- 複数の画面で使う状態は `S`（`js/state.js`）に置き、`S.xxx` で読み書きする。1つのファイルの中だけで使う状態は、そのファイルの `let` でよい。
- トップレベルの名前は、ファイルをまたいでも重複させない（`build-artifact.mjs` が1つのスコープにまとめるため。重複するとエラーで止まる）。
- `import` は `import { a, b } from "./x.js";` の形だけを使う。
- `STATIC`（`window.claude` がない環境）のときは、AIを呼ばずにサンプルデータで全画面を見せる。claude.aiのアーティファクトとして開くと、AIのライブ実行が使える。

### ローカルで開く

ES モジュールは `file://`（ダブルクリック）では動かない。サーバーを立てて開く。

```
python3 -m http.server 8000   # → http://localhost:8000/
```

### claude.ai 用の1ファイル版

```
node tools/build-artifact.mjs   # → dist/claude-artifact.html（git には入れない）
```

できた `dist/claude-artifact.html` をアーティファクトとして貼る。このファイルはダブルクリックでも開ける。

## データのルール

- 自治体名は「高知県（デモ）」。案件・金額・事業者・評価者・実績・ページ番号はすべて架空。架空であることを画面に明記し続ける。
- 実在の事業者名・人物名・県の実在部署名や実在の発注実績を、本物らしく書かない。
- 数字を変えたら、関連する計算（価格点、合計、上限額との比率）と文中の数字がずれないか確認する。

## 文章のスタイル

- 自治体職員が読む前提。やさしい日本語、短い文、専門用語は言い換える。
- 「いま困っていること／この画面でできること」（`pain()`）で各画面の目的を示す形をそろえる。

## 公開（デプロイ）

GitHub Pagesは `gh-pages` ブランチから配信している。`main` を更新したら、両方に push する。

```
git push origin main main:gh-pages
```

（Settings → Pages の公開元を `main` に変えれば、`main` への push だけで済む。）

Netlify でも、ビルドなしでこのフォルダをそのまま配信できる（`netlify.toml`）。

## 確認

変更後はローカルのサーバーで開き、次を通しで操作してコンソールにエラーがないことを確認する。

1. 一覧 → 公募づくり（対話 → たたき台 → 寄り合い点検で「反映する」 → 確定）
2. 一覧 → 移住・定住ポータル（読み比べ → 寄り合い → 1on1 → 採点 → 書類）
3. 一覧 → 県道橋梁点検（必須要件 → 開札）
4. スマホ幅（390px）で横スクロールが出ないこと
5. `node tools/build-artifact.mjs` で作った1ファイル版も、同じ操作で動くこと
