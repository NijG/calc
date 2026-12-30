import { parseDate, formatDate, daysBetween, DAY } from './date.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
// 임신 기간은 마지막 월경 첫날부터 약 280일(40주), 삼분기는 42주를 14주씩 나눈다.
// 출처: https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=7019, 확인: 2026-12-30
const TERM = 280;

function withWeekday(t) {
  return `${formatDate(t)} (${WEEKDAYS[new Date(t).getUTCDay()]})`;
}

function stageText(days) {
  if (days < 14 * 7) return '초기 (14주 전)';
  if (days < 28 * 7) return '중기 (14주~28주 전)';
  if (days <= 42 * 7) return '후기 (28주부터)';
  return '42주가 넘었습니다. 넣은 날짜를 확인해 주세요.';
}

// mode 'lmp': date는 마지막 생리 시작일. mode 'due': date는 병원에서 알려 준 예정일이고 거꾸로 280일을 뺀다.
export function dueDate({ mode, date, base }) {
  if (mode !== 'lmp' && mode !== 'due') throw new Error('알고 있는 날짜의 종류를 골라 주세요.');
  const d = parseDate(date);
  const b = parseDate(base);
  const lmp = mode === 'lmp' ? d : d - TERM * DAY;
  const due = lmp + TERM * DAY;
  const passed = daysBetween(lmp, b);
  if (passed < 0) {
    throw new Error(mode === 'lmp' ? '기준일이 마지막 생리 시작일보다 빠릅니다.' : '기준일이 예정일보다 280일 넘게 빠릅니다.');
  }
  const left = TERM - passed;
  return {
    due: formatDate(due),
    weekday: `${WEEKDAYS[new Date(due).getUTCDay()]}요일`,
    weeks: `${Math.floor(passed / 7)}주 ${passed % 7}일`,
    left: left > 0 ? `${left}일 남음` : left === 0 ? '오늘이 예정일' : `${-left}일 지남`,
    stage: stageText(passed),
    lmp: withWeekday(lmp),
    week14: withWeekday(lmp + 14 * 7 * DAY),
    week28: withWeekday(lmp + 28 * 7 * DAY),
    week37: withWeekday(lmp + 37 * 7 * DAY),
  };
}
