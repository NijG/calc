import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pages } from '../site/pages.mjs';
import { infoPages } from '../site/info.mjs';
import { validate, related } from '../build.mjs';

const cfg = JSON.parse(fs.readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));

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

test('함께 쓰는 계산기: 자기 자신은 빼고 같은 분류를 먼저 고른다', () => {
  const list = [
    { slug: 'a', category: 'X' }, { slug: 'b', category: 'Y' }, { slug: 'c', category: 'X' },
    { slug: 'd', category: 'Y' }, { slug: 'e', category: 'X' },
  ];
  assert.deepEqual(related(list[0], list).map(q => q.slug), ['c', 'e', 'b', 'd']);
  assert.deepEqual(related(list[1], list, 2).map(q => q.slug), ['d', 'a']);
  for (const p of pages) {
    const r = related(p, pages);
    assert.equal(r.length, Math.min(4, pages.length - 1));
    assert.ok(!r.includes(p));
  }
});

test('안내 페이지(소개·개인정보처리방침)가 있고 계산기 주소와 겹치지 않는다', () => {
  const info = infoPages(cfg);
  assert.deepEqual(info.map(i => i.slug).sort(), ['about', 'privacy']);
  const calcSlugs = new Set(pages.map(p => p.slug));
  for (const i of info) {
    assert.ok(!calcSlugs.has(i.slug), `${i.slug}가 계산기 slug와 겹침`);
    assert.ok(i.description.length >= 50 && i.description.length <= 160, `${i.slug} description 길이`);
    assert.ok(i.body.replace(/<[^>]+>/g, '').trim().length >= 300, `${i.slug} 본문이 짧음`);
    assert.match(i.updated, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.match(cfg.contactUrl, /^https:\/\//);
});

test('광고 설정: 애드센스면 게시자 ID 형식이 맞다', () => {
  if (cfg.ads.provider === 'adsense') assert.match(cfg.ads.client, /^ca-pub-\d{16}$/);
  else assert.equal(cfg.ads.provider, '');
});
