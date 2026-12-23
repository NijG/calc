import { parseDate, daysBetween } from './date.js';

// 만 나이: 생일이 지났으면 (기준 연도 - 출생 연도), 아니면 1을 뺀다 (민법 제158조).
// 2월 29일생은 평년에는 3월 1일에 나이가 오른다 (민법 제160조 제3항).
export function age({ birth, base }) {
  const b = new Date(parseDate(birth));
  const t = new Date(parseDate(base));
  if (t < b) throw new Error('기준일이 생일보다 빠릅니다.');
  const by = b.getUTCFullYear(), bm = b.getUTCMonth(), bd = b.getUTCDate();
  const ty = t.getUTCFullYear(), tm = t.getUTCMonth(), td = t.getUTCDate();
  const passed = tm > bm || (tm === bm && td >= bd);
  const international = ty - by - (passed ? 0 : 1);
  const yearAge = ty - by; // 연 나이 (병역법·청소년보호법 등에서 사용)
  const daysLived = daysBetween(b.getTime(), t.getTime());
  // 다음 생일까지 남은 날 (2/29생은 평년에 3/1)
  let next = Date.UTC(passed ? ty + 1 : ty, bm, bd);
  if (new Date(next).getUTCMonth() !== bm) next = Date.UTC(new Date(next).getUTCFullYear(), 2, 1);
  return { international, yearAge, daysLived, daysToBirthday: daysBetween(t.getTime(), next) };
}
