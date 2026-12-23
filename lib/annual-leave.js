import { parseDate, formatDate } from './date.js';

// 연차 유급휴가 (근로기준법 제60조, 2026-12-23 law.go.kr에서 확인)
// ② 1년 미만: 1개월 개근 시 1일 (최대 11일)
// ① 1년간 80% 이상 출근: 15일
// ④ 3년 이상: 최초 1년을 넘는 근속 매 2년마다 1일 가산, 총 25일 한도
// 연차는 근로 기간을 채운 다음 날 발생한다. 입사일의 n개월 뒤 같은 날이 발생일이고,
// 그 달에 같은 날이 없으면 기간이 말일에 끝나므로(민법 제160조 제3항) 다음 달 1일이 발생일이다.

function arise(start, n) {
  const d = new Date(start);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return day <= last ? Date.UTC(y, m, day) : Date.UTC(y, m + 1, 1);
}

export function annualDays(years) {
  if (years < 1) return 0;
  return Math.min(25, 15 + Math.floor((years - 1) / 2));
}

export function annualLeave({ start, base }) {
  const s = parseDate(start);
  const b = parseDate(base);
  if (b < s) throw new Error('기준일이 입사일보다 빠릅니다.');
  let months = 0;
  while (arise(s, months + 1) <= b) months++;
  const years = Math.floor(months / 12);
  const firstYear = Math.min(months, 11);
  let total = firstYear;
  for (let y = 1; y <= years; y++) total += annualDays(y);
  const leave = years >= 1 ? annualDays(years) : firstYear;
  let next, nextDays;
  if (years >= 1) {
    next = arise(s, 12 * (years + 1));
    nextDays = annualDays(years + 1);
  } else if (months < 11) {
    next = arise(s, months + 1);
    nextDays = 1;
  } else {
    next = arise(s, 12);
    nextDays = 15;
  }
  return {
    leave,
    service: `${years}년 ${months % 12}개월`,
    firstYear,
    total,
    nextDate: formatDate(next),
    nextDays,
  };
}
