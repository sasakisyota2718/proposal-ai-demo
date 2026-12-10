# 入札・プロポーザル支援AI デモ

G4+YORI-AI（株式会社iDea）による、自治体向け入札・プロポーザル支援AIのデモです。
自治体名は「高知県（デモ）」です。案件・金額・事業者・評価者・実績はすべて架空です。

## 開き方

ES モジュールを使っているため、ローカルではサーバーを立てて開きます。

```
python3 -m http.server 8000   # → http://localhost:8000/
```

claude.ai のアーティファクト用の1ファイル版は `node tools/build-artifact.mjs` で `dist/claude-artifact.html` に作れます。
