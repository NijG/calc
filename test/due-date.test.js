import test from 'node:test';
import assert from 'node:assert/strict';
import { dueDate } from '../lib/due-date.js';

test('마지막 생리 시작일 2026-10-01 → 예정일 2027-07-08', () => {
  // 10/1부터 다음 해 7/1까지 273일 + 7일 = 280일. 10/1부터 12/30까지 90일 = 12주 6일.
  const r = dueDate({ mode: 'lmp', date: '2026-10-01', base: '2026-12-30' });
  assert.equal(r.due, '2027-07-08');
  assert.equal(r.weekday, '목요일');
  assert.equal(r.weeks, '12주 6일');
  assert.equal(r.left, '190일 남음');
  assert.equal(r.stage, '초기 (14주 전)');
  assert.equal(r.lmp, '2026-10-01 (목)');
  assert.equal(r.week14, '2027-01-07 (목)');
  assert.equal(r.week28, '2027-04-15 (목)');
  assert.equal(r.week37, '2027-06-17 (목)');
});

test('달을 옮겨 세는 방법과 하루 차이 나는 경우: 2026-12-01 → 2027-09-07', () => {
  assert.equal(dueDate({ mode: 'lmp', date: '2026-12-01', base: '2026-12-30' }).due, '2027-09-07');
});

test('윤년 2월 29일을 센다: 2027-06-01 → 2028-03-07', () => {
  const r = dueDate({ mode: 'lmp', date: '2027-06-01', base: '2027-06-01' });
  assert.equal(r.due, '2028-03-07');
  assert.equal(r.weekday, '화요일');
  assert.equal(r.weeks, '0주 0일');
});

test('병원에서 받은 예정일로 주수를 거꾸로 구한다', () => {
  const r = dueDate({ mode: 'due', date: '2027-07-15', base: '2026-12-30' });
  assert.equal(r.due, '2027-07-15');
  assert.equal(r.lmp, '2026-10-08 (목)');
  assert.equal(r.weeks, '11주 6일');
  assert.equal(r.left, '197일 남음');
});

test('초기·중기·후기 경계와 예정일 전후', () => {
  const at = base => dueDate({ mode: 'lmp', date: '2026-10-01', base });
  assert.equal(at('2027-01-06').stage, '초기 (14주 전)');
  assert.equal(at('2027-01-07').stage, '중기 (14주~28주 전)');
  assert.equal(at('2027-04-14').stage, '중기 (14주~28주 전)');
  assert.equal(at('2027-04-15').stage, '후기 (28주부터)');
  assert.equal(at('2027-07-08').weeks, '40주 0일');
  assert.equal(at('2027-07-08').left, '오늘이 예정일');
  assert.equal(at('2027-07-11').left, '3일 지남');
  assert.equal(at('2027-07-22').stage, '후기 (28주부터)');
  assert.match(at('2027-07-23').stage, /42주가 넘었습니다/);
});

test('잘못된 입력은 오류', () => {
  assert.throws(() => dueDate({ mode: 'lmp', date: '2026-10-01', base: '2026-09-30' }), /빠릅니다/);
  assert.throws(() => dueDate({ mode: 'due', date: '2027-07-08', base: '2026-09-30' }), /280일/);
  assert.throws(() => dueDate({ mode: 'lmp', date: '2026-02-30', base: '2026-12-30' }), /없는 날짜/);
  assert.throws(() => dueDate({ mode: 'x', date: '2026-10-01', base: '2026-12-30' }));
});
