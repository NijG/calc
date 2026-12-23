// 날짜는 모두 'YYYY-MM-DD' 문자열로 받고, 시간대 영향을 없애려고 UTC 자정 기준 밀리초로 계산한다.
export const DAY = 86400000;

export function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) throw new Error(`날짜 형식이 아닙니다: ${s}`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) throw new Error(`없는 날짜입니다: ${s}`);
  return t;
}

export function formatDate(t) {
  return new Date(t).toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((b - a) / DAY);
}

// n개월 전 같은 날. 해당 월에 그 날이 없으면 그 달 말일로 맞춘다 (예: 5/31의 3개월 전 → 2/28).
export function addMonths(t, n) {
  const d = new Date(t);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(day, last));
}
