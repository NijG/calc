// 복리 계산: 처음 넣은 돈과 매달 초에 더 넣는 돈이 이자에 이자가 붙으며 불어난 금액 (세전)
// 월복리: 매달 말에 이자(연 이율 ÷ 12)를 원금에 더한다.
// 연복리: 1년마다 이자를 원금에 더한다. 그해에 매달 넣은 돈은 해가 끝날 때까지 남은 개월 수만큼 단리로 계산한다.
// 계산 방법과 예시 출처: https://www.fss.or.kr/edu/fec/contMng/view.do?contentsSlno=618&menuNo=300017 , 확인: 2026-12-31
const PERIODS = { monthly: 12, yearly: 1 };

const floorWon = v => Math.floor(v + 1e-6);
const yearText = v => `약 ${v.toFixed(1)}년`;

export function compoundInterest({ principal, monthly = 0, annualRate, years, cycle = 'monthly' }) {
  if (!(Number.isFinite(principal) && principal >= 0)) throw new Error('처음 넣는 돈을 0원 이상으로 입력해 주세요.');
  if (!(Number.isFinite(monthly) && monthly >= 0)) throw new Error('매달 더 넣는 돈을 0원 이상으로 입력해 주세요.');
  if (principal + monthly === 0) throw new Error('처음 넣는 돈이나 매달 더 넣는 돈을 입력해 주세요.');
  if (!(annualRate >= 0 && annualRate <= 100)) throw new Error('연 이율을 0~100 사이로 입력해 주세요.');
  if (!(Number.isInteger(years) && years >= 1 && years <= 60)) throw new Error('기간은 1~60년으로 입력해 주세요.');
  if (!Object.hasOwn(PERIODS, cycle)) throw new Error('복리 주기를 골라 주세요.');

  // 소수 오차를 줄이려고 이율을 1,000배 한 정수로 바꾼다. 4.5% → 4500
  const milli = Math.round(annualRate * 1000);
  const r = milli / 100000;

  const rows = [];
  let balance = principal;
  for (let y = 1; y <= years; y++) {
    if (cycle === 'monthly') {
      for (let m = 0; m < 12; m++) balance = (balance + monthly) * (1 + r / 12);
    } else {
      // 1월 초에 넣은 돈은 12개월, 12월 초에 넣은 돈은 1개월: 12 + 11 + … + 1 = 78개월치
      balance = balance * (1 + r) + monthly * 12 + (monthly * milli * 78) / 1200000;
    }
    const paid = principal + monthly * 12 * y;
    const total = floorWon(balance);
    if (!Number.isSafeInteger(total)) throw new Error('결과가 너무 큽니다. 금액이나 이율, 기간을 줄여 주세요.');
    rows.push({ n: `${y}년`, paid, interest: total - paid, total });
  }

  const { paid, interest, total } = rows.at(-1);
  const months = years * 12;
  const simpleInterest = floorWon((principal * milli * years) / 100000 + (monthly * milli * months * (months + 1)) / 2400000);
  const k = PERIODS[cycle];
  return {
    total,
    paid,
    interest,
    simpleInterest,
    gain: interest - simpleInterest,
    multiple: `${(total / paid).toFixed(2)}배`,
    doubleText: milli === 0 ? '늘지 않음' : yearText(Math.log(2) / (k * Math.log1p(r / k))),
    rule72: milli === 0 ? '늘지 않음' : yearText(72000 / milli),
    rows,
  };
}
