const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 180000,
  expect: { timeout: 20000 },
  reporter: 'list',
  use: {
    actionTimeout: 20000,
    baseURL: 'http://localhost:3001',
    browserName: 'chromium',
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  outputDir: 'test-results'
  // 不設 webServer：只測已啟動的 localhost:3001。
});
