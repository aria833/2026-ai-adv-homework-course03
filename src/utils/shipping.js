const FREE_DELIVERY_THRESHOLD = 1500;
const HOME_DELIVERY_FEE = 120;
const CONVENIENCE_STORE_FEE = 60;
const REMOTE_AREA_FEE = 200;
const SAME_DAY_FEE = 250;

function calculateShipping({ subtotal, method = 'home', remote = false, sameDay = false }) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new TypeError('subtotal 必須為非負整數');
  }
  if (!['home', 'convenience_store'].includes(method) || typeof remote !== 'boolean' || typeof sameDay !== 'boolean') {
    throw new TypeError('配送選項無效');
  }

  const baseFee = method === 'home'
    ? (subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : HOME_DELIVERY_FEE)
    : CONVENIENCE_STORE_FEE;
  const remoteFee = remote ? REMOTE_AREA_FEE : 0;
  const sameDayFee = sameDay ? SAME_DAY_FEE : 0;
  return { baseFee, remoteFee, sameDayFee, shippingFee: baseFee + remoteFee + sameDayFee };
}

module.exports = { calculateShipping };
