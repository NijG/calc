import test from 'node:test';
import assert from 'node:assert/strict';
import { discount } from '../lib/discount.js';

const price = (list, rate, rate2 = 0, coupon = 0) => discount({ mode: 'price', list, rate, rate2, coupon, sale: NaN });
const rate = (list, sale) => discount({ mode: 'rate', list, sale, rate: NaN, rate2: NaN, coupon: NaN });
const original = (sale, r) => discount({ mode: 'original', sale, rate: r, list: NaN, rate2: NaN, coupon: NaN });

test('판매가: 50,000원의 20% 할인은 40,000원', () => {
  const r = price(50000, 20);
  assert.equal(r.result, '40,000원');
  assert.equal(r.saved, 10000);
  assert.equal(r.rateText, '20%');
  assert.equal(r.formula, '50,000 × 80% = 40,000원');
});

test('중복 할인: 20% + 10%는 30%가 아니라 28%', () => {
  const r = price(50000, 20, 10);
  assert.equal(r.final, 36000);
  assert.equal(r.totalRate, 28);
  assert.equal(r.formula, '50,000 × 80% × 90% = 36,000원');
  assert.equal(price(50000, 10, 20).final, 36000); // 순서를 바꿔도 같다
  assert.equal(price(100000, 50, 30).totalRate, 65);
});

test('할인율 두 번과 금액 쿠폰: 100,000 → 70,000 → 66,500 → 61,500', () => {
  const r = price(100000, 30, 5, 5000);
  assert.equal(r.final, 61500);
  assert.equal(r.saved, 38500);
  assert.equal(r.rateText, '38.5%');
  assert.equal(r.formula, '100,000 × 70% × 95% − 5,000 = 61,500원');
});

test('1원 미만은 버리고, 나누어떨어지는 금액은 소수 오차가 없다', () => {
  // 12,345 × 0.67 = 8,271.15
  const r = price(12345, 33);
  assert.equal(r.final, 8271);
  assert.match(r.formula, /1원 미만 버림/);
  // 19,900 × 0.7 = 13,930, 19,900 × 0.85 = 16,915
  assert.equal(price(19900, 30).final, 13930);
  assert.equal(price(19900, 15).final, 16915);
  // 10,000 × 0.8771 = 8,771
  assert.equal(price(10000, 12.29).final, 8771);
});

test('할인율: 89,000 → 62,300은 30%, 3개 값에 2개 값이면 33.33%', () => {
  const r = rate(89000, 62300);
  assert.equal(r.result, '30%');
  assert.equal(r.saved, 26700);
  assert.equal(r.formula, '(89,000 − 62,300) ÷ 89,000 × 100 = 30%');
  assert.equal(rate(30000, 20000).result, '33.33%');
});

test('정가: 30% 할인해서 35,000원이면 50,000원', () => {
  const r = original(35000, 30);
  assert.equal(r.result, '50,000원');
  assert.equal(r.saved, 15000);
  assert.equal(r.formula, '35,000 ÷ 70% = 50,000원');
  // 10,000 ÷ 0.7 = 14,285.71… → 14,286
  assert.equal(original(10000, 30).original, 14286);
});

test('경계값: 0%, 100%, 정가 그대로, 쿠폰으로 0원', () => {
  assert.equal(price(50000, 0).final, 50000);
  assert.equal(price(50000, 100).final, 0);
  assert.equal(price(5000, 0, 0, 5000).rateText, '100%');
  assert.equal(rate(10000, 10000).result, '0%');
  assert.equal(rate(10000, 0).result, '100%');
  assert.equal(original(10000, 0).original, 10000);
  assert.equal(price(1e12, 50).final, 5e11);
});

test('잘못된 입력은 오류', () => {
  assert.throws(() => discount({ mode: 'x' }), /골라/);
  assert.throws(() => price(0, 10), /정가/);
  assert.throws(() => price(NaN, 10), /정가/);
  assert.throws(() => price(1000.5, 10), /정수/);
  assert.throws(() => price(2e12, 10), /1조/);
  assert.throws(() => price(1000, 101), /0에서 100/);
  assert.throws(() => price(1000, -1), /0에서 100/);
  assert.throws(() => price(1000, 12.345), /둘째 자리/);
  assert.throws(() => price(10000, 50, 0, 6000), /5,000원/);
  assert.throws(() => rate(10000, 12000), /정가보다/);
  assert.throws(() => original(10000, 100), /100%/);
});
