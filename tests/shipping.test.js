const { calculateShipping } = require('../src/utils/shipping');

describe('Shipping', () => {
  it.each([
    ['宅配基本運費', 1000, 'home', false, false, 120],
    ['超商取貨', 1000, 'convenience_store', false, false, 60],
    ['1,499 元', 1499, 'home', false, false, 120],
    ['1,500 元免基本運費', 1500, 'home', false, false, 0],
    ['偏遠地區', 1000, 'home', true, false, 320],
    ['當日急件', 1000, 'home', false, true, 370],
    ['多項附加費', 1000, 'home', true, true, 570],
    ['滿額仍收附加費', 1500, 'home', true, true, 450],
    ['滿額超商仍收取貨費', 1500, 'convenience_store', false, false, 60]
  ])('%s', (_, subtotal, method, remote, sameDay, expected) => {
    expect(calculateShipping({ subtotal, method, remote, sameDay }).shippingFee).toBe(expected);
  });

  it('拒絕無效輸入', () => {
    expect(() => calculateShipping({ subtotal: 100, method: 'unknown' })).toThrow();
    expect(() => calculateShipping({ subtotal: -1 })).toThrow();
    expect(() => calculateShipping({ subtotal: 100, remote: 'true' })).toThrow();
  });
});
