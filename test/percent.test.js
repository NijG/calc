import test from 'node:test';
import assert from 'node:assert/strict';
import { percent } from '../lib/percent.js';

test('A의 B%: 200의 15%는 30', () => {
  const r = percent({ mode: 'of', a: 200, b: 15 });
  assert.equal(r.result, '30');
  assert.equal(r.sentence, '200의 15%는 30입니다.');
  assert.equal(r.formula, '200 × 15 ÷ 100 = 30');
  assert.equal(r.value, 30);
});

test('A의 B%: 소수 비율과 천 단위 구분', () => {
  assert.equal(percent({ mode: 'of', a: 50000, b: 7.5 }).result, '3,750');
  assert.equal(percent({ mode: 'of', a: 1234567, b: 10 }).result, '123,456.7');
  assert.equal(percent({ mode: 'of', a: 0, b: 30 }).result, '0');
});

test('A는 B의 몇 %: 50은 200의 25%, 1은 3의 33.3333%', () => {
  const r = percent({ mode: 'ratio', a: 50, b: 200 });
  assert.equal(r.result, '25%');
  assert.equal(r.formula, '50 ÷ 200 × 100 = 25%');
  assert.equal(percent({ mode: 'ratio', a: 1, b: 3 }).result, '33.3333%');
  assert.equal(percent({ mode: 'ratio', a: 300, b: 200 }).result, '150%');
});

test('증감률: 100 → 125는 25% 증가, 80 → 60은 25% 감소', () => {
  const up = percent({ mode: 'change', a: 100, b: 125 });
  assert.equal(up.result, '+25%');
  assert.equal(up.sentence, '100에서 125(으)로 25% 증가했습니다. (차이 +25)');
  assert.equal(up.formula, '(125 − 100) ÷ 100 × 100 = +25%');
  const down = percent({ mode: 'change', a: 80, b: 60 });
  assert.equal(down.result, '-25%');
  assert.equal(down.sentence, '80에서 60(으)로 25% 감소했습니다. (차이 -20)');
  assert.equal(down.value, -25);
});

test('증감률: 같은 값은 0%, 처음 값이 음수면 절댓값으로 나눈다', () => {
  const same = percent({ mode: 'change', a: 50, b: 50 });
  assert.equal(same.result, '0%');
  assert.equal(same.sentence, '50에서 50(으)로 변화가 없습니다.');
  // -100 → -50: (-50 - (-100)) ÷ 100 × 100 = +50% (손실이 줄어듦)
  assert.equal(percent({ mode: 'change', a: -100, b: -50 }).result, '+50%');
  // 2배는 100% 증가
  assert.equal(percent({ mode: 'change', a: 40, b: 80 }).result, '+100%');
});

test('잘못된 입력은 오류', () => {
  assert.throws(() => percent({ mode: 'x', a: 1, b: 1 }), /계산 종류/);
  assert.throws(() => percent({ mode: 'of', a: NaN, b: 1 }), /숫자/);
  assert.throws(() => percent({ mode: 'ratio', a: 1, b: 0 }), /0이면/);
  assert.throws(() => percent({ mode: 'change', a: 0, b: 5 }), /0이면/);
});
