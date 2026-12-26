const { app, request, registerUser } = require('../setup');
const db = require('../../src/database');

const recipient = {
  recipientName: '整合測試收件人',
  recipientEmail: 'recipient@example.com',
  recipientAddress: '台北市中正區測試路 1 號',
  shippingMethod: 'home',
  isRemote: true,
  isSameDay: true
};

function expectEnvelope(response, status) {
  expect(response.status).toBe(status);
  expect(response.body).toEqual(expect.objectContaining({
    data: status < 400 ? expect.anything() : null,
    error: status < 400 ? null : expect.any(String),
    message: expect.any(String)
  }));
}

describe('會員結帳整合流程（獨立 SQLite）', () => {
  it('登入、取商品、加購物車並建立含配送費的訂單', async () => {
    const { token, user } = await registerUser();
    expect(token).toEqual(expect.any(String));
    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: 'password123' });
    expectEnvelope(login, 200);
    const auth = `Bearer ${login.body.data.token}`;

    const products = await request(app).get('/api/products');
    expectEnvelope(products, 200);
    const product = products.body.data.products.find(item => item.price < 1500);
    expect(product).toBeDefined();
    const beforeStock = db.prepare('SELECT stock FROM products WHERE id = ?').get(product.id).stock;

    const added = await request(app).post('/api/cart').set('Authorization', auth).send({ productId: product.id, quantity: 1 });
    expectEnvelope(added, 200);
    const quote = await request(app).post('/api/orders/shipping-quote').set('Authorization', auth).send(recipient);
    expectEnvelope(quote, 200);
    expect(quote.body.data.shipping_fee).toBe(570);

    const created = await request(app).post('/api/orders').set('Authorization', auth).send(recipient);
    expectEnvelope(created, 201);
    const order = created.body.data;
    expect(order.subtotal).toBe(product.price);
    expect(order.shipping_fee).toBe(570);
    expect(order.total_amount).toBe(product.price + 570);
    expect(order.shipping_method).toBe('home');
    expect(order.is_remote).toBe(true);
    expect(order.is_same_day).toBe(true);

    const stored = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    expect(stored).toMatchObject({ user_id: user.id, subtotal: product.price, shipping_fee: 570, total_amount: product.price + 570 });
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ product_id: product.id, product_price: product.price, quantity: 1 });
    expect(db.prepare('SELECT stock FROM products WHERE id = ?').get(product.id).stock).toBe(beforeStock - 1);
    expect(db.prepare('SELECT COUNT(*) AS count FROM cart_items WHERE user_id = ?').get(user.id).count).toBe(0);

    const detail = await request(app).get(`/api/orders/${order.id}`).set('Authorization', auth);
    expectEnvelope(detail, 200);
    expect(detail.body.data.total_amount).toBe(order.total_amount);
  });

  it('交易內寫入品項失敗時回滾訂單、庫存與購物車', async () => {
    const { token, user } = await registerUser();
    const product = (await request(app).get('/api/products')).body.data.products[0];
    const beforeStock = db.prepare('SELECT stock FROM products WHERE id = ?').get(product.id).stock;
    const beforeOrders = db.prepare('SELECT COUNT(*) AS count FROM orders WHERE user_id = ?').get(user.id).count;
    const beforeItems = db.prepare('SELECT COUNT(*) AS count FROM order_items').get().count;
    await request(app).post('/api/cart').set('Authorization', `Bearer ${token}`).send({ productId: product.id, quantity: 1 });

    db.exec(`CREATE TRIGGER fail_order_item BEFORE INSERT ON order_items BEGIN SELECT RAISE(ABORT, 'integration rollback'); END`);
    try {
      const failed = await request(app).post('/api/orders').set('Authorization', `Bearer ${token}`).send(recipient);
      expectEnvelope(failed, 500);
      expect(db.prepare('SELECT COUNT(*) AS count FROM orders WHERE user_id = ?').get(user.id).count).toBe(beforeOrders);
      expect(db.prepare('SELECT COUNT(*) AS count FROM order_items').get().count).toBe(beforeItems);
      expect(db.prepare('SELECT stock FROM products WHERE id = ?').get(product.id).stock).toBe(beforeStock);
      expect(db.prepare('SELECT COUNT(*) AS count FROM cart_items WHERE user_id = ?').get(user.id).count).toBe(1);
    } finally {
      db.exec('DROP TRIGGER fail_order_item');
    }
  });
});
