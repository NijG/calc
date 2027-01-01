import test from 'node:test';
import assert from 'node:assert/strict';
import { fitSize, sizeText, squeeze } from '../lib/image-fit.js';

test('긴 쪽에 맞춰 비율대로 줄이고, 작은 사진은 키우지 않는다', () => {
  assert.deepEqual(fitSize(4000, 3000, 1920), [1920, 1440]);
  assert.deepEqual(fitSize(3000, 4000, 800), [600, 800]);
  assert.deepEqual(fitSize(640, 480, 1920), [640, 480]);
  assert.deepEqual(fitSize(4000, 3000, 0), [4000, 3000]);
  assert.deepEqual(fitSize(5000, 1, 800), [800, 1]);
});

test('용량 표시', () => {
  assert.deepEqual([sizeText(100), sizeText(500 * 1024), sizeText(1.5 * 1024 * 1024)], ['1KB', '500KB', '1.5MB']);
});

// 화질과 넓이에 비례해서 커지는 가짜 사진
const fake = (full) => { const log = []; return [async (q, s) => { const r = { q, s, size: Math.round(full * q * s * s) }; log.push(r); return r; }, log]; };

test('목표 용량: 이미 작으면 한 번만 만들고, 크면 목표보다 작은 것 가운데 화질이 좋은 것을 고른다', async () => {
  const [a, seen] = fake(1000);
  assert.equal((await squeeze(a, 900)).size, 850);
  assert.equal(seen.length, 1);
  assert.equal((await squeeze(fake(1000)[0], 0)).q, 0.85);
  const r = await squeeze(fake(1000)[0], 600);
  assert.ok(r.size <= 600 && r.size > 550 && r.s === 1, JSON.stringify(r));
});

test('화질만으로 안 되면 크기를 줄이고, 그래도 안 되면 가장 작은 결과를 준다', async () => {
  const r = await squeeze(fake(1000)[0], 200);
  assert.ok(r.size <= 200 && r.s < 1, JSON.stringify(r));
  const tiny = await squeeze(fake(1e9)[0], 10);
  assert.ok(tiny.size > 10 && tiny.s < 0.3);
});
