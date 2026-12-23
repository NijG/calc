// 주휴수당: 1주 소정근로시간이 15시간 이상이고 그 주를 개근하면 유급휴일 1일 (근로기준법 제55조, 시행령 제30조)
// 주휴시간 = min(주 소정근로시간, 40) / 40 × 8
export function weeklyHolidayPay({ hourly, weeklyHours }) {
  if (!(hourly > 0)) throw new Error('시급을 입력해 주세요.');
  if (!(weeklyHours > 0)) throw new Error('주 근무시간을 입력해 주세요.');
  if (weeklyHours < 15) return { eligible: false, holidayHours: 0, amount: 0, monthly: 0 };
  const holidayHours = (Math.min(weeklyHours, 40) / 40) * 8;
  const amount = Math.round(holidayHours * hourly);
  // 월 환산: 1년 52.14주 / 12개월 ≈ 4.345주
  const monthly = Math.round(amount * (365 / 7 / 12));
  return { eligible: true, holidayHours, amount, monthly };
}
