// 할인 계산: 판매가 = 정가 × (1 − 할인율), 할인율 = (정가 − 판매가) ÷ 정가, 정가 = 판매가 ÷ (1 − 할인율)
// 중복 할인은 앞 할인이 끝난 가격에 다음 할인율을 곱하고, 금액 쿠폰은 마지막에 뺀다.
// 소수 오차가 없도록 할인율을 0.01% 단위 정수로 바꿔 BigInt로 계산한다.
const MAX = 1e12;
const nf = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const won = v => `${nf.format(v)}원`;

function money(v, name, { zero = false } = {}) {
  if (!Number.isInteger(v) || v < 0 || (!zero && v === 0)) throw new Error(`${name}을(를) ${zero ? '0 이상의' : '0보다 큰'} 원 단위 정수로 입력해 주세요.`);
  if (v > MAX) throw new Error('금액은 1조 원까지 계산할 수 있습니다.');
  return v;
}

// 할인율(%)을 0.01% 단위 정수로 바꾼다. 20 → 2000
function points(v, name) {
  if (!(Number.isFinite(v) && v >= 0 && v <= 100)) throw new Error(`${name}을 0에서 100 사이로 입력해 주세요.`);
  const p = Math.round(v * 100);
  if (Math.abs(v * 100 - p) > 1e-6) throw new Error(`${name}은 소수점 둘째 자리까지 입력해 주세요.`);
  return p;
}

export function discount({ mode, list, rate, rate2, coupon, sale }) {
  let original, final, result, formula;

  if (mode === 'price') {
    original = money(list, '정가');
    const p1 = points(rate, '할인율');
    const p2 = points(rate2, '추가 할인율');
    const c = money(coupon, '쿠폰 금액', { zero: true });
    const scaled = BigInt(original) * BigInt(10000 - p1) * BigInt(10000 - p2);
    const afterRate = Number(scaled / 100000000n); // 1원 미만 버림
    if (c > afterRate) throw new Error(`쿠폰 금액이 할인된 가격(${won(afterRate)})보다 큽니다.`);
    final = afterRate - c;
    result = won(final);
    const cut = scaled % 100000000n !== 0n;
    formula = `${nf.format(original)} × ${nf.format((10000 - p1) / 100)}%${p2 ? ` × ${nf.format((10000 - p2) / 100)}%` : ''}${c ? ` − ${nf.format(c)}` : ''} = ${won(final)}${cut ? ' (1원 미만 버림)' : ''}`;
  } else if (mode === 'rate') {
    original = money(list, '정가');
    final = money(sale, '판매가', { zero: true });
    if (final > original) throw new Error('판매가가 정가보다 큽니다. 두 금액을 확인해 주세요.');
  } else if (mode === 'original') {
    final = money(sale, '판매가');
    const p = points(rate, '할인율');
    if (p === 10000) throw new Error('할인율이 100%이면 정가를 구할 수 없습니다.');
    const d = BigInt(10000 - p);
    const n = BigInt(final) * 10000n;
    original = Number((n * 2n + d) / (d * 2n)); // 원 단위 반올림
    result = won(original);
    formula = `${nf.format(final)} ÷ ${nf.format((10000 - p) / 100)}% = ${won(original)}${n % d ? ' (원 단위 반올림)' : ''}`;
  } else {
    throw new Error('구하려는 값을 골라 주세요.');
  }

  const saved = original - final;
  const totalRate = Math.round((saved / original) * 10000) / 100;
  const rateText = `${nf.format(totalRate)}%`;
  if (mode === 'rate') {
    result = rateText;
    formula = `(${nf.format(original)} − ${nf.format(final)}) ÷ ${nf.format(original)} × 100 = ${rateText}`;
  }
  return { result, original, final, saved, totalRate, rateText, formula };
}
