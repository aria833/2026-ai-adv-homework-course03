const path = require('path');
const { test, expect } = require('@playwright/test');

test('前端購物至綠界 ATM 付款並返回已付款訂單', async ({ page, request }) => {
  page.on('dialog', dialog => dialog.dismiss());
  await page.goto('/login');
  await page.getByPlaceholder('請輸入 Email').fill('admin@hexschool.com');
  await page.getByPlaceholder('請輸入密碼').fill('12345678');
  await page.getByRole('button', { name: '登入', exact: true }).last().click();
  await expect(page).toHaveURL('http://localhost:3001/');

  await page.locator('#products .grid > div').first().click();
  await expect(page).toHaveURL(/\/products\//);
  await page.getByRole('button', { name: '加入購物車' }).click();
  await page.getByRole('link', { name: '購物車' }).click();
  await page.getByRole('button', { name: '前往結帳' }).click();
  await expect(page).toHaveURL(/\/checkout/);

  await page.getByPlaceholder('請輸入收件人姓名').fill('端對端測試');
  await page.getByPlaceholder('請輸入 Email').fill('e2e@example.com');
  await page.getByPlaceholder('請輸入收件地址').fill('台北市中正區測試路 1 號');
  await page.getByRole('combobox').selectOption('home');
  await page.getByRole('checkbox', { name: /偏遠地區/ }).check();
  await expect(page.getByRole('button', { name: '確認送出訂單' })).toBeEnabled();
  await page.getByRole('button', { name: '確認送出訂單' }).click();

  await expect(page).toHaveURL(/ecpay\.com\.tw/, { timeout: 60000 });
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.locator('#liWebATM').click();
    if (await page.locator('#selWebATMBank').isVisible()) break;
    await page.waitForTimeout(1000);
  }
  await expect(page.locator('#selWebATMBank')).toBeVisible();
  await page.locator('select:has(option[value="10001@2010@WebATM_LAND"])').selectOption('10001@2010@WebATM_LAND');
  await page.getByRole('link', { name: '前往付款' }).click();

  const closePrompt = page.getByRole('button', { name: /關閉|確定/ });
  if (await closePrompt.isVisible().catch(() => false)) await closePrompt.click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(/付款成功/).first()).toBeVisible({ timeout: 60000 });
  await page.getByRole('link', { name: '返回商店' }).click();

  await expect(page).toHaveURL(/localhost:3001\/orders\//, { timeout: 60000 });
  const orderId = new URL(page.url()).pathname.split('/').pop();
  const token = await page.evaluate(() => localStorage.getItem('flower_token'));
  await expect.poll(async () => {
    const response = await request.get(`/api/orders/${orderId}`, { headers: { Authorization: `Bearer ${token}` } });
    const status = (await response.json()).data.status;
    if (status === 'pending' && await page.getByRole('button', { name: '查詢付款狀態' }).isVisible()) {
      await page.getByRole('button', { name: '查詢付款狀態' }).click();
    }
    return status;
  }, { timeout: 60000, intervals: [2000, 3000, 5000] }).toBe('paid');
  await expect(page.getByText('已付款', { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(__dirname, '..', 'docs', 'screenshots', 'payment-success.png'), fullPage: true });
});
