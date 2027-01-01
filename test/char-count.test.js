import test from 'node:test';
import assert from 'node:assert/strict';
import { countChars } from '../lib/char-count.js';

test('공백, 바이트: "가나다 abc"는 7글자, 공백 제외 6글자, 10바이트, UTF-8 13바이트', () => {
  const r = countChars('가나다 abc');
  assert.deepEqual([r.all, r.noSpace, r.euckr, r.utf8, r.words, r.lines, r.paper], [7, 6, 10, 13, 2, 1, 1]);
});

test('줄바꿈은 글자로 세지 않고 줄 수로 센다. 윈도우 줄바꿈도 같다', () => {
  const r = countChars('가\r\n나\n\n다');
  assert.deepEqual([r.all, r.lines, r.words], [3, 4, 3]);
});

test('합쳐진 이모지는 한 글자', () => {
  assert.equal(countChars('👨‍👩‍👧가').all, 2);
});

test('빈 글과 원고지 장수, 남은 글자', () => {
  const e = countChars('');
  assert.deepEqual([e.all, e.words, e.lines, e.paper, e.left], [0, 0, 0, 0, null]);
  assert.equal(countChars('가'.repeat(200)).paper, 1);
  assert.equal(countChars('가'.repeat(201)).paper, 2);
  assert.equal(countChars('가'.repeat(480), '500').left, 20);
  assert.equal(countChars('가'.repeat(510), 500).left, -10);
});
