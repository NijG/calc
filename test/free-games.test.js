import test from 'node:test';
import assert from 'node:assert/strict';
import { carryOver, collect, deadlineText, hideAt, merge, parseEpic, parseGamerPower, parseSteamRows, priceText, safeUntil } from '../site/free-games.mjs';
import { FREE_GAMES, freeGamesBody, isPick, liveGames } from '../site/free-games-page.mjs';

const NOW = Date.parse('2026-12-27T10:00:00Z'); // 한국 시간 12/27 19:00
const offer = (startDate, endDate, discountPercentage = 0) => ({ promotionalOffers: [{ startDate, endDate, discountSetting: { discountPercentage } }] });
const epic = (x) => ({ title: 'GAME', id: 'e1', productSlug: 'game-abc', price: { totalPrice: { originalPrice: 0 } }, promotions: { promotionalOffers: [offer('2026-12-26T16:00:00.000Z', '2026-12-27T16:00:00.000Z')] }, ...x });
const epicJson = (...elements) => ({ data: { Catalog: { searchStore: { elements } } } });
const gp = (x) => ({ id: 1, title: 'Memoria (GOG) Giveaway', worth: '$19.99', type: 'Game', status: 'Active', platforms: 'PC, GOG', published_date: '2026-12-25 09:38:18', end_date: '2026-12-28 23:59:00', description: 'Point and click.', gamerpower_url: 'https://www.gamerpower.com/memoria-gog-giveaway', ...x });

test('에픽: 지금 0원인 게임만 고르고 예고·할인·이름 없는 게임은 뺀다', () => {
  const r = parseEpic(epicJson(
    epic(),
    epic({ id: 'e2', title: 'Later', promotions: { promotionalOffers: [], upcomingPromotionalOffers: [offer('2026-12-27T16:00:00.000Z', '2026-12-28T16:00:00.000Z')] } }),
    epic({ id: 'e3', title: 'Half price', promotions: { promotionalOffers: [offer('2026-12-26T16:00:00.000Z', '2026-12-28T16:00:00.000Z', 50)] } }),
    epic({ id: 'e4', title: 'Mystery Game 12 - Holiday Sale 2026' }),
    epic({ id: 'e5', title: 'No promo', promotions: null }),
  ), NOW);
  assert.deepEqual(r.map((g) => g.title), ['GAME']);
  assert.equal(r[0].url, 'https://store.epicgames.com/ko/p/game-abc');
  assert.equal(deadlineText(r[0]), '12월 28일(월) 새벽 1시');
  assert.equal(safeUntil(r[0]), Date.parse('2026-12-27T16:00:00Z'));
});

test('에픽: 상품 주소를 모르면 무료 게임 공식 페이지로 연결한다', () => {
  const [g] = parseEpic(epicJson(epic({ productSlug: '[]', urlSlug: 'holidaysale-mysterygame11-2026' })), NOW);
  assert.equal(g.url, 'https://store.epicgames.com/ko/free-games');
});

test('GamerPower: 본편만, 끝난 것·성인물·오래된 무기한 배포는 뺀다', () => {
  const r = parseGamerPower([
    gp(), gp({ id: 2, type: 'DLC' }), gp({ id: 3, end_date: '2026-12-26 23:59:00' }), gp({ id: 4, title: 'Hentai Puzzle (Steam) Giveaway' }),
    gp({ id: 5, end_date: 'N/A', published_date: '2026-07-16 00:00:00' }), gp({ id: 6, title: 'Exit Limbo: Opening (IndieGala) Giveaway', end_date: 'N/A' }),
    gp({ id: 7, title: 'Calico (Mobile) Giveaway', platforms: 'Epic Games Store, Android, iOS' }), gp({ id: 8, platforms: 'VR' }),
  ], NOW);
  assert.deepEqual(r.map((g) => [g.title, g.store]), [['Memoria', 'gog'], ['Exit Limbo: Opening', 'indiegala'], ['Calico', 'epic']]);
  assert.equal(r[2].mobile, true);
  assert.deepEqual(parseGamerPower({ status: 0 }, NOW), []);
});

test('날짜만 아는 마감은 "무렵"으로 쓰고, 그날이 되기 전까지만 확실하다고 본다', () => {
  const [g] = parseGamerPower([gp()], NOW);
  assert.equal(deadlineText(g), '12월 28일 무렵');
  assert.equal(safeUntil(g), Date.parse('2026-12-27T15:00:00Z')); // 한국 시간 12/28 00:00
  assert.equal(hideAt(g), Date.parse('2026-12-28T15:00:00Z'));
  assert.equal(deadlineText({}), null);
});

test('마감 시각을 한국식으로 읽는다', () => {
  const at = (iso) => deadlineText({ endsAt: Date.parse(iso) });
  assert.equal(at('2026-12-31T15:00:00Z'), '1월 1일(금) 밤 12시');
  assert.equal(at('2026-12-28T03:00:00Z'), '12월 28일(월) 낮 12시');
  assert.equal(at('2026-12-28T09:30:00Z'), '12월 28일(월) 오후 6시 30분');
  assert.equal(at('2026-12-28T14:59:00Z'), '12월 28일(월) 밤 11시 59분');
});

test('스팀 검색 결과에서 할인율, 정가, 평가를 읽는다', () => {
  const html = `<!-- List --> <a href="https://store.steampowered.com/app/10/X/" data-ds-appid="10"><span class="title">A &amp; B</span>
    <span class="search_review_summary positive" data-tooltip-html="대체로 긍정적&lt;br&gt;이 게임에 대한 사용자 평가 19,692개 중 73%가 긍정적입니다."></span>
    <div class="discount_block" data-discount="100"><div class="discount_original_price">₩ 32,000</div></div></a>`;
  assert.deepEqual(parseSteamRows(html), [{ appid: 10, title: 'A & B', discount: 100, original: 32000, review: { label: '대체로 긍정적', count: 19692, pct: 73 } }]);
  assert.deepEqual(parseSteamRows(''), []);
});

test('같은 게임은 하나로 합치고 정확한 마감 시각을 남긴다', () => {
  const [e] = parseEpic(epicJson(epic({ title: 'UNBEATABLE' })), NOW);
  const [g] = parseGamerPower([gp({ title: 'UNBEATABLE (Epic Games) Giveaway', platforms: 'PC, Epic Games Store', worth: '$27.99' })], NOW);
  const r = merge([e], [g]);
  assert.equal(r.length, 1);
  assert.equal(r[0].usd, 27.99);
  assert.equal(r[0].endsDate, null);
  assert.equal(deadlineText(r[0]), '12월 28일(월) 새벽 1시');
});

test('출처 하나가 막혀도 나머지로 만들고, 막힌 출처는 지난 자료에서 이어받는다', async () => {
  const fetchImpl = async (u) => {
    if (u.includes('epicgames')) return new Response('down', { status: 503 });
    if (u.includes('gamerpower')) return new Response(JSON.stringify([gp()]));
    if (u.includes('storesearch')) return new Response(JSON.stringify({ items: [] }));
    return new Response(JSON.stringify({ results_html: '' }));
  };
  const fresh = await collect({ fetchImpl, now: NOW });
  assert.deepEqual(fresh.sources, { epic: false, gamerpower: true, steam: true });
  const old = parseEpic(epicJson(epic(), epic({ id: 'x', title: 'Ended', promotions: { promotionalOffers: [offer('2026-12-26T16:00:00.000Z', '2026-12-27T10:30:00.000Z')] } })), NOW);
  const data = carryOver(fresh, { games: [...old, { title: 'Gone', store: 'gog', via: 'gamerpower', url: '' }] }, NOW + 3600e3);
  assert.deepEqual(data.games.map((g) => g.title), ['GAME', 'Memoria']);
});

test('페이지: 끝난 게임과 모르는 주소는 빼고, 글자를 안전하게 넣고, 출처를 밝힌다', () => {
  const base = { store: 'epic', via: 'epic', endsAt: NOW + 3600e3, krw: 29800, url: 'https://store.epicgames.com/ko/p/a' };
  const data = { updated: NOW, games: [
    { ...base, title: '<b>A</b>', review: { pct: 93, count: 8085 }, korean: false, genres: ['어드벤처'] },
    { ...base, title: 'Ended', endsAt: NOW - 1 }, { ...base, title: 'Bad link', url: 'https://evil.example/x' }, { ...base, title: 'Script', url: 'javascript:alert(1)' },
  ] };
  assert.equal(liveGames(data, NOW).length, 1);
  const html = freeGamesBody(data, NOW);
  assert.match(html, /&lt;b&gt;A&lt;\/b&gt;/);
  assert.match(html, /<s>29,800원<\/s>/);
  assert.match(html, /한국어 없음 · 스팀 평가 93% 긍정\(8,085개\)/);
  assert.match(html, /12월 27일 19:00\(한국 시간\)/);
  assert.match(html, /href="https:\/\/www\.gamerpower\.com\/"/);
  assert.match(freeGamesBody({ updated: null, games: [] }, NOW), /지금 보여 드릴 배포가 없습니다/);
  assert.equal(priceText({ usd: 19.99 }), '19.99달러');
  assert.ok(FREE_GAMES.description.length >= 50 && FREE_GAMES.description.length <= 160);
});

test('평가가 나쁜 게임은 추천 구역에 넣지 않는다', () => {
  assert.equal(isPick({ via: 'gamerpower', krw: 11000, review: { pct: 40, count: 10 } }), false);
  assert.equal(isPick({ via: 'gamerpower', krw: 11000 }), true);
  assert.equal(isPick({ via: 'gamerpower', krw: 5200, usd: 29.99 }), false);
});
