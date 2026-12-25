import test from 'node:test';
import assert from 'node:assert/strict';
import { overtimePay } from '../lib/overtime-pay.js';

const calc = o => overtimePay({
  size: 'five', hourly: 10000, overtimeHours: 0, nightHours: 0, holidayHours: 0, holidayOverHours: 0, ...o,
});

test('본문 예시: 시급 12,000원, 연장 10·야간 3·휴일 8·휴일 초과 2시간', () => {
  const r = calc({ hourly: 12000, overtimeHours: 10, nightHours: 3, holidayHours: 8, holidayOverHours: 2 });
  assert.equal(r.overtime, 180000); // 12,000 × 10 × 1.5
  assert.equal(r.night, 18000); // 12,000 × 3 × 0.5
  assert.equal(r.holiday, 144000); // 12,000 × 8 × 1.5
  assert.equal(r.holidayOver, 48000); // 12,000 × 2 × 2
  assert.equal(r.total, 390000);
  assert.equal(r.basePay, 240000); // 12,000 × 20
  assert.equal(r.premium, 150000);
});

test('연장과 야간이 겹치면 시급의 2배', () => {
  assert.equal(calc({ overtimeHours: 2, nightHours: 2 }).total, 40000);
});

test('고용노동부 상담 계산식과 같다: 휴일 총시간 × 150% + 8시간 초과 × 50% + 야간 × 50%', () => {
  // 휴일 10시간, 그중 야간 1시간: 10,000 × (15 + 1 + 0.5) = 165,000
  assert.equal(calc({ holidayHours: 8, holidayOverHours: 2, nightHours: 1 }).total, 165000);
});

test('경계: 휴일 딱 8시간은 1.5배, 소정근로 중 야간만 있으면 50%만', () => {
  assert.equal(calc({ holidayHours: 8 }).total, 120000);
  const n = calc({ nightHours: 8 });
  assert.equal(n.total, 40000);
  assert.equal(n.basePay, 0);
});

test('5명 미만 사업장은 가산 없이 일한 시간의 시급만', () => {
  const r = calc({ size: 'under5', overtimeHours: 10, nightHours: 3, holidayHours: 8, holidayOverHours: 2 });
  assert.equal(r.applies, false);
  assert.equal(r.night, 0);
  assert.equal(r.total, 200000);
  assert.equal(r.premium, 0);
});

test('30분 단위와 원 단위 반올림: 11,111 × 1.5 × 1.5 = 24,999.75 → 25,000원', () => {
  assert.equal(calc({ hourly: 11111, overtimeHours: 1.5 }).total, 25000);
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ hourly: 0, overtimeHours: 1 }), /통상시급/);
  assert.throws(() => calc({}), /하나 이상/);
  assert.throws(() => calc({ overtimeHours: -1 }), /0 이상/);
  assert.throws(() => calc({ overtimeHours: NaN }), /0 이상/);
  assert.throws(() => calc({ holidayHours: 5, holidayOverHours: 1 }), /8시간 이상/);
  assert.throws(() => calc({ size: 'x', overtimeHours: 1 }), /규모/);
});
