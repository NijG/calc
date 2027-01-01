import test from 'node:test';
import assert from 'node:assert/strict';
import { hourlyMonthly } from '../lib/hourly-monthly.js';

test('2026년 최저임금 10,320원, 주 40시간이면 209시간, 2,156,880원 (고용노동부 고시)', () => {
  const r = hourlyMonthly({ mode: 'toMonthly', amount: 10320, weeklyHours: 40 });
  assert.equal(r.holidayHours, 8);
  assert.equal(r.monthHours, 209);
  assert.equal(r.monthHoursExact, 208.57); // 48 × 365 ÷ 84 = 208.571…
  assert.equal(r.monthly, 2156880);
  assert.equal(r.yearly, 25882560);
});

test('2027년 최저임금 10,700원, 주 40시간이면 2,236,300원 (고용노동부고시 제2026-60호)', () => {
  const r = hourlyMonthly({ mode: 'toMonthly', amount: 10700, weeklyHours: 40 });
  assert.equal(r.monthly, 2236300);
  assert.equal(r.yearly, 26835600);
});

test('주 20시간: 주휴 4시간, (24 × 365 ÷ 84 = 104.29) → 104시간', () => {
  const r = hourlyMonthly({ mode: 'toMonthly', amount: 10000, weeklyHours: 20 });
  assert.equal(r.holidayHours, 4);
  assert.equal(r.monthHours, 104);
  assert.equal(r.monthly, 1040000);
});

test('주 15시간은 주휴 3시간 포함, 14시간은 주휴 없음', () => {
  const a = hourlyMonthly({ mode: 'toMonthly', amount: 10000, weeklyHours: 15 });
  assert.equal(a.holidayHours, 3);
  assert.equal(a.monthHours, 78); // 18 × 365 ÷ 84 = 78.21
  const b = hourlyMonthly({ mode: 'toMonthly', amount: 10000, weeklyHours: 14 });
  assert.equal(b.eligible, false);
  assert.equal(b.holidayHours, 0);
  assert.equal(b.monthHours, 61); // 14 × 365 ÷ 84 = 60.83
  assert.equal(b.monthly, 610000);
});

test('월급 → 시급: 2,090,000원 ÷ 209시간 = 10,000원, 2,500,000원 → 11,962원', () => {
  assert.equal(hourlyMonthly({ mode: 'toHourly', amount: 2090000, weeklyHours: 40 }).hourly, 10000);
  assert.equal(hourlyMonthly({ mode: 'toHourly', amount: 2500000, weeklyHours: 40 }).hourly, 11962); // 11,961.72
});

test('잘못된 입력', () => {
  assert.throws(() => hourlyMonthly({ mode: 'toMonthly', amount: 0, weeklyHours: 40 }));
  assert.throws(() => hourlyMonthly({ mode: 'toMonthly', amount: 10000, weeklyHours: 0 }));
  assert.throws(() => hourlyMonthly({ mode: 'toMonthly', amount: 10000, weeklyHours: 41 }));
  assert.throws(() => hourlyMonthly({ mode: 'x', amount: 10000, weeklyHours: 40 }));
});
