import { parseDate, formatDate, daysBetween, DAY } from './date.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const ORDINAL = ['', '첫', '둘', '셋', '넷', '다섯', '여섯'];
const SYSTEMS = ['iso', 'sun', 'mon'];

const dow = t => new Date(t).getUTCDay(); // 0 = 일요일
const yearOf = t => new Date(t).getUTCFullYear();
const jan1 = y => Date.UTC(y, 0, 1);
const dec31 = y => Date.UTC(y, 11, 31);
const dayOfYear = t => daysBetween(jan1(yearOf(t)), t) + 1;
const withWeekday = t => `${formatDate(t)} (${WEEKDAYS[dow(t)]})`;

// ISO 8601 (KS X ISO 8601-1): 주는 월요일에 시작하고, 그 해 첫 목요일(= 1월 4일)이 든 주가 1주차.
// 한 주는 그 주의 목요일이 속한 해에 속한다.
function isoWeek(t) {
  const thu = t + (3 - ((dow(t) + 6) % 7)) * DAY;
  return { year: yearOf(thu), week: Math.floor((dayOfYear(thu) - 1) / 7) + 1, thu };
}
const isoWeek1Monday = y => { const j4 = Date.UTC(y, 0, 4); return j4 - ((dow(j4) + 6) % 7) * DAY; };

// 1월 1일이 든 주가 1주차 (엑셀 WEEKNUM 시스템 1). start: 0 = 일요일 시작, 1 = 월요일 시작.
// 주는 그 해 안에서만 센다. 연초·연말 주는 7일보다 짧을 수 있다.
function jan1Week(t, start) {
  const y = yearOf(t);
  const offset = (dow(jan1(y)) - start + 7) % 7;
  return { year: y, week: Math.floor((dayOfYear(t) - 1 + offset) / 7) + 1, offset };
}

function jan1Rows(y, start, current) {
  const offset = (dow(jan1(y)) - start + 7) % 7;
  const total = jan1Week(dec31(y), start).week;
  const rows = [];
  for (let n = 1; n <= total; n++) {
    const s = jan1(y) + ((n - 1) * 7 - offset) * DAY;
    rows.push({ n, start: withWeekday(Math.max(s, jan1(y))), end: withWeekday(Math.min(s + 6 * DAY, dec31(y))), current: n === current });
  }
  return rows;
}

export function weekNumber({ date, system }) {
  const t = parseDate(date);
  if (!SYSTEMS.includes(system)) throw new Error('주차를 세는 방식을 골라 주세요.');
  const y = yearOf(t);
  const doy = dayOfYear(t);
  const daysInYear = dayOfYear(dec31(y));
  let label, range, monthWeek, totalWeeks, rows;

  if (system === 'iso') {
    const w = isoWeek(t);
    const mon = t - ((dow(t) + 6) % 7) * DAY;
    totalWeeks = isoWeek(Date.UTC(w.year, 11, 28)).week; // 12월 28일은 항상 그 해 마지막 주에 든다
    label = `${w.year}년 ${w.week}주차`;
    range = `${withWeekday(mon)} ~ ${withWeekday(mon + 6 * DAY)}`;
    const thu = new Date(w.thu);
    monthWeek = `${thu.getUTCFullYear()}년 ${thu.getUTCMonth() + 1}월 ${ORDINAL[Math.ceil(thu.getUTCDate() / 7)]}째 주`;
    const first = isoWeek1Monday(w.year);
    rows = [];
    for (let n = 1; n <= totalWeeks; n++) {
      const s = first + (n - 1) * 7 * DAY;
      rows.push({ n, start: withWeekday(s), end: withWeekday(s + 6 * DAY), current: n === w.week });
    }
  } else {
    const start = system === 'sun' ? 0 : 1;
    const w = jan1Week(t, start);
    const s = t - ((dow(t) - start + 7) % 7) * DAY;
    totalWeeks = jan1Week(dec31(y), start).week;
    label = `${y}년 ${w.week}주차`;
    range = `${withWeekday(Math.max(s, jan1(y)))} ~ ${withWeekday(Math.min(s + 6 * DAY, dec31(y)))}`;
    const d = new Date(t);
    const firstOfMonth = Date.UTC(y, d.getUTCMonth(), 1);
    const off = (dow(firstOfMonth) - start + 7) % 7;
    monthWeek = `${y}년 ${d.getUTCMonth() + 1}월 ${ORDINAL[Math.floor((d.getUTCDate() - 1 + off) / 7) + 1]}째 주`;
    rows = jan1Rows(y, start, w.week);
  }

  return {
    label,
    range,
    monthWeek,
    totalWeeks: `${totalWeeks}주`,
    weekday: `${WEEKDAYS[dow(t)]}요일`,
    dayOfYear: doy,
    daysLeft: daysInYear - doy,
    rows,
  };
}
