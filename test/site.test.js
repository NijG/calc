import test from 'node:test';
import assert from 'node:assert/strict';
import { pages } from '../site/pages.mjs';
import { validate } from '../build.mjs';

test('모든 계산기 페이지가 빌드 규칙을 통과한다', () => {
  assert.deepEqual(validate(pages), []);
});

test('페이지 기본값으로 계산하면 오류가 나지 않는다', async () => {
  for (const p of pages) {
    const mod = await import(`../lib/${p.module}`);
    const args = {};
    for (const i of p.inputs) args[i.id] = i.default === 'today' ? '2026-12-23' : i.default;
    const r = mod[p.fn](args);
    for (const o of p.outputs) assert.ok(o.key in r, `${p.slug}: 결과에 ${o.key} 없음`);
  }
});
