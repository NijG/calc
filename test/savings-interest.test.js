import test from 'node:test';
import assert from 'node:assert/strict';
import { savingsInterest } from '../lib/savings-interest.js';

const calc = o => savingsInterest({ monthly: 500000, annualRate: 4, months: 12, method: 'simple', tax: 'normal', ...o });

test('본문 예시: 월 50만 원, 연 4%, 12개월 단리', () => {
  const r = calc();
  assert.equal(r.principal, 6000000);
  assert.equal(r.interest, 130000); // 50만 × 4% ÷ 12 × (12+11+…+1 = 78)
  assert.equal(r.tax, 20020); // 130,000 × 15.4%
  assert.equal(r.afterTax, 109980);
  assert.equal(r.maturity, 6109980);
  assert.equal(r.yieldText, '1.83%'); // 109,980 ÷ 6,000,000
});

test('KDI 경제정보센터 예시: 월 100만 원, 4%, 1년이면 세후 약 22만 원', () => {
  const r = calc({ monthly: 1000000 });
  assert.equal(r.interest, 260000);
  assert.equal(r.afterTax, 219960);
});

test('월복리: 연 12%(월 1%)로 3개월', () => {
  // 1.01 + 1.0201 + 1.030301 = 3.060401
  const r = calc({ monthly: 1000000, annualRate: 12, months: 3, method: 'compound' });
  assert.equal(r.interest, 60401);
  assert.equal(r.tax, 9301); // 9,301.754
  assert.equal(r.maturity, 3051100);
  assert.deepEqual(r.rows.map(x => x.interest), [30301, 20100, 10000]);
  assert.deepEqual(r.rows.map(x => x.left), ['3개월', '2개월', '1개월']);
});

test('월복리: 분수로 따로 계산한 값', () => {
  assert.equal(calc({ monthly: 1000000, annualRate: 12, method: 'compound' }).interest, 809328);
  assert.equal(calc({ method: 'compound' }).interest, 131602);
  const r = calc({ months: 36, method: 'compound' });
  assert.equal(r.interest, 1154417);
  assert.equal(r.afterTax, 976637);
});

test('3년 단리와 소수 이율', () => {
  assert.equal(calc({ months: 36 }).interest, 1110000); // 50만 ÷ 300 × 666
  const r = calc({ monthly: 300000, annualRate: 3.5 });
  assert.equal(r.interest, 68250); // 30만 × 3.5% ÷ 12 × 78
  assert.equal(r.tax, 10510); // 10,510.5에서 원 미만을 버림
});

test('비과세면 세금이 0원', () => {
  const r = calc({ tax: 'free' });
  assert.equal(r.tax, 0);
  assert.equal(r.maturity, 6130000);
});

test('경계값: 1개월이면 단리와 월복리가 같고, 이율 0%면 원금만', () => {
  assert.equal(calc({ monthly: 1200000, annualRate: 5, months: 1 }).interest, 5000);
  assert.equal(calc({ monthly: 1200000, annualRate: 5, months: 1, method: 'compound' }).interest, 5000);
  for (const method of ['simple', 'compound']) {
    const r = calc({ annualRate: 0, method });
    assert.equal(r.interest, 0);
    assert.equal(r.maturity, 6000000);
  }
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ monthly: 0 }), /매달 넣는 금액/);
  assert.throws(() => calc({ monthly: NaN }), /매달 넣는 금액/);
  assert.throws(() => calc({ annualRate: -1 }), /연 이율/);
  assert.throws(() => calc({ annualRate: 101 }), /연 이율/);
  assert.throws(() => calc({ months: 0 }), /기간/);
  assert.throws(() => calc({ months: 1.5 }), /기간/);
  assert.throws(() => calc({ months: 601 }), /기간/);
  assert.throws(() => calc({ method: 'x' }), /이자 계산 방식/);
  assert.throws(() => calc({ tax: 'x' }), /세금 종류/);
});
