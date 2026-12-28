// 정기적금 이자: 매달 같은 날 같은 금액을 넣고, 마지막 납입 한 달 뒤에 만기가 되는 경우
// 일반과세 원천징수 15.4% = 소득세 14%(소득세법 제129조 제1항 제1호 라목) + 지방소득세 1.4%(지방세법 제103조의13, 소득세의 10%)
// 2026년 기준, 출처: https://www.law.go.kr/법령/소득세법/제129조 , https://www.law.go.kr/법령/지방세법/제103조의13 , 확인: 2026-12-28
const TAX_PER_MILLE = { normal: 154, free: 0 };

export function savingsInterest({ monthly, annualRate, months, method = 'simple', tax = 'normal' }) {
  if (!(Number.isFinite(monthly) && monthly > 0)) throw new Error('매달 넣는 금액을 입력해 주세요.');
  if (!(annualRate >= 0 && annualRate <= 100)) throw new Error('연 이율을 0~100 사이로 입력해 주세요.');
  if (!(Number.isInteger(months) && months > 0 && months <= 600)) throw new Error('기간은 1~600개월로 입력해 주세요.');
  if (!['simple', 'compound'].includes(method)) throw new Error('이자 계산 방식을 골라 주세요.');
  if (!Object.hasOwn(TAX_PER_MILLE, tax)) throw new Error('세금 종류를 골라 주세요.');

  // 소수 오차를 피하려고 단리는 이율을 1,000배 한 정수로 계산한다. 3.5% → 3500
  const milli = Math.round(annualRate * 1000);
  const r = milli / 1200000;
  const interestFor = left => (method === 'simple' ? (monthly * milli * left) / 1200000 : monthly * ((1 + r) ** left - 1));

  const rows = [];
  let sum = 0;
  for (let n = 1; n <= months; n++) {
    const left = months - n + 1; // n회차 납입금에 이자가 붙는 개월 수
    const interest = interestFor(left);
    sum += interest;
    rows.push({ n, left: `${left}개월`, interest: Math.round(interest) });
  }
  const principal = monthly * months;
  const raw = method === 'simple' ? (monthly * milli * months * (months + 1)) / 2400000 : sum;
  const interest = Math.floor(raw + 1e-6);
  const taxAmount = Math.floor((interest * TAX_PER_MILLE[tax]) / 1000);
  const afterTax = interest - taxAmount;
  return {
    maturity: principal + afterTax,
    principal,
    interest,
    tax: taxAmount,
    afterTax,
    yieldText: `${Math.round((afterTax / principal) * 10000) / 100}%`,
    rows,
  };
}
