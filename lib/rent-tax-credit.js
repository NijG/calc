import { parseDate, formatDate, addMonths, daysBetween, DAY } from './date.js';

// 월세액 세액공제 (조세특례제한법 제95조의2, 같은 법 시행령 제95조)
// 2026년 귀속 기준, 출처: https://www.law.go.kr/법령/조세특례제한법/제95조의2, 확인: 2026-12-26
// 아래 소득 기준·공제율·한도는 2024년 귀속분부터 같다.
const YEARS = ['2026', '2025', '2024'];
const LIMIT = 10000000; // 연 월세액 한도
const TIERS = [
  { salary: 55000000, income: 45000000, rate: 17 },
  { salary: 80000000, income: 70000000, rate: 15 },
];

const amount = v => Number.isFinite(v) && v >= 0;

export function rentTaxCredit({ year, salary, income, monthlyRent, start, months }) {
  if (!YEARS.includes(year)) throw new Error('귀속연도를 골라 주세요.');
  if (!amount(salary) || salary === 0) throw new Error('총급여를 0보다 큰 금액으로 입력해 주세요.');
  if (!amount(income)) throw new Error('종합소득금액을 0 이상으로 입력해 주세요.');
  if (!amount(monthlyRent) || monthlyRent === 0) throw new Error('월세를 0보다 큰 금액으로 입력해 주세요.');
  if (!(Number.isInteger(months) && months >= 1 && months <= 120)) throw new Error('계약 기간은 1~120개월 사이 정수로 입력해 주세요.');

  const from = parseDate(start);
  const to = addMonths(from, months); // 계약 종료일의 다음 날
  const y = Number(year);
  const contractDays = daysBetween(from, to);
  const days = daysBetween(Math.max(from, Date.UTC(y, 0, 1)), Math.min(to, Date.UTC(y + 1, 0, 1)));
  if (days <= 0) throw new Error(`계약 기간이 ${year}년과 겹치지 않습니다. 계약 시작일과 개월 수를 확인해 주세요.`);

  // 시행령 제95조 제3항: 계약 기간의 월세 합계 ÷ 계약 일수 × 그해 임차 일수
  const rent = Math.floor((monthlyRent * months * days) / contractDays);
  const base = Math.min(rent, LIMIT);
  const tier = TIERS.find(t => salary <= t.salary && income <= t.income);
  const rate = tier ? tier.rate : 0;

  return {
    credit: Math.floor((base * rate) / 100),
    rateText: tier ? `${rate}%` : '대상 아님 (소득 기준 초과)',
    rent,
    base,
    over: rent - base,
    days,
    period: `${formatDate(from)} ~ ${formatDate(to - DAY)} (${contractDays}일)`,
  };
}
