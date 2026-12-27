import test from 'node:test';
import assert from 'node:assert/strict';
import { brokerageFee } from '../lib/brokerage-fee.js';

const calc = o => brokerageFee({ property: 'house', deal: 'sale', price: 500000000, monthlyRent: 0, ...o });
const lease = (price, monthlyRent = 0, o = {}) => calc({ deal: 'lease', price, monthlyRent, ...o });

test('본문 예시: 매매 5억 원, 매매 1억 8,000만 원(한도액), 전세 3억 원', () => {
  const r = calc();
  assert.equal(r.fee, 2000000); // 5억 × 0.4%
  assert.equal(r.rateText, '0.4%');
  assert.equal(r.capText, '없음');
  const c = calc({ price: 180000000 });
  assert.equal(c.before, 900000); // 1.8억 × 0.5%
  assert.equal(c.fee, 800000);
  assert.equal(c.capText, '800,000원');
  assert.equal(lease(300000000).fee, 900000); // 3억 × 0.3%
});

test('월세: 100배로 5,000만 원 이상이면 그대로, 미만이면 70배로 다시 계산', () => {
  const a = lease(10000000, 500000);
  assert.equal(a.base, 60000000);
  assert.equal(a.fee, 240000); // × 0.4%
  const b = lease(5000000, 400000); // 100배면 4,500만 원
  assert.equal(b.base, 33000000); // 500만 + 2,800만
  assert.equal(b.fee, 165000); // × 0.5%
  assert.equal(b.method, '보증금 + 월세 × 70');
  assert.equal(lease(10000000, 400000).base, 50000000); // 딱 5,000만 원은 100배
});

test('주택 매매 구간 경계 (이상·미만)', () => {
  const rate = price => calc({ price }).rateText;
  const edges = [[50000000, '0.6%', '0.5%'], [200000000, '0.5%', '0.4%'], [900000000, '0.4%', '0.5%'], [1200000000, '0.5%', '0.6%'], [1500000000, '0.6%', '0.7%']];
  for (const [p, below, at] of edges) {
    assert.equal(rate(p - 1), below);
    assert.equal(rate(p), at);
  }
  assert.equal(calc({ price: 49000000 }).fee, 250000); // 294,000 → 한도액
  assert.equal(calc({ price: 900000000 }).fee, 4500000);
  assert.equal(calc({ price: 1500000000 }).fee, 10500000);
});

test('주택 임대차 구간 경계 (이상·미만)', () => {
  const rate = price => lease(price).rateText;
  const edges = [[50000000, '0.5%', '0.4%'], [100000000, '0.4%', '0.3%'], [600000000, '0.3%', '0.4%'], [1200000000, '0.4%', '0.5%'], [1500000000, '0.5%', '0.6%']];
  for (const [p, below, at] of edges) {
    assert.equal(rate(p - 1), below);
    assert.equal(rate(p), at);
  }
  assert.equal(lease(45000000).fee, 200000); // 225,000 → 한도액
  assert.equal(lease(90000000).fee, 300000); // 360,000 → 한도액
});

test('오피스텔과 그 밖의 부동산은 한 가지 요율, 한도액 없음', () => {
  assert.equal(calc({ property: 'officetel', price: 200000000 }).fee, 1000000); // 0.5%
  assert.equal(lease(100000000, 0, { property: 'officetel' }).fee, 400000); // 0.4%
  assert.equal(calc({ property: 'other', price: 300000000 }).fee, 2700000); // 0.9%
  assert.equal(lease(20000000, 1000000, { property: 'other' }).fee, 1080000); // 1.2억 × 0.9%
  assert.equal(calc({ property: 'other' }).capText, '없음');
});

test('매매에서는 월세 칸을 쓰지 않는다', () => {
  assert.equal(calc({ monthlyRent: 1000000 }).base, 500000000);
  assert.equal(calc({ monthlyRent: NaN }).fee, 2000000);
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ property: 'x' }), /부동산 종류/);
  assert.throws(() => calc({ deal: 'x' }), /거래 종류/);
  assert.throws(() => calc({ price: -1 }), /매매가 또는 보증금/);
  assert.throws(() => calc({ price: NaN }), /매매가 또는 보증금/);
  assert.throws(() => calc({ price: 0 }), /0보다 크게/);
  assert.throws(() => lease(10000000, -1), /월세/);
  assert.throws(() => lease(0, 0), /0보다 크게/);
  assert.equal(lease(0, 500000).base, 50000000); // 보증금 없는 월세는 계산한다
});
