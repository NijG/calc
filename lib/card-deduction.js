// 신용카드 등 사용금액에 대한 소득공제 (조세특례제한법 제126조의2)
// 2026년 귀속 기준, 출처: https://www.law.go.kr/법령/조세특례제한법/제126조의2, 확인: 2026-12-27
// 2027-01-01 시행 개정(대중교통 40% 항목 삭제, 문화체육 총급여 제한 폐지, 추가 한도 축소)은 반영하지 않았다.
const RATE = { credit: 15, debit: 30, culture: 30, market: 40, transit: 40 };
const SALARY_LINE = 70000000;
const LOW = { base: [3000000, 3500000, 4000000], extra: 3000000 }; // 총급여 7천만 원 이하: 자녀등 0·1·2명 이상
const HIGH = { base: [2500000, 2750000, 3000000], extra: 2000000 }; // 총급여 7천만 원 초과

const LABELS = {
  credit: '신용카드', debit: '체크카드·현금영수증', culture: '문화체육', market: '전통시장', transit: '대중교통',
};

export function cardDeduction({ salary, credit, debit, market, transit, culture, children }) {
  if (!(Number.isFinite(salary) && salary > 0)) throw new Error('총급여를 0보다 큰 금액으로 입력해 주세요.');
  const use = { credit, debit, culture, market, transit };
  for (const [k, v] of Object.entries(use)) {
    if (!(Number.isFinite(v) && v >= 0)) throw new Error(`${LABELS[k]} 사용액을 0 이상으로 입력해 주세요.`);
  }
  if (!['0', '1', '2'].includes(children)) throw new Error('자녀 수를 골라 주세요.');
  const low = salary <= SALARY_LINE;
  if (!low && culture > 0) {
    throw new Error('총급여가 7,000만 원을 넘으면 문화체육 사용액을 따로 공제하지 않습니다. 결제수단에 따라 신용카드 또는 체크카드 칸에 더하고 문화체육 칸은 0으로 두세요.');
  }

  const total = credit + debit + culture + market + transit;
  const threshold = salary / 4; // 최저사용금액: 총급여의 25%

  // 최저사용금액은 공제율이 낮은 사용분부터 채운다 (제2항 제6호 가~다목).
  let left = threshold;
  let hundredths = 0;
  for (const k of ['credit', 'debit', 'culture', 'market', 'transit']) {
    const used = Math.min(left, use[k]);
    left -= used;
    hundredths += (use[k] - used) * RATE[k];
  }
  const before = Math.floor(hundredths / 100);

  const limits = low ? LOW : HIGH;
  const baseLimit = limits.base[Number(children)];
  const special = Math.floor((market * RATE.market + transit * RATE.transit + culture * RATE.culture) / 100);
  // 제11항: 기본 한도를 넘은 금액과 전통시장·대중교통·문화체육 공제액(한도 적용) 중 작은 금액을 더한다.
  const extra = Math.min(Math.max(before - baseLimit, 0), special, limits.extra);
  const deduction = Math.min(before, baseLimit) + extra;

  const gap = total - threshold;
  const won = v => `${Math.ceil(v).toLocaleString('ko-KR')}원`;
  return {
    deduction,
    threshold,
    total,
    status: gap > 0 ? `넘음 (${won(gap)} 초과)` : `넘지 않음 (${won(threshold - total)} 부족)`,
    before,
    baseLimit,
    extra,
    lost: before - deduction,
  };
}
