import { parseDate, formatDate, addMonths } from './date.js';

// 민영주택 청약 가점 (주택공급에 관한 규칙 별표 1, 제10조제6항, 제28조제6항)
// 2026-11-24 개정 기준, 출처: https://www.law.go.kr/법령/주택공급에관한규칙, 확인: 2027-01-01
// 점수표는 2027-11-25 시행분에서도 같다. 바뀌는 것은 30세 이상 자녀의 등재 기간(1년 → 3년)과 해외 체류 기준이다.
const HOME_MAX = 32, FAMILY_MAX = 35, SAVING_MAX = 17;
const FIRST_NOTICE = Date.UTC(2024, 6, 1); // 미성년 가입기간 5년 인정이 시행된 날
const MINOR_SPLIT = Date.UTC(2024, 0, 1);
const SPOUSE = { none: 0, under1: 1, under2: 2, over2: 3 }; // 가입기간의 50%로 구한 점수, 최대 3점

// n개월 뒤 같은 날. 그 달에 같은 날이 없으면 다음 달 1일에 n개월이 찬다.
function reach(t, n) {
  const d = new Date(t);
  const last = addMonths(t, n);
  return new Date(last).getUTCDate() === d.getUTCDate() ? last : last + 86400000;
}

function fullMonths(from, to) {
  let n = 0;
  while (reach(from, n + 1) <= to) n++;
  return n;
}

const span = n => `${Math.floor(n / 12)}년 ${n % 12}개월`;

export const homeScore = months => Math.min(HOME_MAX, 2 + 2 * Math.floor(months / 12));
export const familyScore = n => Math.min(FAMILY_MAX, 5 + 5 * n);
export const savingScore = months => (months < 6 ? 1 : Math.min(SAVING_MAX, 2 + Math.floor(months / 12)));

// 미성년자(만 19세 전) 가입기간: 2023년까지는 최대 2년, 2024년 이후와 합쳐 최대 5년만 인정한다.
// 인정하지 않는 앞부분을 잘라 낸 시작일을 돌려준다.
function recognizedStart(open, adult, notice) {
  const minorEnd = Math.min(adult, notice);
  if (open >= minorEnd) return open;
  let start = open;
  if (open < MINOR_SPLIT) start = Math.max(start, addMonths(Math.min(minorEnd, MINOR_SPLIT), -24));
  return Math.max(start, addMonths(minorEnd, -60));
}

export function housingScore({ notice, birth, home, soldDate, married, marriedDate, family, savingDate, spouseSaving }) {
  const at = parseDate(notice);
  const born = parseDate(birth);
  if (at < FIRST_NOTICE) throw new Error('입주자모집공고일은 2024년 7월 1일 이후로 넣어 주세요.');
  if (born >= at) throw new Error('생년월일이 공고일보다 늦습니다.');
  if (!['none', 'sold', 'own'].includes(home)) throw new Error('주택 소유 상태를 골라 주세요.');
  if (!['no', 'yes'].includes(married)) throw new Error('혼인 여부를 골라 주세요.');
  if (!(Number.isInteger(family) && family >= 0 && family <= 20)) throw new Error('부양가족 수는 0~20명 사이 정수로 입력해 주세요.');
  if (!(spouseSaving in SPOUSE)) throw new Error('배우자 청약통장 가입기간을 골라 주세요.');
  if (married === 'no' && spouseSaving !== 'none') throw new Error('미혼이면 배우자 청약통장은 "없음"을 골라 주세요.');
  const open = parseDate(savingDate);
  if (open > at) throw new Error('청약통장 가입일이 공고일보다 늦습니다.');
  if (open < born) throw new Error('청약통장 가입일이 생년월일보다 빠릅니다.');

  // 무주택기간: 만 30세가 된 날과 혼인신고일 중 빠른 날부터. 집을 가진 적이 있으면 무주택자가 된 날과 비교해 늦은 날부터.
  let from = reach(born, 360);
  if (married === 'yes') {
    const wed = parseDate(marriedDate);
    if (wed > at) throw new Error('혼인신고일이 공고일보다 늦습니다.');
    if (wed < born) throw new Error('혼인신고일이 생년월일보다 빠릅니다.');
    from = Math.min(from, wed);
  }
  if (home === 'sold') {
    const sold = parseDate(soldDate);
    if (sold > at) throw new Error('무주택자가 된 날이 공고일보다 늦습니다. 공고일에 집이 있다면 "지금 집이 있음"을 골라 주세요.');
    from = Math.max(from, sold);
  }

  const next = [];
  let homePoint = 0;
  let homeText;
  if (home === 'own') homeText = '0점 (집이 있는 세대)';
  else if (from > at) {
    homeText = '0점 (만 30세 미만 미혼)';
    next.push([from, 2, '무주택기간']);
  } else {
    const m = fullMonths(from, at);
    homePoint = homeScore(m);
    homeText = `${homePoint}점 (${formatDate(from)}부터 ${span(m)})`;
    if (homePoint < HOME_MAX) next.push([reach(from, 12 * (Math.floor(m / 12) + 1)), 2, '무주택기간']);
  }

  const familyPoint = familyScore(family);

  const start = recognizedStart(open, reach(born, 228), at);
  const sm = fullMonths(start, at);
  const own = savingScore(sm);
  const spouse = SPOUSE[spouseSaving];
  const savingPoint = Math.min(SAVING_MAX, own + spouse);
  if (savingPoint < SAVING_MAX) next.push([reach(start, sm < 6 ? 6 : 12 * (Math.floor(sm / 12) + 1)), 1, '청약통장']);

  next.sort((a, b) => a[0] - b[0]);
  const first = next.filter(n => n[0] === next[0][0]);
  const total = homePoint + familyPoint + savingPoint;
  return {
    total: `${total}점`,
    homeText,
    familyText: `${familyPoint}점 (${family >= 6 ? '6명 이상' : `${family}명`})`,
    savingText: `${savingPoint}점 (본인 ${own}점${spouse ? ` + 배우자 ${spouse}점${own + spouse > SAVING_MAX ? ', 상한 17점' : ''}` : ''})`,
    savingPeriod: `${span(sm)}${start > open ? ' (미성년 기간 일부 제외)' : ''}`,
    left: `${84 - total}점`,
    nextText: first.length
      ? `${formatDate(first[0][0])}에 +${first.reduce((s, n) => s + n[1], 0)}점 (${first.map(n => n[2]).join('·')})`
      : '기간으로 더 오를 점수 없음',
    check: home === 'own' ? '규제지역 등에서는 가점제 제외, 추첨제만 가능' : '2년 안에 가점제로 당첨된 세대원이 없으면 가능',
  };
}
