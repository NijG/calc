import test from 'node:test';
import assert from 'node:assert/strict';
import { draw, parseNames, randomBelow } from '../lib/random-draw.js';

test('이름은 줄바꿈과 쉼표로 나누고, 번호 범위는 펼친다', () => {
  assert.deepEqual(parseNames('민수, 지영\n\n 현우 \n'), ['민수', '지영', '현우']);
  assert.deepEqual(parseNames('3~5, 9'), ['3', '4', '5', '9']);
  assert.deepEqual(parseNames('5-3'), ['3', '4', '5']);
  assert.throws(() => parseNames('1-5000'), /1,000개/);
});

test('겹치지 않게 뽑고, 모두 뽑으면 전체가 나온다', () => {
  const names = parseNames('1-30');
  const all = draw(names, 30);
  assert.equal(new Set(all).size, 30);
  assert.equal(names.length, 30);
  // 난수를 정해 두면 차례를 손으로 확인할 수 있다: [a,b,c]에서 2번 → c, [a,b]에서 0번 → a
  const seq = [2, 0];
  assert.deepEqual(draw(['a', 'b', 'c'], 2, () => seq.shift()), ['c', 'a']);
});

test('앞 번호가 더 자주 나오지 않게, 남는 구간의 난수는 버린다', () => {
  const seq = [2 ** 32 - 1, 7]; // 2^32 - 1은 10으로 나누어떨어지는 마지막 구간 밖이라 버려진다
  assert.equal(randomBelow(10, () => seq.shift()), 7);
  const hits = Array(5).fill(0);
  for (let i = 0; i < 20000; i++) hits[randomBelow(5)]++;
  for (const h of hits) assert.ok(h > 3600 && h < 4400, String(hits));
});

test('잘못된 입력', () => {
  assert.throws(() => draw([], 1), /이름/);
  assert.throws(() => draw(['a'], 0), /1 이상/);
  assert.throws(() => draw(['a'], 1.5), /1 이상/);
  assert.throws(() => draw(['a', 'b'], 3), /2개라서 3개/);
});
