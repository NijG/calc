import test from 'node:test';
import assert from 'node:assert/strict';
import { carTax } from '../lib/car-tax.js';

const calc = o => carTax({
  type: 'engine', cc: 1998, registered: '2020-03-15', year: 2027, payMonth: 'none', rate: 5, ...o,
});

test('서초구청 예시: 1,997cc, 2008-03-01 등록, 2017년 1기분 119,820 + 35,940 = 155,760원', () => {
  const r = calc({ cc: 1997, registered: '2008-03-01', year: 2017 });
  assert.equal(r.firstTotal, 155760);
  assert.equal(r.yearly, 239640); // 119,820 × 2
});

test('본문 예시: 1,998cc 8년차, 1월 연납', () => {
  const r = calc({ payMonth: '1' });
  assert.equal(r.yearly, 279720); // 399,600 × 70%
  assert.equal(r.firstTotal, 181810); // 139,860 + 41,950
  assert.equal(r.yearlyTotal, 363620);
  assert.equal(r.discount, 12790); // 279,720 × 334/365 × 5% = 12,798.15
  assert.equal(r.payTotal, 347000); // 266,930 + 80,070
  assert.equal(r.saving, 16620);
  assert.equal(r.ageText, '8년차, 30% 경감');
});

test('음성군청 차령 예시: 2005-07-01 등록차의 2007년 차령은 1기분 2년, 2기분 3년', () => {
  const o = { cc: 1600, registered: '2005-07-01', year: 2007 };
  const r = calc(o);
  assert.equal(r.firstTotal, 145600); // 112,000 + 33,600
  assert.equal(r.secondTotal, 138320); // 106,400 + 31,920
  assert.equal(r.ageText, '1기분 2년차 0%, 2기분 3년차 5% 경감');
  assert.equal(calc({ ...o, registered: '2005-06-30' }).firstTotal, 138320); // 상반기 등록은 1기분도 3년차
  // 6월 연납: 2기분 × 5%, 9월 연납: 2기분 × 92/184 × 5%
  const june = calc({ ...o, payMonth: '6' });
  assert.equal(june.discount, 5320);
  assert.equal(june.payTotal, 277000); // 213,080 + 63,920
  const sep = calc({ ...o, payMonth: '9' });
  assert.equal(sep.discount, 2660);
  assert.equal(sep.payTotal, 280460); // 215,740 + 64,720
});

test('배기량 경계: 1,000cc와 1,600cc는 낮은 세액, 1cc만 넘어도 전체에 높은 세액', () => {
  const y = cc => calc({ cc, registered: '2026-01-01' }).yearly; // 2년차, 경감 없음
  assert.equal(y(1000), 80000);
  assert.equal(y(1001), 140140);
  assert.equal(y(1600), 224000);
  assert.equal(y(1601), 320200);
});

test('차령 경감은 12년차 50%가 최대', () => {
  const y = registered => calc({ cc: 2000, registered }).yearly;
  assert.equal(y('2017-01-01'), 220000); // 11년차 45%
  assert.equal(y('2016-01-01'), 200000); // 12년차 50%
  assert.equal(y('2005-01-01'), 200000);
});

test('전기차: 배기량·차령과 관계없이 10만 원 + 지방교육세 3만 원', () => {
  const r = calc({ type: 'other', cc: 0, registered: '2015-01-01', payMonth: '1' });
  assert.equal(r.yearlyTotal, 130000);
  assert.equal(r.discount, 4570); // 100,000 × 334/365 × 5% = 4,575.3
  assert.equal(r.payTotal, 124050); // 95,430 + 28,620
});

test('윤년(2028년) 연납은 366일로 나눈다', () => {
  const ev = { type: 'other', payMonth: '3' };
  assert.equal(calc({ ...ev, year: 2027 }).discount, 3760); // 5,000 × 275/365 = 3,767.1
  assert.equal(calc({ ...ev, year: 2028 }).discount, 3750); // 5,000 × 275/366 = 3,756.8
});

test('이자율 0%면 연납해도 금액이 같다', () => {
  const r = calc({ payMonth: '1', rate: 0 });
  assert.equal(r.saving, 0);
  assert.equal(r.payTotal, r.yearlyTotal);
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ cc: 0 }), /배기량/);
  assert.throws(() => calc({ cc: NaN }), /배기량/);
  assert.throws(() => calc({ registered: '2028-01-01' }), /늦습니다/);
  assert.throws(() => calc({ registered: '2027-01-01' }), /등록한 해/);
  assert.throws(() => calc({ registered: '' }), /날짜 형식/);
  assert.throws(() => calc({ year: NaN }), /과세연도/);
  assert.throws(() => calc({ rate: -1 }), /이자율/);
  assert.throws(() => calc({ payMonth: '2' }), /납부 방법/);
  assert.throws(() => calc({ type: 'x' }), /차 종류/);
});
