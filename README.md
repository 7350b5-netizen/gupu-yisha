# 古譜一殺｜七星聚會

手機優先的繁體象棋殘局。紅先，試著守和江湖四大名局之一的《七星聚會》。著法對照 Pikafish 驗證過的應著樹；樹走到盡頭時，改由瀏覽器裡的小型搜尋接著下。

靜態檔案放在倉庫根目錄，可直接用 GitHub Pages 開：

`https://7350b5-netizen.github.io/gupu-yisha/`

## 本地試玩

```bash
python3 -m http.server 4173
```

然後打開 `http://127.0.0.1:4173/`。不要用 `file://`，模組與棋譜需要網站路徑。

## 測試

```bash
npm install
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` 會把 `js/xiangqi.js` 的合法著跟 `data/qixing_tree.json` 全部 221 個局面、1,852 步紅棋對過。`data/qixing_tree.json` 請保持原檔，不要改著法、評分或 FEN。
