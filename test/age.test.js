import test from 'node:test';
import assert from 'node:assert/strict';
import { age } from '../lib/age.js';

test('생일 전날과 생일 당일', () => {
  assert.equal(age({ birth: '1990-05-15', base: '2026-05-14' }).international, 35);
  assert.equal(age({ birth: '1990-05-15', base: '2026-05-15' }).international, 36);
  assert.equal(age({ birth: '1990-05-15', base: '2026-05-14' }).yearAge, 36);
});

test('다음 생일까지', () => {
  assert.equal(age({ birth: '1990-05-15', base: '2026-05-14' }).daysToBirthday, 1);
  assert.equal(age({ birth: '1990-05-15', base: '2026-05-15' }).daysToBirthday, 365);
});

test('2월 29일생은 평년 3월 1일에 나이가 오른다', () => {
  assert.equal(age({ birth: '2000-02-29', base: '2027-02-28' }).international, 26);
  assert.equal(age({ birth: '2000-02-29', base: '2027-03-01' }).international, 27);
  assert.equal(age({ birth: '2000-02-29', base: '2028-02-29' }).international, 28);
  assert.equal(age({ birth: '2000-02-29', base: '2027-02-28' }).daysToBirthday, 1);
});

test('살아온 날', () => {
  assert.equal(age({ birth: '2026-01-01', base: '2026-12-31' }).daysLived, 364);
});

test('기준일이 생일보다 빠르면 오류', () => {
  assert.throws(() => age({ birth: '2026-01-02', base: '2026-01-01' }));
});
