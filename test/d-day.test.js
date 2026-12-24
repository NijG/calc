import test from 'node:test';
import assert from 'node:assert/strict';
import { dday } from '../lib/dday.js';

test('남은 날: 2026-12-24 → 2027-01-01은 D-8', () => {
  const r = dday({ base: '2026-12-24', target: '2027-01-01', nth: 100 });
  assert.equal(r.label, 'D-8');
  assert.equal(r.days, 8);
  assert.equal(r.inclusive, 9);
  assert.equal(r.weeks, '1주 1일');
  assert.equal(r.targetDay, '2027-01-01 (금)');
});

test('기준일을 1일째로 센 100일째 날', () => {
  assert.equal(dday({ base: '2026-12-24', target: '2026-12-24', nth: 100 }).nthDate, '2027-04-02 (금)');
  assert.equal(dday({ base: '2026-12-24', target: '2026-12-24', nth: 1 }).nthDate, '2026-12-24 (목)');
});

test('당일은 D-Day', () => {
  const r = dday({ base: '2026-12-24', target: '2026-12-24', nth: 100 });
  assert.equal(r.label, 'D-Day');
  assert.equal(r.days, 0);
  assert.equal(r.inclusive, 1);
  assert.equal(r.weeks, '0일');
});

test('지난 날은 D+', () => {
  const r = dday({ base: '2026-12-24', target: '2026-12-01', nth: 100 });
  assert.equal(r.label, 'D+23');
  assert.equal(r.inclusive, 24);
  assert.equal(r.weeks, '3주 2일');
});

test('윤년 2월 29일을 센다', () => {
  assert.equal(dday({ base: '2028-02-28', target: '2028-03-01', nth: 1 }).days, 2);
  assert.equal(dday({ base: '2027-02-28', target: '2027-03-01', nth: 1 }).days, 1);
  assert.equal(dday({ base: '2027-01-01', target: '2027-01-22', nth: 1 }).weeks, '3주');
});

test('잘못된 입력은 오류', () => {
  assert.throws(() => dday({ base: '2026-02-30', target: '2026-12-24', nth: 100 }));
  assert.throws(() => dday({ base: '2026-12-24', target: '2026-12-24', nth: 0 }));
  assert.throws(() => dday({ base: '2026-12-24', target: '2026-12-24', nth: 1.5 }));
});
