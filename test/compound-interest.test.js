import test from 'node:test';
import assert from 'node:assert/strict';
import { compoundInterest } from '../lib/compound-interest.js';

const calc = o => compoundInterest({ principal: 1000000, monthly: 0, annualRate: 4, years: 3, cycle: 'yearly', ...o });

test('금융감독원 예시: 100만 원, 연 4%, 3년이면 복리 1,124,864원, 단리 112만 원', () => {
  const r = calc();
  assert.equal(r.total, 1124864);
  assert.equal(r.interest, 124864);
  assert.equal(r.simpleInterest, 120000);
  assert.equal(r.gain, 4864);
  assert.equal(r.multiple, '1.12배');
});

test('금융감독원 예시: 100만 원을 30년, 연 4%·8%·12%면 이자가 224만·906만·2,896만 원(1만 원 단위 반올림)', () => {
  const man = annualRate => Math.round(calc({ annualRate, years: 30 }).interest / 10000);
  assert.deepEqual([4, 8, 12].map(man), [224, 906, 2896]);
  assert.deepEqual([4, 8, 12].map(annualRate => calc({ annualRate, years: 30 }).simpleInterest), [1200000, 2400000, 3600000]);
});

test('한국은행 예시: 100만 원, 연 5%, 2년이면 복리 이자 102,500원, 단리 이자 10만 원', () => {
  const r = calc({ annualRate: 5, years: 2 });
  assert.equal(r.interest, 102500);
  assert.equal(r.simpleInterest, 100000);
  assert.deepEqual(r.rows, [
    { n: '1년', paid: 1000000, interest: 50000, total: 1050000 },
    { n: '2년', paid: 1000000, interest: 102500, total: 1102500 },
  ]);
});

test('월복리: 연 12%(월 1%)로 1년이면 1.01의 12제곱 = 1.126825…', () => {
  assert.equal(calc({ annualRate: 12, years: 1, cycle: 'monthly' }).total, 1126825);
});

test('본문 예시: 1,000만 원에 매달 10만 원, 연 5%, 10년 (정수 분수로 따로 계산한 값)', () => {
  const o = { principal: 10000000, annualRate: 5, years: 10 };
  assert.equal(calc({ ...o, cycle: 'monthly' }).total, 16470094);
  assert.equal(calc(o).total, 16288946);
  const r = calc({ ...o, monthly: 100000, cycle: 'monthly' });
  assert.equal(r.total, 32063023);
  assert.equal(r.paid, 22000000); // 1,000만 + 10만 × 120
  assert.equal(r.interest, 10063023);
  assert.equal(r.simpleInterest, 8025000); // 500만 + 10만 × 5% ÷ 12 × 7,260
  assert.equal(r.gain, 2038023);
  assert.equal(r.multiple, '1.46배');
  assert.equal(calc({ ...o, monthly: 100000 }).total, 31791198);
});

test('매달 넣는 돈만 있을 때', () => {
  const o = { principal: 0, monthly: 300000, years: 1 };
  assert.equal(calc(o).total, 3678000); // 연복리 첫해는 단리와 같다: 30만 × 4% ÷ 12 × 78 = 78,000
  assert.equal(calc(o).gain, 0);
  assert.equal(calc({ ...o, cycle: 'monthly' }).total, 3678961);
  assert.equal(calc({ ...o, years: 20, cycle: 'monthly' }).total, 110399162);
});

test('두 배가 되는 기간과 72의 법칙', () => {
  const r = calc({ annualRate: 6 });
  assert.equal(r.doubleText, '약 11.9년'); // ln2 ÷ ln1.06 = 11.896
  assert.equal(r.rule72, '약 12.0년');
  assert.equal(calc({ annualRate: 100 }).doubleText, '약 1.0년');
});

test('경계값: 이율 0%, 60년', () => {
  const r = calc({ annualRate: 0, monthly: 10000, years: 60 });
  assert.equal(r.total, 8200000); // 100만 + 1만 × 720
  assert.equal(r.interest, 0);
  assert.equal(r.doubleText, '늘지 않음');
  assert.equal(r.rule72, '늘지 않음');
  assert.equal(r.rows.length, 60);
});

test('잘못된 입력', () => {
  assert.throws(() => calc({ principal: -1 }), /처음 넣는 돈/);
  assert.throws(() => calc({ principal: NaN }), /처음 넣는 돈/);
  assert.throws(() => calc({ monthly: -1 }), /매달 더 넣는 돈/);
  assert.throws(() => calc({ principal: 0, monthly: 0 }), /입력해 주세요/);
  assert.throws(() => calc({ annualRate: -1 }), /연 이율/);
  assert.throws(() => calc({ annualRate: 101 }), /연 이율/);
  assert.throws(() => calc({ years: 0 }), /기간/);
  assert.throws(() => calc({ years: 1.5 }), /기간/);
  assert.throws(() => calc({ years: 61 }), /기간/);
  assert.throws(() => calc({ cycle: 'x' }), /복리 주기/);
  assert.throws(() => calc({ annualRate: 100, years: 60 }), /너무 큽니다/);
});
