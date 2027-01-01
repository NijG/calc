import test from 'node:test';
import assert from 'node:assert/strict';
import { housingScore, homeScore, familyScore, savingScore } from '../lib/housing-score.js';

const base = {
  notice: '2027-01-15', birth: '1988-05-15', home: 'none', soldDate: '2022-06-30',
  married: 'yes', marriedDate: '2016-10-08', family: 2, savingDate: '2012-03-20', spouseSaving: 'over2',
};
const run = o => housingScore({ ...base, ...o });

test('별표 1 점수표: 구간의 경계와 상한', () => {
  assert.deepEqual([0, 11, 12, 95, 96, 168, 179, 180, 400].map(homeScore), [2, 2, 4, 16, 18, 30, 30, 32, 32]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 9].map(familyScore), [5, 10, 15, 20, 25, 30, 35, 35]);
  assert.deepEqual([0, 5, 6, 11, 12, 24, 96, 168, 179, 180, 300].map(savingScore), [1, 1, 2, 2, 3, 4, 10, 16, 16, 17, 17]);
});

test('30세 전에 혼인하면 혼인신고일부터, 배우자 통장을 더해 17점까지', () => {
  const r = run({});
  // 무주택 2016-10-08부터 10년 3개월 = 22점, 부양가족 2명 = 15점, 통장 14년 9개월 = 16점 + 3점 → 17점
  assert.equal(r.total, '54점');
  assert.equal(r.homeText, '22점 (2016-10-08부터 10년 3개월)');
  assert.equal(r.familyText, '15점 (2명)');
  assert.equal(r.savingText, '17점 (본인 16점 + 배우자 3점, 상한 17점)');
  assert.equal(r.savingPeriod, '14년 9개월');
  assert.equal(r.left, '30점');
  assert.equal(r.nextText, '2027-10-08에 +2점 (무주택기간)');
});

test('미혼은 만 30세가 된 날부터, 그 전에는 0점', () => {
  const o = { married: 'no', spouseSaving: 'none', family: 0, savingDate: '2020-01-15' };
  // 1997-01-15생은 공고일에 만 30세가 되어 1년 미만 2점. 통장은 딱 7년이라 9점
  const r = run({ ...o, birth: '1997-01-15' });
  assert.equal(r.homeText, '2점 (2027-01-15부터 0년 0개월)');
  assert.equal(r.total, '16점');
  const young = run({ ...o, birth: '1997-01-16' });
  assert.equal(young.homeText, '0점 (만 30세 미만 미혼)');
  assert.equal(young.total, '14점');
  assert.equal(young.nextText, '2027-01-16에 +2점 (무주택기간)');
});

test('30세가 지나 혼인했으면 30세부터 센다', () => {
  // 2018-05-15에 30세 → 2027-01-15까지 8년 8개월 = 18점
  assert.match(run({ marriedDate: '2020-03-01' }).homeText, /^18점 \(2018-05-15부터 8년 8개월\)$/);
});

test('집을 판 적이 있으면 무주택자가 된 날과 비교해 늦은 날부터', () => {
  assert.equal(run({ home: 'sold' }).homeText, '10점 (2022-06-30부터 4년 6개월)');
  assert.equal(run({ home: 'sold', soldDate: '2010-01-01' }).homeText, '22점 (2016-10-08부터 10년 3개월)');
});

test('지금 집이 있으면 무주택 점수는 0점', () => {
  const r = run({ home: 'own' });
  assert.equal(r.total, '32점');
  assert.match(r.check, /가점제 제외/);
});

test('미성년 가입기간: 2023년까지 2년, 모두 합쳐 5년까지만 인정', () => {
  const o = { married: 'no', spouseSaving: 'none', family: 0 };
  // 2010-03-01생이 2012-03-01에 가입: 19세는 2029-03-01.
  // 2023년까지 2년(2022-01-01부터) + 2024-01-01 ~ 2029-03-01은 5년 2개월 → 5년만(2024-03-01부터)
  const a = run({ ...o, birth: '2010-03-01', savingDate: '2012-03-01', notice: '2030-03-01' });
  assert.equal(a.savingPeriod, '6년 0개월 (미성년 기간 일부 제외)');
  // 1995-06-10생, 2005-06-10 가입: 19세 2014-06-10의 2년 전인 2012-06-10부터 인정 → 14년 7개월 = 16점
  const b = run({ ...o, birth: '1995-06-10', savingDate: '2005-06-10' });
  assert.equal(b.savingPeriod, '14년 7개월 (미성년 기간 일부 제외)');
  assert.match(b.savingText, /^16점/);
  // 2007-01-01생, 2020-01-01 가입: 19세 2026-01-01. 2022-01-01부터 인정하면 미성년 4년이라 5년 한도 안 → 5년 0개월
  const c = run({ ...o, birth: '2007-01-01', savingDate: '2020-01-01' });
  assert.equal(c.savingPeriod, '5년 0개월 (미성년 기간 일부 제외)');
  // 만 19세가 된 날 가입하면 전부 인정
  assert.equal(run({ ...o, birth: '1990-01-15', savingDate: '2009-01-15' }).savingPeriod, '18년 0개월');
});

test('최고점은 84점, 더 오를 점수가 없다', () => {
  const r = run({ birth: '1970-01-01', marriedDate: '2000-01-01', family: 7, savingDate: '2000-04-01' });
  assert.equal(r.total, '84점');
  assert.equal(r.left, '0점');
  assert.equal(r.nextText, '기간으로 더 오를 점수 없음');
});

test('다음에 오르는 날이 같으면 더한다', () => {
  const r = run({ marriedDate: '2016-10-08', savingDate: '2018-10-08', spouseSaving: 'none' });
  assert.equal(r.nextText, '2027-10-08에 +3점 (무주택기간·청약통장)');
});

test('잘못된 입력', () => {
  assert.throws(() => run({ notice: '2024-06-30' }), /2024년 7월 1일/);
  assert.throws(() => run({ savingDate: '2027-01-16' }), /가입일/);
  assert.throws(() => run({ marriedDate: '2027-02-01' }), /혼인신고일/);
  assert.throws(() => run({ home: 'sold', soldDate: '2027-02-01' }), /무주택자가 된 날/);
  assert.throws(() => run({ family: -1 }), /부양가족/);
  assert.throws(() => run({ family: NaN }), /부양가족/);
  assert.throws(() => run({ married: 'no' }), /미혼/);
  assert.throws(() => run({ birth: '' }));
  // 쓰지 않는 날짜 칸은 비어 있어도 된다
  assert.doesNotThrow(() => run({ soldDate: '' }));
});
