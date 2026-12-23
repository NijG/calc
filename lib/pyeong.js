// 1평 = 400/121 ㎡ ≈ 3.305785㎡ (1평 = 6자 × 6자, 1자 = 10/33 m)
export const M2_PER_PYEONG = 400 / 121;

export function pyeong({ value, unit = 'pyeong' }) {
  if (!(value >= 0)) throw new Error('숫자를 입력해 주세요.');
  if (unit === 'pyeong') return { pyeong: value, m2: Math.round(value * M2_PER_PYEONG * 100) / 100 };
  if (unit === 'm2') return { pyeong: Math.round((value / M2_PER_PYEONG) * 100) / 100, m2: value };
  throw new Error(`모르는 단위: ${unit}`);
}
