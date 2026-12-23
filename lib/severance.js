import { DAY, parseDate, formatDate, daysBetween, addMonths } from './date.js';

// 퇴직금 = 1일 평균임금 × 30 × (재직일수 / 365)  (근로자퇴직급여 보장법 제8조)
// 평균임금 = 산정 사유 발생일 이전 3개월 임금 총액 / 그 기간의 총일수  (근로기준법 제2조)
// 연간 상여금과 연차수당은 3/12만 3개월 임금에 더한다 (고용노동부 평균임금 산정 지침).
export function severance({ start, lastDay, wage3m, bonusYear = 0, leavePay = 0 }) {
  const s = parseDate(start);
  const last = parseDate(lastDay);
  if (last < s) throw new Error('마지막 근무일이 입사일보다 빠릅니다.');
  if (!(wage3m >= 0)) throw new Error('3개월 급여를 입력해 주세요.');
  const retire = last + DAY; // 퇴직일 = 마지막 근무일 다음 날
  const serviceDays = daysBetween(s, retire);
  const from = addMonths(retire, -3);
  const periodDays = daysBetween(from, retire);
  const total = wage3m + (bonusYear * 3) / 12 + (leavePay * 3) / 12;
  const avgDaily = total / periodDays;
  const eligible = serviceDays >= 365;
  const amount = eligible ? Math.floor((avgDaily * 30 * serviceDays) / 365) : 0;
  return {
    eligible,
    retireDate: formatDate(retire),
    periodFrom: formatDate(from),
    serviceDays,
    periodDays,
    avgDaily: Math.round(avgDaily),
    amount,
  };
}
