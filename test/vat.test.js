import test from 'node:test';
import assert from 'node:assert/strict';
import { vat } from '../lib/vat.js';

test('공급가액 100,000원이면 부가세 10,000원, 합계 110,000원', () => {
  assert.deepEqual(vat({ mode: 'supply', amount: 100000 }), { tax: 10000, supply: 100000, total: 110000 });
});

test('합계금액에서 거꾸로: 110,000원은 부가세 10,000원, 33,000원은 3,000원', () => {
  assert.deepEqual(vat({ mode: 'total', amount: 110000 }), { tax: 10000, supply: 100000, total: 110000 });
  assert.deepEqual(vat({ mode: 'total', amount: 33000 }), { tax: 3000, supply: 30000, total: 33000 });
});

test('나누어떨어지지 않으면 세액의 1원 미만을 버리고, 공급가액과 세액의 합은 합계와 같다', () => {
  // 10,000 ÷ 11 = 909.09…
  assert.deepEqual(vat({ mode: 'total', amount: 10000 }), { tax: 909, supply: 9091, total: 10000 });
  // 1,234,567 × 10% = 123,456.7
  assert.deepEqual(vat({ mode: 'supply', amount: 1234567 }), { tax: 123456, supply: 1234567, total: 1358023 });
});

test('부가세만 알 때: 4,500원이면 공급가액 45,000원, 합계 49,500원', () => {
  assert.deepEqual(vat({ mode: 'tax', amount: 4500 }), { tax: 4500, supply: 45000, total: 49500 });
});

test('경계값: 세액이 처음 1원이 되는 금액과 상한', () => {
  assert.equal(vat({ mode: 'supply', amount: 9 }).tax, 0);
  assert.equal(vat({ mode: 'supply', amount: 10 }).tax, 1);
  assert.equal(vat({ mode: 'total', amount: 10 }).tax, 0);
  assert.equal(vat({ mode: 'total', amount: 11 }).tax, 1);
  assert.equal(vat({ mode: 'supply', amount: 100000000000000 }).total, 110000000000000);
});

test('잘못된 입력은 오류', () => {
  assert.throws(() => vat({ mode: 'x', amount: 1000 }), /종류/);
  assert.throws(() => vat({ mode: 'supply', amount: 0 }), /0보다 큰/);
  assert.throws(() => vat({ mode: 'supply', amount: -1000 }), /0보다 큰/);
  assert.throws(() => vat({ mode: 'total', amount: NaN }), /0보다 큰/);
  assert.throws(() => vat({ mode: 'total', amount: 1000.5 }), /정수/);
  assert.throws(() => vat({ mode: 'total', amount: 100000000000001 }), /100조/);
});
