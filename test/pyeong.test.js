import test from 'node:test';
import assert from 'node:assert/strict';
import { pyeong } from '../lib/pyeong.js';

test('84㎡ ≈ 25.41평', () => {
  assert.equal(pyeong({ value: 84, unit: 'm2' }).pyeong, 25.41);
});

test('1평 ≈ 3.31㎡, 121평 = 400㎡', () => {
  assert.equal(pyeong({ value: 1, unit: 'pyeong' }).m2, 3.31);
  assert.equal(pyeong({ value: 121, unit: 'pyeong' }).m2, 400);
});

test('모르는 단위는 오류', () => {
  assert.throws(() => pyeong({ value: 1, unit: 'acre' }));
});
