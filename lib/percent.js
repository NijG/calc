// 퍼센트(%) = 100분의 1. 세 가지 계산:
//  of     : A의 B%            = A × B ÷ 100
//  ratio  : A는 B의 몇 %      = A ÷ B × 100
//  change : A에서 B로 증감률  = (B − A) ÷ |A| × 100
const MODES = ['of', 'ratio', 'change'];
const nf = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 4 });
const round4 = v => Math.round(v * 10000) / 10000 + 0; // -0 → 0
const f = v => nf.format(round4(v));
const signed = v => (round4(v) > 0 ? '+' : '') + f(v);

export function percent({ mode, a, b }) {
  if (!MODES.includes(mode)) throw new Error('계산 종류를 골라 주세요.');
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('A와 B에 숫자를 입력해 주세요.');

  if (mode === 'of') {
    const v = (a * b) / 100;
    return {
      result: f(v),
      sentence: `${f(a)}의 ${f(b)}%는 ${f(v)}입니다.`,
      formula: `${f(a)} × ${f(b)} ÷ 100 = ${f(v)}`,
      value: round4(v),
    };
  }

  if (mode === 'ratio') {
    if (b === 0) throw new Error('B(전체 값)가 0이면 비율을 구할 수 없습니다.');
    const v = (a / b) * 100;
    return {
      result: `${f(v)}%`,
      sentence: `${f(a)}은(는) ${f(b)}의 ${f(v)}%입니다.`,
      formula: `${f(a)} ÷ ${f(b)} × 100 = ${f(v)}%`,
      value: round4(v),
    };
  }

  if (a === 0) throw new Error('A(처음 값)가 0이면 증감률을 구할 수 없습니다.');
  const v = ((b - a) / Math.abs(a)) * 100;
  const word = round4(v) > 0 ? '증가' : round4(v) < 0 ? '감소' : '변화 없음';
  return {
    result: `${signed(v)}%`,
    sentence: word === '변화 없음'
      ? `${f(a)}에서 ${f(b)}(으)로 변화가 없습니다.`
      : `${f(a)}에서 ${f(b)}(으)로 ${f(Math.abs(v))}% ${word}했습니다. (차이 ${signed(b - a)})`,
    formula: `(${f(b)} − ${f(a)}) ÷ ${f(Math.abs(a))} × 100 = ${signed(v)}%`,
    value: round4(v),
  };
}
