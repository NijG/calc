import test from 'node:test';
import assert from 'node:assert/strict';
import { rentTaxCredit } from '../lib/rent-tax-credit.js';

const calc = o => rentTaxCredit({
  year: '2026', salary: 45000000, income: 0, monthlyRent: 600000, start: '2025-09-01', months: 24, ...o,
});

test('본문 예시 1: 월세 60만 원, 1년 내내 거주, 총급여 4,500만 원', () => {
  const r = calc();
  assert.equal(r.period, '2025-09-01 ~ 2027-08-31 (730일)');
  assert.equal(r.days, 365);
  assert.equal(r.rent, 7200000); // 14,400,000 ÷ 730 × 365
  assert.equal(r.credit, 1224000); // × 17%
  assert.equal(r.over, 0);
});

test('본문 예시 2: 5월 1일 입주, 월세 50만 원, 총급여 6,000만 원', () => {
  const r = calc({ salary: 60000000, monthlyRent: 500000, start: '2026-05-01', months: 12 });
  assert.equal(r.days, 245); // 31+30+31+31+30+31+30+31
  assert.equal(r.rent, 4027397); // 6,000,000 × 245 ÷ 365 = 4,027,397.26
  assert.equal(r.credit, 604109); // × 15% = 604,109.55
  assert.equal(r.rateText, '15%');
});

test('연 1,000만 원 한도: 최대 170만 원 또는 150만 원', () => {
  const o = { monthlyRent: 1000000, start: '2026-01-01', months: 12 };
  const r = calc(o);
  assert.equal(r.rent, 12000000);
  assert.equal(r.base, 10000000);
  assert.equal(r.over, 2000000);
  assert.equal(r.credit, 1700000);
  assert.equal(calc({ ...o, salary: 80000000 }).credit, 1500000);
});

test('총급여 경계: 5,500만 원까지 17%, 8,000만 원까지 15%, 넘으면 0원', () => {
  const rate = salary => calc({ salary }).rateText;
  assert.equal(rate(55000000), '17%');
  assert.equal(rate(55000001), '15%');
  assert.equal(rate(80000000), '15%');
  assert.match(rate(80000001), /대상 아님/);
  assert.equal(calc({ salary: 80000001 }).credit, 0);
});

test('종합소득금액 경계: 4,500만 원 초과면 15%, 7,000만 원 초과면 대상 아님', () => {
  const rate = income => calc({ income }).rateText;
  assert.equal(rate(45000000), '17%');
  assert.equal(rate(45000001), '15%');
  assert.equal(rate(70000000), '15%');
  assert.match(rate(70000001), /대상 아님/);
});

test('계약이 그해에 끝나면 끝나는 날까지만 센다', () => {
  const r = calc({ start: '2025-02-01', months: 12 }); // 2026-01-31까지
  assert.equal(r.days, 31);
  assert.equal(r.rent, 611506); // 7,200,000 × 31 ÷ 365 = 611,506.8
});

test('윤년(2024년)은 366일', () => {
  const r = calc({ year: '2024', start: '2024-01-01', months: 12 });
  assert.equal(r.days, 366);
  assert.equal(r.rent, 7200000);
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ year: '2023' }), /귀속연도/);
  assert.throws(() => calc({ salary: 0 }), /총급여/);
  assert.throws(() => calc({ salary: NaN }), /총급여/);
  assert.throws(() => calc({ income: -1 }), /종합소득금액/);
  assert.throws(() => calc({ monthlyRent: 0 }), /월세/);
  assert.throws(() => calc({ months: 0 }), /계약 기간/);
  assert.throws(() => calc({ months: NaN }), /계약 기간/);
  assert.throws(() => calc({ start: '' }), /날짜 형식/);
  assert.throws(() => calc({ start: '2027-01-01' }), /겹치지 않습니다/);
  assert.throws(() => calc({ start: '2025-01-01', months: 12 }), /겹치지 않습니다/); // 2025-12-31에 끝남
});
