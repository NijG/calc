import { parseDate, formatDate, addMonths, daysBetween, DAY } from './date.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 2026년 기준 복무기간(개월).
// 출처: https://www.mnd.go.kr/mnd/269/subview.do (군별·사회복무요원 단축 후 기간), 확인: 2026-12-30
// 출처: https://www.mma.go.kr/board/boardView.do?gesipan_id=317&gsgeul_no=1501414&mc=mma0002306 (현역병), 확인: 2026-12-30
// from: 이 날짜보다 먼저 입대한 사람은 단축 일수가 달라 계산하지 않는다. 현역은 국방부 조견표의 마지막 구간,
// 사회복무요원은 조견표에 따로 없어서 단축이 모두 끝난 기준일(2020-06-15)을 쓴다.
const BRANCHES = {
  army: { months: 18, from: '2020-06-02' },
  navy: { months: 20, from: '2020-04-15' },
  air: { months: 21, from: '2020-03-15' },
  social: { months: 21, from: '2020-06-15' },
};

function withWeekday(t) {
  return `${formatDate(t)} (${WEEKDAYS[new Date(t).getUTCDay()]})`;
}

// 끝나는 달의 입대일 전날. 그 달에 입대일과 같은 날짜가 없으면 그 달 말일 (민법 제160조, 사회복무요원 복무관리 규정 제6조).
function lastDay(start, months) {
  const same = addMonths(start, months);
  const clamped = new Date(same).getUTCDate() !== new Date(start).getUTCDate();
  return clamped ? same : same - DAY;
}

export function dischargeDate({ branch, start, excluded, base }) {
  if (!Object.hasOwn(BRANCHES, branch)) throw new Error('복무 종류를 골라 주세요.');
  const { months, from } = BRANCHES[branch];
  const s = parseDate(start);
  const b = parseDate(base);
  if (s < parseDate(from)) throw new Error(`${from}보다 먼저 입대했다면 단축 일수가 달라 계산할 수 없습니다.`);
  if (!Number.isInteger(excluded) || excluded < 0 || excluded > 3650) throw new Error('복무기간에서 빠지는 일수는 0 이상의 정수로 넣어 주세요.');
  const end = lastDay(s, months) + excluded * DAY;
  const total = daysBetween(s, end) + 1;
  const served = Math.min(total, Math.max(0, daysBetween(s, b) + 1));
  const left = daysBetween(b, end);
  return {
    date: formatDate(end),
    weekday: `${WEEKDAYS[new Date(end).getUTCDay()]}요일`,
    left: left > 0 ? `${left}일 남음` : left === 0 ? '오늘이 마지막 날' : `${-left}일 지남`,
    progress: `${(Math.floor(served * 1000 / total) / 10).toFixed(1)}%`,
    served,
    total,
    months: `${months}개월`,
    before100: withWeekday(end - 100 * DAY),
  };
}
