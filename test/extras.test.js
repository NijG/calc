import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pages } from '../site/pages.mjs';
import { tools } from '../site/tools.mjs';
import { contentHash, validateTools, versionedJs } from '../build.mjs';
import { HIDDEN_MONEY, SERVICES, hiddenMoneyBody } from '../site/hidden-money.mjs';
import { changedUrls, payload, submit } from '../site/indexnow.mjs';

test('스크립트가 불러오는 파일에는 모두 버전이 붙는다', () => {
  let n = 0;
  for (const dir of ['client', 'client/tools', 'lib']) for (const f of fs.readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((x) => x.endsWith('.js'))) {
    const js = versionedJs(fs.readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8'));
    for (const [, spec] of js.matchAll(/^import[^'"`]*['"`]([^'"`]+)|\bimport\(\s*['"`]([^'"`]+)/gm)) if (spec) { n++; assert.match(spec, /\.js\?v=[0-9a-f]{8}$/, `${dir}/${f}: ${spec}`); }
  }
  assert.ok(n > 15);
  assert.match(versionedJs('const mod = await import(`./lib/${cfg.module}`);'), /cfg\.module\}\?v=[0-9a-f]{8}`\)/);
});

test('딸깍 도구가 빌드 규칙을 통과하고, 스크립트가 찾는 칸이 화면에 있다', () => {
  assert.deepEqual(validateTools(tools, pages.map((p) => p.slug)), []);
  assert.match(validateTools([{ ...tools[0], slug: pages[0].slug }], pages.map((p) => p.slug)).join('\n'), /중복/);
  for (const t of tools) {
    const js = fs.readFileSync(new URL(`../client/tools/${t.slug}.js`, import.meta.url), 'utf8');
    const html = `${t.form}${t.result || ''}<i id="tool-form"></i><i id="tool-lcd"></i><i id="tool-result"></i>`;
    for (const [, id] of js.matchAll(/getElementById\('([^']+)'\)|set\('([^']+)'/g)) if (id) assert.ok(html.includes(`id="${id}"`), `${t.slug}: #${id} 없음`);
    for (const [, name] of js.matchAll(/form\.elements\.(\w+)/g)) assert.ok(html.includes(`name="${name}"`), `${t.slug}: ${name} 칸 없음`);
    assert.doesNotMatch(js, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:/, `${t.slug}: 입력한 내용을 밖으로 보내지 않는다`);
  }
});

test('숨은 돈 찾기: 공식 기관 주소만 있고, 기간이 지난 안내는 빠진다', () => {
  const OFFICIAL = ['www.hometax.go.kr', 'www.wetax.go.kr', 'www.nhis.or.kr', 'www.cardpoint.or.kr', 'www.payinfo.or.kr', 'sleepmoney.kinfa.or.kr', 'cont.insure.or.kr', 'www.smartchoice.or.kr'];
  const items = SERVICES.flatMap((g) => g.items);
  for (const s of items) { const u = new URL(s.url); assert.equal(u.protocol, 'https:'); assert.ok(OFFICIAL.includes(u.host), u.host); }
  assert.match(hiddenMoneyBody('2027-01-14'), /1월 14일까지는/);
  assert.doesNotMatch(hiddenMoneyBody('2027-01-15'), /1월 14일까지는/);
  assert.match(hiddenMoneyBody('2027-01-15'), new RegExp(`공식 서비스 ${items.length}곳`));
  assert.ok(HIDDEN_MONEY.description.length >= 50 && HIDDEN_MONEY.description.length <= 160 && HIDDEN_MONEY.title.length <= 60);
});

test('검색엔진 알림: 내용이 바뀐 주소만, 확인 파일이 공개된 뒤에 보낸다', async () => {
  const page = (v, at, text) => `<link href="style.css?v=${v}"><p class="stamp">${at}</p><div id="today">${at}</div><p>${text}</p>`;
  assert.equal(contentHash(page('aaaaaaaa', '1월 1일', '같음')), contentHash(page('bbbbbbbb', '1월 2일', '같음')));
  assert.notEqual(contentHash(page('aaaaaaaa', '1월 1일', '같음')), contentHash(page('aaaaaaaa', '1월 1일', '다름')));
  assert.deepEqual(changedUrls({ a: 1, b: 1 }, { a: 1, b: 2, c: 1 }), ['b', 'c']);
  const body = payload('https://x.github.io/calc', 'k1', ['https://x.github.io/calc/a/', 'https://x.github.io/other/']);
  assert.deepEqual(body, { host: 'x.github.io', key: 'k1', keyLocation: 'https://x.github.io/calc/k1.txt', urlList: ['https://x.github.io/calc/a/'] });
  let ready = 0; const posts = [];
  const fetchImpl = async (u, o) => { if (o.method === 'POST') { posts.push(u); return { status: 200 }; } return ready++ ? { ok: true, text: async () => 'k1\n' } : { ok: false }; };
  const r = await submit(body, { fetchImpl, sleep: async () => {}, log: () => {} });
  assert.deepEqual(r.map(([, s]) => s), [200, 200]);
  assert.equal(posts.length, 2);
  await assert.rejects(submit(body, { fetchImpl: async () => ({ ok: false }), sleep: async () => {}, log: () => {} }), /확인 파일/);
});

test('점검: 해가 바뀐 기준, 1년 지난 확인, 끝난 기간 안내를 찾는다', async () => {
  const { stale } = await import('../site/health.mjs');
  const now = Date.parse('2027-01-26T00:00:00Z');
  const r = stale({
    now, moneyChecked: '2027-01-01', toolList: [{ slug: 't', checked: '2025-12-01' }],
    list: [{ slug: 'a', checked: '2026-12-25', body: '최저임금' }, { slug: 'b', checked: '2026-12-25', body: '넓이' }, { slug: 'c', checked: '2027-01-02', body: '세율' }, { slug: 'd', checked: '2025-12-25', body: '넓이' }],
    services: [{ items: [{ name: '가', notice: { until: '2027-01-14' } }, { name: '나', notice: { until: '2027-02-14' } }, { name: '다' }] }],
  });
  assert.deepEqual(r.map((s) => s.split(':')[0]), ['a', 'd', 't', 'hidden-money']);
  assert.match(r[3], /"가"/);
});
