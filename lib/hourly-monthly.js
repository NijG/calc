// 시급 ↔ 월급 변환 (근로기준법 시행령 제6조 제2항 제4호)
// 월 통상임금 산정 기준시간 = (1주 소정근로시간 + 유급 주휴시간) × (365 ÷ 7) ÷ 12
// 주휴시간 = 주 15시간 이상일 때 min(주 소정근로시간, 40) ÷ 40 × 8 (근로기준법 제55조, 시행령 제30조)
// 기준시간은 고용노동부 최저임금 월 환산액(주 40시간 → 209시간)과 같이 1시간 단위로 반올림한다.
const MODES = ['toMonthly', 'toHourly'];

export function hourlyMonthly({ mode, amount, weeklyHours }) {
  if (!MODES.includes(mode)) throw new Error('변환 방향을 골라 주세요.');
  if (!(amount > 0)) throw new Error('금액을 입력해 주세요.');
  if (!(weeklyHours > 0)) throw new Error('1주 소정근로시간을 입력해 주세요.');
  if (weeklyHours > 40) throw new Error('1주 소정근로시간은 40시간을 넘을 수 없습니다. 연장근로는 따로 계산합니다.');

  const holidayHours = weeklyHours >= 15 ? (weeklyHours / 40) * 8 : 0;
  const weekPaidHours = weeklyHours + holidayHours;
  const monthHoursExact = (weekPaidHours * 365) / 7 / 12;
  const monthHours = Math.round(monthHoursExact);

  const hourly = mode === 'toMonthly' ? amount : Math.round(amount / monthHours);
  const monthly = mode === 'toMonthly' ? Math.round(amount * monthHours) : amount;
  const won = v => `${new Intl.NumberFormat('ko-KR').format(v)}원`;

  return {
    result: mode === 'toMonthly' ? `월급 ${won(monthly)}` : `시급 ${won(hourly)}`,
    hourly,
    monthly,
    yearly: monthly * 12,
    monthHours,
    monthHoursExact: Math.round(monthHoursExact * 100) / 100,
    holidayHours,
    eligible: weeklyHours >= 15,
  };
}
