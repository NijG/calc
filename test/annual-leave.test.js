import test from 'node:test';
import assert from 'node:assert/strict';
import { annualLeave, annualDays } from '../lib/annual-leave.js';

test('1년 미만은 한 달마다 1일, 11개월이면 11일', () => {
  const r = annualLeave({ start: '2026-01-01', base: '2026-12-23' });
  // 2026-12-01에 11개월째 발생, 2027-01-01에 1년이 차서 15일 발생
  assert.equal(r.leave, 11);
  assert.equal(r.firstYear, 11);
  assert.equal(r.total, 11);
  assert.equal(r.service, '0년 11개월');
  assert.equal(r.nextDate, '2027-01-01');
  assert.equal(r.nextDays, 15);
});

test('딱 1년을 채운 다음 날 15일, 누적 26일', () => {
  const r = annualLeave({ start: '2025-01-01', base: '2026-01-01' });
  assert.equal(r.leave, 15);
  assert.equal(r.total, 26);
  assert.equal(r.service, '1년 0개월');
  assert.equal(r.nextDate, '2027-01-01');
  assert.equal(r.nextDays, 15);
  // 하루 전에는 아직 1년 미만
  assert.equal(annualLeave({ start: '2025-01-01', base: '2025-12-31' }).leave, 11);
});

test('6년 근속은 17일, 다음 해 18일', () => {
  const r = annualLeave({ start: '2020-03-02', base: '2026-12-23' });
  // 15, 15, 16, 16, 17, 17 = 96일 + 첫해 11일 = 107일
  assert.equal(r.leave, 17);
  assert.equal(r.total, 107);
  assert.equal(r.service, '6년 9개월');
  assert.equal(r.nextDate, '2027-03-02');
  assert.equal(r.nextDays, 18);
});

test('가산 휴가는 25일이 한도', () => {
  assert.equal(annualDays(19), 24);
  assert.equal(annualDays(21), 25);
  assert.equal(annualDays(40), 25);
  assert.equal(annualLeave({ start: '1990-01-01', base: '2026-12-23' }).leave, 25);
});

test('입사 당일은 0일, 말일 입사는 다음 달 1일에 발생', () => {
  const r = annualLeave({ start: '2026-12-23', base: '2026-12-23' });
  assert.equal(r.leave, 0);
  assert.equal(r.nextDate, '2027-01-23');
  assert.equal(r.nextDays, 1);
  // 1월 31일 입사: 2월에는 31일이 없어 2월 말일에 1개월이 끝나고 3월 1일에 1일 발생
  assert.equal(annualLeave({ start: '2026-01-31', base: '2026-02-28' }).leave, 0);
  assert.equal(annualLeave({ start: '2026-01-31', base: '2026-03-01' }).leave, 1);
});

test('잘못된 입력', () => {
  assert.throws(() => annualLeave({ start: '2026-02-30', base: '2026-12-23' }));
  assert.throws(() => annualLeave({ start: '2026-12-24', base: '2026-12-23' }));
});
