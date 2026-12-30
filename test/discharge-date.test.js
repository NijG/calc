import test from 'node:test';
import assert from 'node:assert/strict';
import { dischargeDate } from '../lib/discharge-date.js';

const end = (branch, start, excluded = 0) => dischargeDate({ branch, start, excluded, base: '2026-12-30' }).date;

test('국방부 단축 조견표의 입대일과 전역일', () => {
  // https://www.mnd.go.kr/mnd/269/subview.do
  assert.equal(end('army', '2020-06-02'), '2021-12-01');
  assert.equal(end('army', '2020-06-15'), '2021-12-14');
  assert.equal(end('navy', '2020-04-15'), '2021-12-14');
  assert.equal(end('air', '2020-03-15'), '2021-12-14');
});

test('육군 2026-06-15 입대, 2026-12-30 기준', () => {
  // 전체: 6/15부터 1년 365일 + 다음 해 6/15~12/14 183일 = 548일. 6/15~12/30은 입대일을 포함해 199일. 199/548 = 36.31%
  const r = dischargeDate({ branch: 'army', start: '2026-06-15', excluded: 0, base: '2026-12-30' });
  assert.deepEqual(r, {
    date: '2027-12-14', weekday: '화요일', left: '349일 남음', progress: '36.3%',
    served: 199, total: 548, months: '18개월', before100: '2027-09-05 (일)',
  });
});

test('같은 날 들어가도 복무 종류에 따라 다르다', () => {
  assert.equal(end('army', '2026-12-28'), '2028-06-27');
  assert.equal(end('navy', '2026-12-28'), '2028-08-27');
  assert.equal(end('air', '2026-12-28'), '2028-09-27');
  assert.equal(end('social', '2026-12-28'), '2028-09-27');
});

test('1일 입대는 전달 말일, 끝나는 달에 같은 날짜가 없으면 그 달 말일', () => {
  assert.equal(end('army', '2027-01-01'), '2028-06-30');
  assert.equal(end('army', '2026-08-31'), '2028-02-29');
  assert.equal(end('army', '2027-08-31'), '2029-02-28');
  assert.equal(end('army', '2027-08-30'), '2029-02-28');
  assert.equal(end('army', '2027-08-29'), '2029-02-28');
  assert.equal(end('army', '2027-08-28'), '2029-02-27');
  assert.equal(end('navy', '2026-10-31'), '2028-06-30');
});

test('복무기간에서 빠지는 일수만큼 늦어진다', () => {
  assert.equal(end('army', '2026-12-28', 10), '2028-07-07');
});

test('입대 전, 입대일, 마지막 날, 전역 후', () => {
  const at = base => dischargeDate({ branch: 'army', start: '2026-06-15', excluded: 0, base });
  assert.equal(at('2026-06-14').served, 0);
  assert.equal(at('2026-06-14').progress, '0.0%');
  assert.equal(at('2026-06-15').served, 1);
  assert.equal(at('2027-12-13').left, '1일 남음');
  assert.equal(at('2027-12-13').progress, '99.8%');
  assert.equal(at('2027-12-14').left, '오늘이 마지막 날');
  assert.equal(at('2027-12-14').progress, '100.0%');
  assert.equal(at('2027-12-20').left, '6일 지남');
  assert.equal(at('2027-12-20').served, 548);
});

test('잘못된 입력은 오류', () => {
  const ok = { branch: 'army', start: '2026-06-15', excluded: 0, base: '2026-12-30' };
  assert.throws(() => dischargeDate({ ...ok, start: '2020-06-01' }), /단축 일수/);
  assert.throws(() => dischargeDate({ ...ok, start: '2026-02-30' }), /없는 날짜/);
  assert.throws(() => dischargeDate({ ...ok, branch: 'x' }), /복무 종류/);
  for (const excluded of [-1, 1.5, NaN]) assert.throws(() => dischargeDate({ ...ok, excluded }), /일수/);
});
