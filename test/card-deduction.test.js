import test from 'node:test';
import assert from 'node:assert/strict';
import { cardDeduction } from '../lib/card-deduction.js';

const calc = o => cardDeduction({
  salary: 45000000, credit: 0, debit: 0, market: 0, transit: 0, culture: 0, children: '0', ...o,
});

test('본문 예시 1: 총급여 4,500만 원, 신용카드로 25%를 채운 경우 (가목)', () => {
  const r = calc({ credit: 15000000, debit: 6000000, market: 1000000, transit: 1200000 });
  assert.equal(r.threshold, 11250000);
  assert.equal(r.total, 23200000);
  // 225만 + 180만 + 40만 + 48만 = 493만, 빼는 금액 1,125만 × 15% = 1,687,500
  assert.equal(r.before, 3242500);
  assert.equal(r.baseLimit, 3000000);
  assert.equal(r.extra, 242500); // 초과분 242,500 < 전통시장·대중교통 880,000
  assert.equal(r.deduction, 3242500);
  assert.equal(r.lost, 0);
});

test('본문 예시 2: 총급여 8,000만 원, 체크카드까지 25%에 들어가는 경우 (나목)', () => {
  const o = { salary: 80000000, credit: 10000000, debit: 20000000 };
  // 750만 − (150만 + 1,000만 × 30%) = 300만
  const none = calc(o);
  assert.equal(none.before, 3000000);
  assert.equal(none.deduction, 2500000);
  assert.equal(none.lost, 500000);
  assert.equal(calc({ ...o, children: '1' }).deduction, 2750000);
  assert.equal(calc({ ...o, children: '2' }).deduction, 3000000);
});

test('신용카드·체크카드·문화체육을 더해도 25%가 안 되는 경우 (다목)', () => {
  const r = calc({ salary: 40000000, credit: 2000000, debit: 3000000, culture: 1000000, market: 4000000, transit: 2000000 });
  // 390만 − (30만 + 400만 × 30% + 400만 × 40%) = 80만
  assert.equal(r.before, 800000);
  assert.equal(r.deduction, 800000);
});

test('추가 한도: 7,000만 원 이하 300만 원, 초과 200만 원', () => {
  const lowPay = calc({ salary: 60000000, credit: 15000000, debit: 10000000, market: 5000000, transit: 3000000, culture: 2000000 });
  assert.equal(lowPay.before, 6800000); // 300만 + 200만 + 120만 + 60만
  assert.equal(lowPay.extra, 3000000);
  assert.equal(lowPay.deduction, 6000000);
  assert.equal(lowPay.lost, 800000);
  const highPay = calc({ salary: 80000000, credit: 20000000, debit: 10000000, market: 5000000, transit: 3000000 });
  assert.equal(highPay.before, 6200000); // 300만 + 200만 + 120만
  assert.equal(highPay.extra, 2000000);
  assert.equal(highPay.deduction, 4500000);
});

test('추가 한도는 전통시장·대중교통·문화체육 공제액을 넘지 않는다', () => {
  // 25%인 1,000만을 신용카드로 채움. 체크카드 1,500만 × 30% = 450만, 대중교통 100만 × 40% = 40만
  const r = calc({ salary: 40000000, credit: 10000000, debit: 15000000, transit: 1000000 });
  assert.equal(r.before, 4900000);
  assert.equal(r.extra, 400000);
  assert.equal(r.deduction, 3400000);
});

test('총급여 7,000만 원 경계와 자녀 수별 기본 한도', () => {
  const limit = (salary, children) => calc({ salary, children }).baseLimit;
  assert.deepEqual(['0', '1', '2'].map(c => limit(70000000, c)), [3000000, 3500000, 4000000]);
  assert.deepEqual(['0', '1', '2'].map(c => limit(70000001, c)), [2500000, 2750000, 3000000]);
});

test('25%를 넘지 않으면 0원, 딱 25%도 0원', () => {
  const exact = calc({ salary: 40000000, credit: 10000000 });
  assert.equal(exact.deduction, 0);
  assert.match(exact.status, /넘지 않음 \(0원 부족\)/);
  const under = calc({ salary: 40000000, credit: 4000000, transit: 1000000 });
  assert.equal(under.deduction, 0);
  assert.equal(under.lost, 0);
  assert.match(under.status, /5,000,000원 부족/);
  assert.equal(calc({ salary: 40000000, credit: 10001000 }).deduction, 150); // 1,000 × 15%
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ salary: 0 }), /총급여/);
  assert.throws(() => calc({ salary: NaN }), /총급여/);
  assert.throws(() => calc({ credit: -1 }), /신용카드/);
  assert.throws(() => calc({ debit: NaN }), /체크카드/);
  assert.throws(() => calc({ children: '3' }), /자녀 수/);
  assert.throws(() => calc({ salary: 70000001, culture: 1 }), /문화체육/);
  assert.doesNotThrow(() => calc({ salary: 70000000, culture: 1 }));
});
