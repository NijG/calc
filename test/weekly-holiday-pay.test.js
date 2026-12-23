import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyHolidayPay } from '../lib/weekly-holiday.js';

test('주 40시간이면 8시간분', () => {
  const r = weeklyHolidayPay({ hourly: 10000, weeklyHours: 40 });
  assert.equal(r.holidayHours, 8);
  assert.equal(r.amount, 80000);
});

test('주 20시간이면 4시간분', () => {
  assert.equal(weeklyHolidayPay({ hourly: 10000, weeklyHours: 20 }).amount, 40000);
});

test('40시간을 넘어도 8시간까지만', () => {
  assert.equal(weeklyHolidayPay({ hourly: 10000, weeklyHours: 52 }).holidayHours, 8);
});

test('주 15시간은 대상, 14.5시간은 아님', () => {
  assert.equal(weeklyHolidayPay({ hourly: 10000, weeklyHours: 15 }).amount, 30000);
  const r = weeklyHolidayPay({ hourly: 10000, weeklyHours: 14.5 });
  assert.equal(r.eligible, false);
  assert.equal(r.amount, 0);
});

test('월 환산은 365/7/12주', () => {
  assert.equal(weeklyHolidayPay({ hourly: 10000, weeklyHours: 40 }).monthly, Math.round(80000 * 365 / 84));
});
