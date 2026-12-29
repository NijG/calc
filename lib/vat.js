// 부가가치세: 공급가액 ↔ 합계금액(공급대가)
// 세율 10%(부가가치세법 제30조), 세금 포함 금액의 공급가액 = 금액 × 100 ÷ 110(같은 법 제29조 제7항)
// 2026년 기준(2027-01-01 시행본도 같음), 출처: https://www.law.go.kr/법령/부가가치세법/제30조 , https://www.law.go.kr/법령/부가가치세법/제29조 , 확인: 2026-12-29
// 세액이 공급가액의 1/10이므로 합계금액의 1/11이다. 소수 오차가 없도록 정수 나눗셈으로 계산하고 세액의 1원 미만은 버린다.
const MAX = 1e14;

export function vat({ mode, amount }) {
  if (!['supply', 'total', 'tax'].includes(mode)) throw new Error('알고 있는 금액의 종류를 골라 주세요.');
  if (!(Number.isFinite(amount) && amount > 0)) throw new Error('금액을 0보다 큰 숫자로 입력해 주세요.');
  if (!Number.isInteger(amount)) throw new Error('금액을 원 단위 정수로 입력해 주세요.');
  if (amount > MAX) throw new Error('금액은 100조 원까지 계산할 수 있습니다.');

  if (mode === 'supply') {
    const tax = Math.floor(amount / 10);
    return { tax, supply: amount, total: amount + tax };
  }
  if (mode === 'total') {
    const tax = Math.floor(amount / 11);
    return { tax, supply: amount - tax, total: amount };
  }
  return { tax: amount, supply: amount * 10, total: amount * 11 };
}
