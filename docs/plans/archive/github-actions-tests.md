# GitHub Actions 測試計畫

1. 建立 `.github/workflows/test.yml`，於 push 及 pull request 觸發；使用 Node.js 22、`npm ci`，依序執行 Unit 與 Integration 測試。
2. 驗證 YAML 可解析，於本機分別執行 `npm run test:unit`、`npm run test:integration`。
3. 檢查 GitHub Actions 實際執行狀態；完成後將本計畫歸檔。
