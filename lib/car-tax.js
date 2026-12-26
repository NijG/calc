import { parseDate } from './date.js';

// 비영업용 승용차 자동차세 (2026-12-26 law.go.kr에서 확인)
// 세액: 지방세법 제127조 제1항 제1호(배기량), 제2호(차령 경감), 제3호(전기차 등 그 밖의 승용차)
// 차령: 지방세법 시행령 제122조 제2항 / 연납 공제: 지방세법 제128조 제3항 / 지방교육세 30%: 제151조 제1항 제7호
// 연납 이자율은 시행령으로 바뀔 수 있어 사용자가 입력한다 (2026-12-26 현행 제125조 제6항: 100분의 5).
const TYPES = ['engine', 'other'];
const OTHER_YEARLY = 100000; // 비영업용 "그 밖의 승용자동차" 연세액
const PAY_MONTHS = ['none', '1', '3', '6', '9'];

const cut10 = v => Math.floor(v / 10) * 10; // 10원 미만 버림

function ratePerCc(cc) {
  if (cc <= 1000) return 80;
  if (cc <= 1600) return 140;
  return 200;
}

// 공제 = 기준 세액 × 일수 비율 × 이자율. 일수는 납부기한 다음 날부터 12월 31일까지다.
function prepayDiscount(payMonth, yearly, second, year, rate) {
  const leap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
  const of = (tax, days, total) => cut10((tax * days * rate) / (total * 100));
  if (payMonth === '1') return of(yearly, leap ? 335 : 334, leap ? 366 : 365);
  if (payMonth === '3') return of(yearly, 275, leap ? 366 : 365);
  if (payMonth === '6') return of(second, 1, 1);
  if (payMonth === '9') return of(second, 92, 184);
  return 0;
}

export function carTax({ type, cc, registered, year, payMonth, rate }) {
  if (!TYPES.includes(type)) throw new Error('차 종류를 골라 주세요.');
  if (!PAY_MONTHS.includes(payMonth)) throw new Error('납부 방법을 골라 주세요.');
  if (type === 'engine' && !(Number.isInteger(cc) && cc > 0 && cc <= 20000)) {
    throw new Error('배기량을 cc 단위 정수로 입력해 주세요.');
  }
  if (!(Number.isInteger(year) && year >= 2000 && year <= 2100)) throw new Error('과세연도를 2000~2100 사이로 입력해 주세요.');
  if (!(rate >= 0 && rate <= 10)) throw new Error('연납 이자율은 0~10% 사이로 입력해 주세요.');
  const reg = new Date(parseDate(registered));
  const regYear = reg.getUTCFullYear();
  if (regYear > year) throw new Error('최초 등록일이 과세연도보다 늦습니다.');
  if (regYear === year) throw new Error('등록한 해의 자동차세는 등록일부터 날짜 수로 나눠 계산하므로 이 계산기로 구할 수 없습니다. 다음 해를 입력해 주세요.');

  const base = type === 'engine' ? cc * ratePerCc(cc) : OTHER_YEARLY;
  const age2 = year - regYear + 1;
  const age1 = reg.getUTCMonth() < 6 ? age2 : age2 - 1;
  // 차령 3년부터 1년에 5%씩, 12년 이상은 50%. 배기량 기준 세액에만 적용한다.
  const cutPercent = n => (type === 'engine' ? Math.max(0, Math.min(n, 12) - 2) * 5 : 0);
  const halfTax = n => cut10((base * (100 - cutPercent(n))) / 200);
  const edu = tax => cut10((tax * 30) / 100);

  const first = halfTax(age1);
  const second = halfTax(age2);
  const firstTotal = first + edu(first);
  const secondTotal = second + edu(second);
  const yearly = first + second;
  const yearlyTotal = firstTotal + secondTotal;

  const discount = prepayDiscount(payMonth, yearly, second, year, rate);
  const payTotal = discount > 0 ? yearly - discount + edu(yearly - discount) : yearlyTotal;

  const c1 = cutPercent(age1), c2 = cutPercent(age2);
  return {
    payTotal,
    saving: yearlyTotal - payTotal,
    yearlyTotal,
    firstTotal,
    secondTotal,
    yearly,
    eduTax: yearlyTotal - yearly,
    discount,
    ageText: type === 'other' ? '차령 경감 없음 (정액)'
      : age1 === age2 ? `${age2}년차, ${c2}% 경감`
        : `1기분 ${age1}년차 ${c1}%, 2기분 ${age2}년차 ${c2}% 경감`,
  };
}
