import { DAY, parseDate, formatDate, daysBetween, addMonths } from './date.js';

// 구직급여 (고용보험법 제45조·제46조·제48조~제50조, 별표 1)
// 상한: 시행령 제68조제1항. 2027-01-01 전에 이직한 사람은 종전 금액(부칙 제2조, 대통령령 제37052호).
// 하한: 이직일 당시 시간급 최저임금 × 1일 소정근로시간 × 80% (법 제45조제4항, 제46조제1항제2호)
// 2026년·2027년 기준, 출처: https://www.law.go.kr/법령/고용보험법시행령/제68조, 확인: 2027-01-02
// 최저임금 출처: https://www.minimumwage.go.kr/minWage/policy/decisionMain.do, 확인: 2027-01-02
const YEARS = {
  2026: { minWage: 10320, baseMax: 113500 },
  2027: { minWage: 10700, baseMax: 10700 * 8 * 1.374 },
};

// 소정급여일수 (별표 1, 2019-08-27 개정): 가입기간 1년 미만, 1~3년, 3~5년, 5~10년, 10년 이상
const TERMS = ['y0', 'y1', 'y3', 'y5', 'y10'];
const DAYS = { under50: [120, 150, 180, 210, 240], over50: [120, 180, 210, 240, 270] };
const WAIT = 7; // 대기기간 (법 제49조제1항)

const floor = v => Math.floor(v + 1e-6);

export function unemploymentBenefit({ leaveDate, wage3m, bonusYear = 0, dayHours, age, insured }) {
  const leave = parseDate(leaveDate);
  const year = new Date(leave).getUTCFullYear();
  if (year < 2026) throw new Error('이직일은 2026년 1월 1일 이후로 넣어 주세요.');
  if (!YEARS[year]) throw new Error('2028년부터는 계산 방식이 바뀌어 아직 계산할 수 없습니다.');
  if (!(wage3m > 0)) throw new Error('3개월 급여를 입력해 주세요.');
  if (!(bonusYear >= 0)) throw new Error('상여금과 연차수당은 0 이상으로 입력해 주세요.');
  if (!(dayHours > 0 && dayHours <= 8)) throw new Error('하루 근로시간은 0보다 크고 8 이하로 입력해 주세요.');
  if (!DAYS[age]) throw new Error('나이를 골라 주세요.');
  if (!TERMS.includes(insured)) throw new Error('고용보험 가입기간을 골라 주세요.');

  const next = leave + DAY; // 수급기간은 이직일의 다음 날부터 12개월
  const from = addMonths(next, -3);
  const avg = (wage3m + (bonusYear * 3) / 12) / daysBetween(from, next);

  const { minWage, baseMax } = YEARS[year];
  const max = baseMax * 0.6;
  const min = minWage * dayHours * 0.8;
  const plain = avg * 0.6;
  const daily = floor(Math.max(Math.min(plain, max), min));
  let basis = '평균임금의 60%';
  if (Math.min(plain, max) < min) basis = '하한액 적용';
  else if (plain > max) basis = '상한액 적용';

  const days = DAYS[age][TERMS.indexOf(insured)];
  const end = addMonths(next, 12) - DAY;
  return {
    daily,
    total: daily * days,
    days,
    basis,
    avgDaily: floor(avg),
    max: floor(max),
    min: floor(min),
    endDate: formatDate(end),
    applyBy: formatDate(end - (WAIT + days - 1) * DAY),
  };
}
