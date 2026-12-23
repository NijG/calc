import test from 'node:test';
import assert from 'node:assert/strict';
import { loan } from '../lib/loan.js';

test('원리금균등 1억 5% 30년 = 월 536,822원', () => {
  const r = loan({ principal: 100000000, annualRate: 5, months: 360, method: 'equal-payment' });
  assert.equal(r.firstPayment, 536822);
  assert.equal(r.rows.length, 360);
  assert.equal(r.rows.at(-1).balance, 0);
  assert.ok(Math.abs(r.totalInterest - 93255727) < 100); // 536,821.6 × 360 − 1억
});

test('원금균등: 1,200만 원 12개월 6%', () => {
  const r = loan({ principal: 12000000, annualRate: 6, months: 12, method: 'equal-principal' });
  assert.equal(r.firstPayment, 1000000 + 60000);
  assert.equal(r.lastPayment, 1000000 + 5000);
  assert.equal(r.totalInterest, 390000); // 0.5% × (12+11+…+1)백만
});

test('만기일시: 매달 이자만, 마지막에 원금', () => {
  const r = loan({ principal: 10000000, annualRate: 4.8, months: 24, method: 'bullet' });
  assert.equal(r.firstPayment, 40000);
  assert.equal(r.lastPayment, 10040000);
  assert.equal(r.totalInterest, 960000);
});

test('무이자', () => {
  const r = loan({ principal: 1200000, annualRate: 0, months: 12 });
  assert.equal(r.firstPayment, 100000);
  assert.equal(r.totalInterest, 0);
});

test('원금균등 총이자 < 원리금균등 총이자 < 만기일시 총이자', () => {
  const a = { principal: 50000000, annualRate: 4, months: 120 };
  const ep = loan({ ...a, method: 'equal-principal' }).totalInterest;
  const eq = loan({ ...a, method: 'equal-payment' }).totalInterest;
  const bu = loan({ ...a, method: 'bullet' }).totalInterest;
  assert.ok(ep < eq && eq < bu);
});

test('잘못된 기간', () => {
  assert.throws(() => loan({ principal: 1, annualRate: 1, months: 0 }));
  assert.throws(() => loan({ principal: 1, annualRate: 1, months: 1.5 }));
});
