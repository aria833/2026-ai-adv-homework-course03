# 完整測試流程計畫

1. 使資料庫路徑可由環境變數指定；整合測試在載入 app 前建立獨立暫存 SQLite，完成後關閉並刪除。保護原有 `database.sqlite`。
2. 以 Vitest + Supertest 建立完整會員、商品、購物車、配送訂單流程；查證資料庫寫入、庫存、購物車清空與失敗時資料不變。
3. 加入 Playwright E2E：只連既有 `http://localhost:3001`，依登入、結帳、綠界網路 ATM 與土地銀行測試流程操作，返回後查證 paid 並留成功截圖。不由測試啟動伺服器。
4. 由最新 OpenAPI 產生 Postman Collection：`{{baseUrl}}`、JWT／session 變數、自動存 token、Bearer 認證；檢查 JSON 有效。
5. 新增四項 npm 指令，更新測試與專案文件。執行可於此環境執行者；若既有網站或綠界不可達，留下可重跑腳本及明確結果。
