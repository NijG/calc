// 정기예금 이자: 목돈을 한 번에 맡기고 만기에 원금과 이자를 함께 받는 경우
// 일반과세 원천징수 15.4% = 소득세 14%(소득세법 제129조 제1항 제1호 라목) + 지방소득세 1.4%(지방세법 제103조의13, 소득세의 10%)
// 2026년 기준(소득세 14%는 2027-01-01 시행본도 같음), 출처: https://www.law.go.kr/법령/소득세법/제129조 , https://www.law.go.kr/법령/지방세법/제103조의13 , 확인: 2026-12-29
const TAX_PER_MILLE = { normal: 154, free: 0 };

export function depositInterest({ principal, annualRate, months, method = 'simple', tax = 'normal' }) {
  if (!(Number.isFinite(principal) && principal > 0)) throw new Error('맡기는 금액을 입력해 주세요.');
  if (!(annualRate >= 0 && annualRate <= 100)) throw new Error('연 이율을 0~100 사이로 입력해 주세요.');
  if (!(Number.isInteger(months) && months > 0 && months <= 600)) throw new Error('기간은 1~600개월로 입력해 주세요.');
  if (!['simple', 'compound'].includes(method)) throw new Error('이자 계산 방식을 골라 주세요.');
  if (!Object.hasOwn(TAX_PER_MILLE, tax)) throw new Error('세금 종류를 골라 주세요.');

  // 소수 오차를 피하려고 이율을 1,000배 한 정수로 계산한다. 3.5% → 3500
  const milli = Math.round(annualRate * 1000);
  const settle = m => {
    const raw = m === 'simple' ? (principal * milli * months) / 1200000 : principal * ((1 + milli / 1200000) ** months - 1);
    const interest = Math.floor(raw + 1e-6);
    const taxAmount = Math.floor((interest * TAX_PER_MILLE[tax]) / 1000);
    return { interest, tax: taxAmount, afterTax: interest - taxAmount };
  };
  const r = settle(method);
  return {
    maturity: principal + r.afterTax,
    interest: r.interest,
    tax: r.tax,
    afterTax: r.afterTax,
    yieldText: `${Math.round((r.afterTax / principal) * 10000) / 100}%`,
    compoundGain: settle('compound').afterTax - settle('simple').afterTax,
  };
}
