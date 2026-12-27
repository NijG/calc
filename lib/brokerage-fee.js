// 부동산 중개보수 상한 (공인중개사법 제32조, 같은 법 시행규칙 제20조, 시·도 조례)
// 2026년 기준, 출처: https://www.myhome.go.kr/hws/portal/cont/selectHouseBrokerageFeeView.do
// 교차 확인: https://www.sejong.go.kr/life/sub04_1101.do , https://land.seoul.go.kr/land/broker/brokerageCommission.do , 확인: 2026-12-27
// under: 이 금액 미만까지 적용, permille: 1천분의 몇, cap: 한도액(원)
const HOUSE = {
  sale: [
    { under: 50000000, permille: 6, cap: 250000 },
    { under: 200000000, permille: 5, cap: 800000 },
    { under: 900000000, permille: 4 },
    { under: 1200000000, permille: 5 },
    { under: 1500000000, permille: 6 },
    { under: Infinity, permille: 7 },
  ],
  lease: [
    { under: 50000000, permille: 5, cap: 200000 },
    { under: 100000000, permille: 4, cap: 300000 },
    { under: 600000000, permille: 3 },
    { under: 1200000000, permille: 4 },
    { under: 1500000000, permille: 5 },
    { under: Infinity, permille: 6 },
  ],
};
const OFFICETEL = { sale: 5, lease: 4 }; // 전용 85㎡ 이하 + 부엌·화장실·목욕시설
const OTHER = 9;

const LOW_AMOUNT = 50000000; // 월세 × 100으로 계산한 금액이 이보다 적으면 × 70

const amount = v => Number.isFinite(v) && v >= 0;
const won = v => `${v.toLocaleString('ko-KR')}원`;

export function brokerageFee({ property, deal, price, monthlyRent }) {
  if (!['house', 'officetel', 'other'].includes(property)) throw new Error('부동산 종류를 골라 주세요.');
  if (!['sale', 'lease'].includes(deal)) throw new Error('거래 종류를 골라 주세요.');
  if (!amount(price)) throw new Error('매매가 또는 보증금을 0 이상으로 입력해 주세요.');
  if (deal === 'lease' && !amount(monthlyRent)) throw new Error('월세를 0 이상으로 입력해 주세요.');

  let base = price;
  let method = deal === 'sale' ? '매매가' : '보증금';
  if (deal === 'lease' && monthlyRent > 0) {
    const multiple = price + monthlyRent * 100 < LOW_AMOUNT ? 70 : 100;
    base = price + monthlyRent * multiple;
    method = `보증금 + 월세 × ${multiple}`;
  }
  if (base === 0) throw new Error('거래 금액을 0보다 크게 입력해 주세요.');

  let tier;
  if (property === 'house') tier = HOUSE[deal].find(t => base < t.under);
  else tier = { permille: property === 'officetel' ? OFFICETEL[deal] : OTHER };

  const before = Math.floor((base * tier.permille) / 1000);
  return {
    fee: tier.cap ? Math.min(before, tier.cap) : before,
    base,
    method,
    rateText: `${tier.permille / 10}%`,
    before,
    capText: tier.cap ? won(tier.cap) : '없음',
  };
}
