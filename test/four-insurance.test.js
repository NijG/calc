import test from 'node:test';
import assert from 'node:assert/strict';
import { fourInsurance } from '../lib/four-insurance.js';

const run = o => fourInsurance({ pay: 3000000, nonTaxable: 0, age: 'under60', ...o });
const parts = r => [r.pension, r.health, r.care, r.employment, r.total];

test('월 300만 원, 비과세 없음', () => {
  // 3,000,000 × 5%, × 3.595%, 107,850 × 13.9% = 14,991.15, × 1%
  assert.deepEqual(parts(run({})), [150000, 107850, 14990, 30000, 302840]);
  assert.equal(run({}).rest, 2697160);
});

test('비과세 식대 20만 원은 빼고 계산', () => {
  const r = run({ nonTaxable: 200000 });
  assert.equal(r.base, 2800000);
  // 100,660 × 13.9% = 13,991.74
  assert.deepEqual(parts(r), [140000, 100660, 13990, 28000, 282650]);
  assert.equal(r.rest, 2717350); // 비과세를 포함한 월급에서 뺀다
});

test('국민연금은 천 원 미만을, 보험료는 10원 미만을 버린다', () => {
  // 3,456,000 × 5%, 3,456,789 × 3.595% = 124,271.56, 124,270 × 13.9% = 17,273.53, 34,567.89
  assert.deepEqual(parts(run({ pay: 3456789 })), [172800, 124270, 17270, 34560, 348900]);
});

test('국민연금 기준소득월액 상한 659만 원과 하한 41만 원', () => {
  assert.equal(run({ pay: 6590000 }).pension, 329500);
  assert.equal(run({ pay: 6589000 }).pension, 329450);
  // 359,500 × 13.9% = 49,970.5
  assert.deepEqual(parts(run({ pay: 10000000 })), [329500, 359500, 49970, 100000, 838970]);
  assert.equal(run({ pay: 410000 }).pension, 20500);
  assert.equal(run({ pay: 300000 }).pension, 20500);
});

test('건강보험료 상한 9,431,580원과 하한 20,160원의 절반', () => {
  assert.equal(run({ pay: 150000000 }).health, 4715790);
  // 10,080 × 13.9% = 1,401.12
  assert.deepEqual(parts(run({ pay: 200000 })), [20500, 10080, 1400, 2000, 33980]);
});

test('60세 이상은 국민연금, 65세 이후 입사는 고용보험도 빠진다', () => {
  assert.deepEqual(parts(run({ age: 'over60' })), [0, 107850, 14990, 30000, 152840]);
  assert.deepEqual(parts(run({ age: 'new65' })), [0, 107850, 14990, 0, 122840]);
});

test('잘못된 입력', () => {
  assert.throws(() => run({ pay: 0 }), /월급/);
  assert.throws(() => run({ pay: NaN }), /월급/);
  assert.throws(() => run({ nonTaxable: -1 }), /비과세/);
  assert.throws(() => run({ nonTaxable: 3000000 }), /비과세/);
  assert.throws(() => run({ age: 'x' }), /나이/);
});
