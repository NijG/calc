// 연장·야간·휴일근로 수당 (근로기준법 제56조, 상시 근로자 5명 이상 사업장)
// 연장 50%, 휴일 8시간 이내 50%, 휴일 8시간 초과 100%, 야간(22시~06시) 50% 가산
// 야간 가산은 연장·휴일 가산과 겹쳐서 더한다. 휴일 8시간 초과분의 100%에는 연장 가산이 이미 들어 있다.
// 5명 미만 사업장은 제56조가 적용되지 않아(시행령 별표 1) 일한 시간의 시급만 계산한다.
const SIZES = ['five', 'under5'];

export function overtimePay({ size, hourly, overtimeHours, nightHours, holidayHours, holidayOverHours }) {
  if (!SIZES.includes(size)) throw new Error('사업장 규모를 골라 주세요.');
  if (!(hourly > 0)) throw new Error('통상시급을 입력해 주세요.');
  const hours = [overtimeHours, nightHours, holidayHours, holidayOverHours];
  if (!hours.every(h => Number.isFinite(h) && h >= 0)) throw new Error('근로시간은 0 이상의 숫자로 입력해 주세요.');
  if (hours.every(h => h === 0)) throw new Error('연장·야간·휴일 근로시간 가운데 하나 이상을 입력해 주세요.');
  if (holidayOverHours > 0 && holidayHours < 8) {
    throw new Error('휴일 8시간 초과 시간이 있으면 8시간 이내 칸에 8시간 이상을 함께 입력해 주세요.');
  }

  const applies = size === 'five';
  const pay = (h, base, extra) => Math.round((hourly * h * (base + (applies ? extra : 0))) / 100);
  const overtime = pay(overtimeHours, 100, 50);
  const holiday = pay(holidayHours, 100, 50);
  const holidayOver = pay(holidayOverHours, 100, 100);
  const night = pay(nightHours, 0, 50); // 야간 시간의 기본 시급은 연장·휴일 수당이나 원래 임금에 들어 있다
  const total = overtime + holiday + holidayOver + night;
  const basePay = Math.round(hourly * (overtimeHours + holidayHours + holidayOverHours));

  return { total, overtime, night, holiday, holidayOver, basePay, premium: total - basePay, applies };
}
