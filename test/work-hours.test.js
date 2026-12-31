import test from 'node:test';
import assert from 'node:assert/strict';
import { workHours } from '../lib/work-hours.js';

const calc = o => workHours({
  start: '09:00', end: '18:00', rest: 60, days: 5, start2: '09:00', end2: '13:00', rest2: 0, days2: 0, ...o,
});

test('본문 예시: 9시~18시, 휴게 1시간, 주 5일', () => {
  const r = calc({});
  assert.equal(r.dayText, '8시간');
  assert.equal(r.dayHours, 8);
  assert.equal(r.stayText, '9시간');
  assert.equal(r.weekText, '40시간');
  assert.equal(r.overtimeText, '0분');
  assert.equal(r.limitText, '52시간 이내');
  assert.equal(r.monthHours.toFixed(2), '173.81'); // 40 × 365 ÷ 7 ÷ 12
  assert.equal(r.breakNeed, '1시간 이상');
  assert.equal(r.breakCheck, '기준 충족');
  assert.equal(r.nightText, '0분');
});

test('본문 예시: 평일 9시~18시 30분에 토요일 4시간', () => {
  const r = calc({ end: '18:30', days2: 1 });
  assert.equal(r.dayText, '8시간 30분');
  assert.equal(r.dayHours, 8.5);
  assert.equal(r.weekText, '46시간 30분'); // 8.5 × 5 + 4
  assert.equal(r.overtimeText, '6시간 30분'); // 하루 초과 2.5 + 주 40시간 초과 4
});

test('본문 예시: 밤 10시~아침 7시는 다음 날 퇴근', () => {
  const r = calc({ start: '22:00', end: '07:00' });
  assert.equal(r.dayText, '8시간');
  assert.equal(r.nightText, '8시간'); // 22시~6시
});

test('야간 시간: 새벽 출근과 자정을 넘긴 퇴근', () => {
  assert.equal(calc({ start: '05:00', end: '14:00' }).nightText, '1시간');
  assert.equal(calc({ start: '18:00', end: '02:30' }).nightText, '4시간 30분');
  assert.equal(calc({ start: '05:00', end: '23:00' }).nightText, '2시간'); // 5~6시 + 22~23시
});

test('하루만 8시간을 넘으면 1주 40시간 이하여도 연장', () => {
  const r = calc({ end: '20:00', days: 3 }); // 10시간 × 3일
  assert.equal(r.weekText, '30시간');
  assert.equal(r.overtimeText, '6시간');
});

test('하루 8시간 이하여도 6일이면 1주 40시간 초과분이 연장', () => {
  assert.equal(calc({ days: 6 }).overtimeText, '8시간');
});

test('경계: 휴게 기준은 휴게시간을 뺀 근무시간 4시간·8시간', () => {
  const at = (end, rest) => { const r = calc({ end, rest }); return [r.breakNeed, r.breakCheck]; };
  assert.deepEqual(at('12:59', 0), ['없음 (4시간 미만)', '법으로 정한 휴게시간이 없는 근무']);
  assert.deepEqual(at('13:00', 0), ['30분 이상', '30분 부족 (본인이 쉬지 않겠다고 요청한 경우는 예외)']);
  assert.deepEqual(at('13:01', 0), ['30분 이상', '30분 부족']);
  assert.deepEqual(at('13:30', 30), ['30분 이상', '기준 충족']);
  assert.deepEqual(at('17:29', 30), ['30분 이상', '기준 충족']); // 7시간 59분
  assert.deepEqual(at('17:30', 30), ['1시간 이상', '30분 부족']); // 딱 8시간
  assert.match(at('22:00', 60)[1], /추가 휴게 확인/); // 12시간
});

test('경계: 딱 52시간과 초과', () => {
  assert.equal(calc({ end: '20:00', end2: '11:00', days2: 1 }).limitText, '52시간 이내'); // 10 × 5 + 2
  assert.equal(calc({ end: '20:00', end2: '11:01', days2: 1 }).limitText, '1분 초과');
});

test('다른 날이 0일이면 그 칸은 확인하지 않는다', () => {
  assert.equal(calc({ start2: '', end2: '', rest2: NaN }).weekText, '40시간');
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ start: '' }), /출근 시각/);
  assert.throws(() => calc({ end: '25:00' }), /퇴근 시각/);
  assert.throws(() => calc({ end: '09:00' }), /같습니다/);
  assert.throws(() => calc({ rest: NaN }), /휴게시간/);
  assert.throws(() => calc({ rest: -1 }), /휴게시간/);
  assert.throws(() => calc({ rest: 540 }), /짧아야/);
  assert.throws(() => calc({ days: 0 }), /1일 이상/);
  assert.throws(() => calc({ days: 6, days2: 2 }), /7일/);
  assert.throws(() => calc({ days2: 1, start2: '' }), /다른 날 출근/);
});
