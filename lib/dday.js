import { parseDate, formatDate, daysBetween, DAY } from './date.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function withWeekday(t) {
  return `${formatDate(t)} (${WEEKDAYS[new Date(t).getUTCDay()]})`;
}

function weeksText(days) {
  const w = Math.floor(days / 7), r = days % 7;
  if (w === 0) return `${r}일`;
  return r === 0 ? `${w}주` : `${w}주 ${r}일`;
}

// 디데이: 목표일 − 기준일의 날짜 수. 민법 제157조처럼 첫날을 빼고 센 값이 D-n이고,
// 기준일을 1일째로 세는 기념일 방식(당일 포함)은 그 값에 1을 더한다.
export function dday({ base, target, nth }) {
  const b = parseDate(base);
  const t = parseDate(target);
  const n = Number(nth);
  if (!Number.isInteger(n) || n < 1) throw new Error('몇 일째인지는 1 이상의 정수로 넣어 주세요.');
  const diff = daysBetween(b, t);
  const abs = Math.abs(diff);
  const label = diff === 0 ? 'D-Day' : diff > 0 ? `D-${diff}` : `D+${abs}`;
  return {
    label,
    days: abs,
    inclusive: abs + 1,
    weeks: weeksText(abs),
    targetDay: withWeekday(t),
    nthDate: withWeekday(b + (n - 1) * DAY),
  };
}
