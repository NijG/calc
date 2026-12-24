import test from 'node:test';
import assert from 'node:assert/strict';
import { weekNumber } from '../lib/week-number.js';

test('ISO: 2026-12-24(목)은 2026년 52주차, 12/21(월)~12/27(일)', () => {
  const r = weekNumber({ date: '2026-12-24', system: 'iso' });
  assert.equal(r.label, '2026년 52주차');
  assert.equal(r.range, '2026-12-21 (월) ~ 2026-12-27 (일)');
  assert.equal(r.monthWeek, '2026년 12월 넷째 주');
  assert.equal(r.totalWeeks, '53주'); // 2026년 1월 1일이 목요일
  assert.equal(r.weekday, '목요일');
  assert.equal(r.dayOfYear, 358);
  assert.equal(r.daysLeft, 7);
});

test('ISO: 주차 달력은 2025-12-29(월)부터 53주, 이번 주 표시', () => {
  const r = weekNumber({ date: '2026-12-24', system: 'iso' });
  assert.equal(r.rows.length, 53);
  assert.deepEqual(r.rows[0], { n: 1, start: '2025-12-29 (월)', end: '2026-01-04 (일)', current: false });
  assert.equal(r.rows[52].end, '2027-01-03 (일)');
  assert.deepEqual(r.rows.filter(x => x.current).map(x => x.n), [52]);
});

test('ISO: 새해 첫날이 지난해 주차에 들어가는 경우', () => {
  const r = weekNumber({ date: '2027-01-01', system: 'iso' });
  assert.equal(r.label, '2026년 53주차');
  assert.equal(r.range, '2026-12-28 (월) ~ 2027-01-03 (일)');
  assert.equal(r.monthWeek, '2026년 12월 다섯째 주');
  assert.equal(r.dayOfYear, 1);
  assert.equal(r.daysLeft, 364);
  assert.equal(weekNumber({ date: '2027-01-04', system: 'iso' }).label, '2027년 1주차');
  assert.equal(weekNumber({ date: '2027-01-04', system: 'iso' }).totalWeeks, '52주');
  assert.equal(weekNumber({ date: '2028-01-01', system: 'iso' }).label, '2027년 52주차');
  assert.equal(weekNumber({ date: '2025-12-29', system: 'iso' }).label, '2026년 1주차');
});

test('ISO: 1월 1일이 수요일인 윤년(2020)은 53주', () => {
  assert.equal(weekNumber({ date: '2020-06-01', system: 'iso' }).totalWeeks, '53주');
  assert.equal(weekNumber({ date: '2020-12-31', system: 'iso' }).label, '2020년 53주차');
});

test('1월 1일 기준(일요일 시작): 2026-12-24는 52주차, 12/20(일)~12/26(토)', () => {
  const r = weekNumber({ date: '2026-12-24', system: 'sun' });
  assert.equal(r.label, '2026년 52주차');
  assert.equal(r.range, '2026-12-20 (일) ~ 2026-12-26 (토)');
  assert.equal(r.monthWeek, '2026년 12월 넷째 주');
  assert.equal(r.totalWeeks, '53주');
  assert.equal(r.rows.length, 53);
});

test('1월 1일 기준: 첫 주와 마지막 주는 그 해 안의 날만 센다', () => {
  const r = weekNumber({ date: '2027-01-01', system: 'sun' });
  assert.equal(r.label, '2027년 1주차');
  assert.equal(r.range, '2027-01-01 (금) ~ 2027-01-02 (토)');
  assert.equal(r.monthWeek, '2027년 1월 첫째 주');
  assert.equal(r.rows.at(-1).start, '2027-12-26 (일)');
  assert.equal(r.rows.at(-1).end, '2027-12-31 (금)');
});

test('1월 1일 기준: 토요일에 시작하는 윤년(2028)은 54주, 2028-01-02(일)은 2주차', () => {
  assert.equal(weekNumber({ date: '2028-06-01', system: 'sun' }).totalWeeks, '54주');
  assert.equal(weekNumber({ date: '2028-01-02', system: 'sun' }).label, '2028년 2주차');
  assert.equal(weekNumber({ date: '2028-01-02', system: 'mon' }).label, '2028년 1주차');
});

test('1월 1일 기준(월요일 시작): 2026-12-24는 52주차, 12/21(월)~12/27(일)', () => {
  const r = weekNumber({ date: '2026-12-24', system: 'mon' });
  assert.equal(r.label, '2026년 52주차');
  assert.equal(r.range, '2026-12-21 (월) ~ 2026-12-27 (일)');
  assert.equal(r.totalWeeks, '53주');
});

test('달력 여섯째 줄: 2025-08-31(일)은 일요일 시작 기준 8월 여섯째 주', () => {
  // 2025년 8월 1일은 금요일이라 8월 달력이 여섯 줄이다.
  assert.equal(weekNumber({ date: '2025-08-31', system: 'sun' }).monthWeek, '2025년 8월 여섯째 주');
  assert.equal(weekNumber({ date: '2025-08-31', system: 'iso' }).monthWeek, '2025년 8월 넷째 주');
});

test('잘못된 입력은 오류', () => {
  assert.throws(() => weekNumber({ date: '2026-02-30', system: 'iso' }), /없는 날짜/);
  assert.throws(() => weekNumber({ date: '', system: 'iso' }), /날짜 형식/);
  assert.throws(() => weekNumber({ date: '2026-12-24', system: 'x' }), /방식/);
});
