// 4대보험 근로자 부담분. 산재보험은 사업주가 모두 부담한다.
// 2027년 기준, 확인: 2027-01-02
// 국민연금 5%: 국민연금법 제88조제3항, 2025-04-02 개정 부칙의 연도별 비율(2027년 1만분의 500)
//   출처: https://www.law.go.kr/법령/국민연금법
// 기준소득월액 41만~659만 원: 보건복지부고시 제2026-31호, 2026년 7월분부터 2027년 6월분까지
//   출처: https://www.law.go.kr/행정규칙/국민연금기준소득월액하한액과상한액
// 건강보험 7.19%(절반 부담): 국민건강보험법 시행령 제44조
//   출처: https://www.law.go.kr/법령/국민건강보험법시행령/제44조
// 월별 보험료 상한 9,431,580원, 하한 20,160원(회사 부담 포함): 보건복지부고시 제2026-280호
//   출처: https://www.law.go.kr/행정규칙/월별건강보험료액의상한과하한에관한고시
// 장기요양 0.9994%: 노인장기요양보험법 시행령 제4조. 건강보험료율 대비 비율은 소수점 다섯째 자리에서 반올림(법 제9조제1항)
//   0.9994 ÷ 7.19 = 0.13899... → 0.1390, 출처: https://www.law.go.kr/법령/노인장기요양보험법시행령/제4조
// 고용보험 실업급여 2%(절반 부담): 보험료징수법 제13조제2항, 시행령 제12조
//   출처: https://www.law.go.kr/법령/고용보험및산업재해보상보험의보험료징수등에관한법률시행령/제12조
const PENSION = { rate: 500, min: 410000, max: 6590000 }; // 1만분율
const HEALTH = { rate: 719, min: 20160, max: 9431580 }; // 1만분율, 회사 부담 포함
const CARE = 1390; // 건강보험료 대비 1만분율
const EMPLOYMENT = 200; // 1만분율, 회사 부담 포함

const AGES = ['under60', 'over60', 'new65'];

// 10원 미만 끝수는 버린다 (국고금 관리법 제47조)
const cut10 = v => Math.floor((v + 1e-6) / 10) * 10;
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

export function fourInsurance({ pay, nonTaxable = 0, age = 'under60' }) {
  if (!(pay > 0)) throw new Error('월급을 입력해 주세요.');
  if (!(nonTaxable >= 0)) throw new Error('비과세 금액은 0 이상으로 입력해 주세요.');
  if (nonTaxable >= pay) throw new Error('비과세 금액은 월급보다 적어야 합니다.');
  if (!AGES.includes(age)) throw new Error('나이를 골라 주세요.');

  const base = pay - nonTaxable;
  const pensionBase = clamp(Math.floor(base / 1000) * 1000, PENSION.min, PENSION.max);
  const pension = age === 'under60' ? cut10((pensionBase * PENSION.rate) / 10000) : 0;
  const health = cut10(clamp((base * HEALTH.rate) / 10000, HEALTH.min, HEALTH.max) / 2);
  const care = cut10((health * CARE) / 10000);
  const employment = age === 'new65' ? 0 : cut10((base * EMPLOYMENT) / 10000 / 2);
  const total = pension + health + care + employment;
  return { total, pension, health, care, employment, base, rest: pay - total };
}
