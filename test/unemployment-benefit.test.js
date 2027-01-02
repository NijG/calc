import test from 'node:test';
import assert from 'node:assert/strict';
import { unemploymentBenefit } from '../lib/unemployment-benefit.js';

// 이직일 2027-01-15: 평균임금 기간은 2026-10-16 ~ 2027-01-15, 16 + 30 + 31 + 15 = 92일
const base = { leaveDate: '2027-01-15', wage3m: 9000000, bonusYear: 0, dayHours: 8, age: 'under50', insured: 'y3' };
const run = o => unemploymentBenefit({ ...base, ...o });

test('평균임금의 60%가 하한액보다 적으면 하한액', () => {
  const r = run({});
  assert.equal(r.avgDaily, 97826); // 9,000,000 ÷ 92 = 97,826.08
  assert.equal(r.min, 68480); // 10,700 × 8 × 0.8
  assert.equal(r.daily, 68480);
  assert.equal(r.days, 180);
  assert.equal(r.total, 12326400);
  assert.equal(r.basis, '하한액 적용');
});

test('2027년 이직자의 상한액은 최저임금 8시간분의 1.374배의 60%', () => {
  const r = run({ wage3m: 12000000 });
  assert.equal(r.max, 70568); // 10,700 × 8 × 1.374 × 0.6 = 70,568.64
  assert.equal(r.daily, 70568);
  assert.equal(r.total, 12702240);
  assert.equal(r.basis, '상한액 적용');
});

test('상한과 하한 사이면 평균임금의 60%, 상여금은 3/12만 더한다', () => {
  const r = run({ wage3m: 10700000 }); // 116,304.34 × 0.6 = 69,782.60
  assert.equal(r.daily, 69782);
  assert.equal(r.basis, '평균임금의 60%');
  assert.equal(run({ wage3m: 9700000, bonusYear: 4000000 }).daily, 69782);
});

test('2026년 12월 31일까지 이직했으면 종전 상한액과 2026년 최저임금', () => {
  const old = { leaveDate: '2026-12-31' };
  assert.equal(run({ ...old, wage3m: 12000000 }).daily, 68100); // 113,500 × 0.6
  assert.equal(run({ ...old, wage3m: 9000000 }).daily, 66048); // 10,320 × 8 × 0.8
  assert.equal(run({ leaveDate: '2027-01-01', wage3m: 12000000 }).daily, 70568);
});

test('하루 4시간이면 하한액은 절반', () => {
  const r = run({ dayHours: 4, wage3m: 3000000 });
  assert.equal(r.min, 34240); // 10,700 × 4 × 0.8
  assert.equal(r.daily, 34240);
});

test('별표 1 소정급여일수', () => {
  const terms = ['y0', 'y1', 'y3', 'y5', 'y10'];
  assert.deepEqual(terms.map(insured => run({ insured }).days), [120, 150, 180, 210, 240]);
  assert.deepEqual(terms.map(insured => run({ insured, age: 'over50' }).days), [120, 180, 210, 240, 270]);
});

test('수급기간 12개월과 신고 기한', () => {
  const r = run({ insured: 'y0' });
  assert.equal(r.endDate, '2028-01-15');
  // 9월 11~17일 대기 7일 + 9월 18일~1월 15일 120일(13 + 31 + 30 + 31 + 15)
  assert.equal(r.applyBy, '2027-09-11');
  assert.equal(run({ leaveDate: '2027-02-28' }).endDate, '2028-02-29');
});

test('잘못된 입력', () => {
  assert.throws(() => run({ leaveDate: '2025-12-31' }), /2026년/);
  assert.throws(() => run({ leaveDate: '2028-01-01' }), /2028년/);
  assert.throws(() => run({ leaveDate: '' }));
  assert.throws(() => run({ wage3m: 0 }), /급여/);
  assert.throws(() => run({ bonusYear: -1 }), /상여금/);
  assert.throws(() => run({ dayHours: 0 }), /근로시간/);
  assert.throws(() => run({ dayHours: 9 }), /근로시간/);
  assert.throws(() => run({ age: 'x' }), /나이/);
  assert.throws(() => run({ insured: 'x' }), /가입기간/);
});
