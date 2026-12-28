// 전월세 전환 (주택임대차보호법 제7조의2, 같은 법 시행령 제9조)
// 보증금을 월세로 바꿀 때 상한: 연 10%와 한국은행 기준금리 + 연 2% 중 낮은 비율. 기준금리는 사용자가 입력한다.
// 2026년 기준, 출처: https://www.law.go.kr/법령/주택임대차보호법시행령/제9조 , 확인: 2026-12-28
const MAX_RATE = 10;
const ADD_RATE = 2;

// 소수 오차를 피하려고 비율을 1,000배 한 정수로 계산한다. 5.25% → 5250
const milli = rate => Math.round(rate * 1000);
const YEAR = 100 * 1000 * 12; // 보증금 × milli ÷ YEAR = 한 달 월세

const amount = v => Number.isFinite(v) && v >= 0;
const won = v => `${v.toLocaleString('ko-KR')}원`;

export function jeonseConversion({ mode, deposit, rent, newDeposit, newRent, rate, baseRate }) {
  if (!['rent', 'deposit'].includes(mode)) throw new Error('구할 금액을 골라 주세요.');
  if (!amount(deposit)) throw new Error('지금 보증금을 0 이상으로 입력해 주세요.');
  if (!amount(rent)) throw new Error('지금 월세를 0 이상으로 입력해 주세요.');
  if (!(rate > 0 && rate <= 100) || milli(rate) === 0) throw new Error('전환율을 0보다 크고 100 이하인 숫자로 입력해 주세요.');
  if (!(baseRate >= 0 && baseRate <= 100)) throw new Error('기준금리를 0~100 사이로 입력해 주세요.');

  const m = milli(rate);
  const rentFor = (converted, r) => Math.floor((rent * YEAR + converted * r) / YEAR);
  let toDeposit = newDeposit;
  let toRent = newRent;
  if (mode === 'rent') {
    if (!amount(newDeposit)) throw new Error('바꾼 뒤 보증금을 0 이상으로 입력해 주세요.');
    toRent = rentFor(deposit - newDeposit, m);
    if (toRent < 0) throw new Error('보증금을 그만큼 올리면 월세가 0원보다 적어집니다. 바꾼 뒤 보증금을 줄여 주세요.');
  } else {
    if (!amount(newRent)) throw new Error('바꾼 뒤 월세를 0 이상으로 입력해 주세요.');
    toDeposit = Math.floor(deposit - ((newRent - rent) * YEAR) / m);
    if (toDeposit < 0) throw new Error('월세를 그만큼 올리면 보증금이 0원보다 적어집니다. 바꾼 뒤 월세를 줄여 주세요.');
  }

  const converted = deposit - toDeposit;
  const limit = Math.min(milli(MAX_RATE), milli(baseRate + ADD_RATE));
  let limitRentText = '해당 없음';
  let check = '해당 없음 (보증금을 월세로 바꿀 때만 적용)';
  if (converted > 0) {
    limitRentText = won(rentFor(converted, limit));
    check = m > limit ? '상한을 넘음' : '상한 이내';
  }
  return {
    result: mode === 'rent' ? toRent : toDeposit,
    newDeposit: toDeposit,
    newRent: toRent,
    converted: Math.abs(converted),
    limitRateText: `연 ${limit / 1000}%`,
    limitRentText,
    check,
  };
}
