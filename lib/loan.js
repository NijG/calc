// 대출 상환 방식 세 가지: 원리금균등(equal-payment), 원금균등(equal-principal), 만기일시(bullet)
export function loan({ principal, annualRate, months, method = 'equal-payment' }) {
  if (!(principal > 0)) throw new Error('대출 금액을 입력해 주세요.');
  if (!(annualRate >= 0)) throw new Error('금리를 입력해 주세요.');
  if (!(Number.isInteger(months) && months > 0 && months <= 600)) throw new Error('기간은 1~600개월로 입력해 주세요.');
  const r = annualRate / 100 / 12;
  const rows = [];
  let bal = principal;
  const fixed = r ? (principal * r) / (1 - Math.pow(1 + r, -months)) : principal / months;
  for (let i = 1; i <= months; i++) {
    const interest = bal * r;
    let princ;
    if (method === 'equal-payment') princ = fixed - interest;
    else if (method === 'equal-principal') princ = principal / months;
    else if (method === 'bullet') princ = i === months ? bal : 0;
    else throw new Error(`모르는 상환 방식: ${method}`);
    if (i === months) princ = bal; // 반올림 오차를 마지막 회차에서 정리
    bal -= princ;
    rows.push({ n: i, payment: Math.round(princ + interest), principal: Math.round(princ), interest: Math.round(interest), balance: Math.max(0, Math.round(bal)) });
  }
  const totalInterest = rows.reduce((a, x) => a + x.interest, 0);
  return { firstPayment: rows[0].payment, lastPayment: rows.at(-1).payment, totalInterest, totalPayment: principal + totalInterest, rows };
}
