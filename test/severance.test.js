import test from 'node:test';
import assert from 'node:assert/strict';
import { severance } from '../lib/severance.js';

test('5년 근무, 3개월 900만 원', () => {
  const r = severance({ start: '2020-01-01', lastDay: '2024-12-31', wage3m: 9000000 });
  assert.equal(r.retireDate, '2025-01-01');
  assert.equal(r.serviceDays, 1827);
  assert.equal(r.periodFrom, '2024-10-01');
  assert.equal(r.periodDays, 92);
  // 9,000,000 / 92 × 30 × 1827 / 365 = 14,689,994.04…
  assert.equal(r.amount, 14689994);
});

test('상여금·연차수당은 3/12만 더한다', () => {
  const base = severance({ start: '2020-01-01', lastDay: '2024-12-31', wage3m: 9000000 });
  const withBonus = severance({ start: '2020-01-01', lastDay: '2024-12-31', wage3m: 9000000, bonusYear: 1200000, leavePay: 400000 });
  // 3개월 임금에 (1,200,000 + 400,000) × 3/12 = 400,000이 더해진다
  assert.equal(base.amount, 14689994);
  assert.equal(withBonus.amount, Math.floor((9400000 / 92) * 30 * 1827 / 365));
});

test('1년 미만은 대상이 아니다', () => {
  const r = severance({ start: '2024-01-02', lastDay: '2024-12-30', wage3m: 9000000 });
  assert.equal(r.eligible, false);
  assert.equal(r.amount, 0);
});

test('딱 1년(365일)이면 대상이다', () => {
  const r = severance({ start: '2023-03-02', lastDay: '2024-02-29', wage3m: 9000000 });
  assert.equal(r.serviceDays, 365);
  assert.equal(r.eligible, true);
});

test('3개월 전 같은 날이 없으면 말일로 맞춘다', () => {
  const r = severance({ start: '2020-01-01', lastDay: '2025-05-30', wage3m: 9000000 });
  assert.equal(r.retireDate, '2025-05-31');
  assert.equal(r.periodFrom, '2025-02-28');
  assert.equal(r.periodDays, 92);
});

test('잘못된 입력', () => {
  assert.throws(() => severance({ start: '2024-02-30', lastDay: '2025-01-01', wage3m: 1 }));
  assert.throws(() => severance({ start: '2025-01-01', lastDay: '2024-01-01', wage3m: 1 }));
});
