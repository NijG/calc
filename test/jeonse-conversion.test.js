import test from 'node:test';
import assert from 'node:assert/strict';
import { jeonseConversion } from '../lib/jeonse-conversion.js';

const calc = o => jeonseConversion({ mode: 'rent', deposit: 300000000, rent: 0, newDeposit: 200000000, newRent: 300000, rate: 5.25, baseRate: 3.25, ...o });

test('본문 예시: 전세 3억 원을 보증금 2억 원으로 바꾸면 월세 437,500원', () => {
  const r = calc();
  assert.equal(r.result, 437500); // 1억 × 5.25% ÷ 12
  assert.equal(r.newRent, 437500);
  assert.equal(r.newDeposit, 200000000);
  assert.equal(r.converted, 100000000);
  assert.equal(r.limitRateText, '연 5.25%');
  assert.equal(r.limitRentText, '437,500원');
  assert.equal(r.check, '상한 이내'); // 딱 상한
});

test('국토교통부 예시: 4억 → 2억 (2.5%) 약 42만 원, 5억 → 2억 (4%) 100만 원', () => {
  const a = calc({ deposit: 400000000, newDeposit: 200000000, rate: 2.5, baseRate: 0.5 });
  assert.equal(a.result, 416666); // 500만 ÷ 12 = 416,666.6…
  assert.equal(a.limitRateText, '연 2.5%');
  assert.equal(a.check, '상한 이내');
  assert.equal(calc({ deposit: 500000000, newDeposit: 200000000, rate: 4 }).result, 1000000);
});

test('이미 월세가 있으면 더하고, 보증금을 올리면 뺀다', () => {
  const o = { deposit: 50000000, rent: 800000 };
  const up = calc({ ...o, newDeposit: 30000000 });
  assert.equal(up.result, 887500); // 2,000만 × 5.25% ÷ 12 = 87,500
  assert.equal(up.limitRentText, '887,500원');
  const down = calc({ ...o, newDeposit: 70000000 });
  assert.equal(down.result, 712500);
  assert.equal(down.converted, 20000000);
  assert.equal(down.limitRentText, '해당 없음');
  assert.match(down.check, /^해당 없음/);
});

test('상한을 넘는 전환율', () => {
  const r = calc({ rate: 6 });
  assert.equal(r.result, 500000);
  assert.equal(r.limitRentText, '437,500원');
  assert.equal(r.check, '상한을 넘음');
});

test('법정 상한은 기준금리 + 2%와 10% 중 낮은 쪽', () => {
  assert.equal(calc({ baseRate: 0 }).limitRateText, '연 2%');
  assert.equal(calc({ baseRate: 7.75 }).limitRateText, '연 9.75%');
  assert.equal(calc({ baseRate: 8 }).limitRateText, '연 10%');
  assert.equal(calc({ baseRate: 9 }).limitRateText, '연 10%');
});

test('월세를 정하고 보증금 구하기', () => {
  // 월세 50만 원을 없애기: 600만 ÷ 5% = 1억 2,000만 원을 더한다
  const all = calc({ mode: 'deposit', deposit: 10000000, rent: 500000, newRent: 0, rate: 5 });
  assert.equal(all.result, 130000000);
  assert.equal(all.newRent, 0);
  assert.match(all.check, /^해당 없음/);
  // 전세 3억 원에서 월세 30만 원 내기: 360만 ÷ 5.25% = 68,571,428.57…
  const some = calc({ mode: 'deposit' });
  assert.equal(some.result, 231428571);
  assert.equal(some.limitRentText, '300,000원');
  assert.equal(some.check, '상한 이내');
});

test('바뀐 금액이 없거나 월세가 딱 0원이 되는 경우', () => {
  const same = calc({ newDeposit: 300000000 });
  assert.equal(same.result, 0);
  assert.equal(same.converted, 0);
  assert.equal(calc({ deposit: 10000000, rent: 500000, newDeposit: 130000000, rate: 5 }).result, 0);
});

test('고르지 않은 쪽 칸은 쓰지 않는다', () => {
  assert.equal(calc({ newRent: NaN }).result, 437500);
  assert.equal(calc({ mode: 'deposit', newDeposit: NaN }).result, 231428571);
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ mode: 'x' }), /구할 금액/);
  assert.throws(() => calc({ deposit: -1 }), /지금 보증금/);
  assert.throws(() => calc({ rent: NaN }), /지금 월세/);
  assert.throws(() => calc({ newDeposit: -1 }), /바꾼 뒤 보증금/);
  assert.throws(() => calc({ mode: 'deposit', newRent: -1 }), /바꾼 뒤 월세/);
  assert.throws(() => calc({ rate: 0 }), /전환율/);
  assert.throws(() => calc({ rate: 101 }), /전환율/);
  assert.throws(() => calc({ baseRate: -1 }), /기준금리/);
  assert.throws(() => calc({ newDeposit: 400000000 }), /월세가 0원보다/);
  assert.throws(() => calc({ mode: 'deposit', newRent: 2000000 }), /보증금이 0원보다/);
});
