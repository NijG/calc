import test from 'node:test';
import assert from 'node:assert/strict';
import { depositInterest } from '../lib/deposit-interest.js';

const calc = o => depositInterest({ principal: 10000000, annualRate: 3, months: 12, method: 'simple', tax: 'normal', ...o });

test('금융감독원 e-금융교육센터 예시: 1,000만 원, 연 3%, 1년 단리면 세후 10,253,800원', () => {
  const r = calc();
  assert.equal(r.interest, 300000);
  assert.equal(r.tax, 46200); // 300,000 × 15.4%
  assert.equal(r.afterTax, 253800);
  assert.equal(r.maturity, 10253800);
  assert.equal(r.yieldText, '2.54%'); // 3% × 84.6% = 2.538%
});

test('금융감독원 e-금융교육센터 예시: 같은 조건 월복리면 세후 10,257,319원', () => {
  const r = calc({ method: 'compound' });
  assert.equal(r.interest, 304159); // 1,000만 × (1.0025^12 − 1)
  assert.equal(r.tax, 46840); // 46,840.486
  assert.equal(r.maturity, 10257319);
  assert.equal(r.compoundGain, 3519); // 257,319 − 253,800
});

test('본문 예시: 6개월과 3년', () => {
  const half = calc({ months: 6 });
  assert.equal(half.interest, 150000);
  assert.equal(half.maturity, 10126900); // 세금 23,100
  assert.equal(calc({ months: 36 }).maturity, 10761400); // 90만 − 138,600
  const c = calc({ months: 36, method: 'compound' });
  assert.equal(c.interest, 940514); // 정수 연산으로 따로 계산한 값
  assert.equal(c.maturity, 10795675); // 세금 144,839
  assert.equal(c.compoundGain, 34275);
});

test('소수 이율과 원 미만 버림', () => {
  const r = calc({ principal: 5000000, annualRate: 3.45, months: 7 });
  assert.equal(r.interest, 100625); // 500만 × 3.45% × 7 ÷ 12
  assert.equal(r.tax, 15496); // 15,496.25
  assert.equal(calc({ principal: 100000000, annualRate: 3.45, months: 60, method: 'compound' }).interest, 18797776);
});

test('월복리: 연 12%(월 1%)로 3개월', () => {
  assert.equal(calc({ principal: 1000000, annualRate: 12, months: 3, method: 'compound' }).interest, 30301);
});

test('비과세면 세금이 0원', () => {
  const r = calc({ tax: 'free' });
  assert.equal(r.tax, 0);
  assert.equal(r.maturity, 10300000);
});

test('경계값: 1개월이면 단리와 월복리가 같고, 이율 0%면 원금만', () => {
  for (const method of ['simple', 'compound']) {
    const one = calc({ months: 1, method });
    assert.equal(one.interest, 25000);
    assert.equal(one.compoundGain, 0);
    assert.equal(calc({ annualRate: 0, method }).maturity, 10000000);
  }
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ principal: 0 }), /맡기는 금액/);
  assert.throws(() => calc({ principal: NaN }), /맡기는 금액/);
  assert.throws(() => calc({ annualRate: -1 }), /연 이율/);
  assert.throws(() => calc({ annualRate: 101 }), /연 이율/);
  assert.throws(() => calc({ months: 0 }), /기간/);
  assert.throws(() => calc({ months: 1.5 }), /기간/);
  assert.throws(() => calc({ months: 601 }), /기간/);
  assert.throws(() => calc({ method: 'x' }), /이자 계산 방식/);
  assert.throws(() => calc({ tax: 'x' }), /세금 종류/);
});
