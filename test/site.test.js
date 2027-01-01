import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pages } from '../site/pages.mjs';
import { infoPages } from '../site/info.mjs';
import { validate, related } from '../build.mjs';
import { lcd, readWon } from '../client/lcd.js';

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

test('액정: 숫자는 세그먼트로, 한글 단위는 글자로 그리고 읽을 수 있는 글자도 남긴다', () => {
  const count = (t) => (lcd(t).match(/class="off"/g) || []).length;
  assert.equal(count('14,323,046원'), 8);
  assert.match(lcd('14,323,046원'), /<span class="sr">14,323,046원<\/span>/);
  assert.match(lcd('14,323,046원'), /<span>원<\/span>/);
  assert.equal(count('D-5'), 3);
  assert.equal(count('D-Day'), 0);
  assert.equal(count('2026년 52주차'), 6);
  assert.ok(!lcd('<b>1').includes('<b>'));
  const width = (t) => Number(lcd(t).match(/--n:([\d.]+)/)[1]);
  assert.ok(width('14,323,046원') > width('300원'));
});

test('입력 금액을 만·억 단위로 읽어 준다', () => {
  assert.deepEqual([9000000, 10320, 100000000, 123450000, 9999, 0, '', 'x'].map(readWon), ['900만 원', '1만 320원', '1억 원', '1억 2,345만 원', '', '', '', '']);
});

test('선은 1px로 가늘게, 모서리는 살짝만 둥글게 한다', () => {
  const css = fs.readFileSync(new URL('../site/style.css', import.meta.url), 'utf8');
  const borders = [...css.matchAll(/border:\s*([^;}]+)/g)].map((m) => m[1].trim());
  assert.ok(borders.length > 3);
  for (const b of borders) assert.match(b, /^1px solid var\(/);
  assert.doesNotMatch(css, /border-(left|right)\s*:/); // 한쪽에만 두른 띠
  const radius = [...css.matchAll(/border-radius:\s*([^;}]+)/g)].map((m) => m[1].trim());
  assert.ok(radius.length > 3);
  for (const r of radius) assert.match(r, /^(0|var\(--r(-s)?\))$/);
  for (const [, px] of css.matchAll(/--r(?:-s)?:\s*(\d+)px/g)) assert.ok(Number(px) >= 4 && Number(px) <= 10);
});
