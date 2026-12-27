import test from 'node:test';
import assert from 'node:assert/strict';
import { carryOver, collect, deadlineText, hideAt, merge, parseEpic, parseEpicMobile, parseGogGiveaway, parseItchPage, parseItchSales, parseSteamRows, priceText, safeUntil, sortGames, steamEndDate } from '../site/free-games.mjs';
import { FREE_GAMES, freeGamesBody, isPick, liveGames, officialUrl } from '../site/free-games-page.mjs';

const NOW = Date.parse('2026-12-27T10:00:00Z'); // 한국 시간 12/27 19:00
const offer = (startDate, endDate, discountPercentage = 0) => ({ promotionalOffers: [{ startDate, endDate, discountSetting: { discountPercentage } }] });
const epic = (x) => ({ title: 'GAME', id: 'e1', productSlug: 'game-abc', price: { totalPrice: { originalPrice: 0 } }, promotions: { promotionalOffers: [offer('2026-12-26T16:00:00.000Z', '2026-12-27T16:00:00.000Z')] }, ...x });
const epicJson = (...elements) => ({ data: { Catalog: { searchStore: { elements } } } });
const mobile = (purchase, x) => ({ offerId: 'm1', content: { title: 'Calico', mapping: { slug: 'calico-android-83faf9' }, purchase, ...x } });
const claim = (from, until) => ({ purchaseType: 'Claim', price: { decimalPrice: 0 }, purchaseStateEffectiveDate: from, discount: { originalPriceDisplay: '₩5,100', discountEndDate: until } });
const mobileJson = (...offers) => ({ data: [{ type: 'featured', offers: [mobile([claim('2026-12-27T09:00:00Z', '2026-12-31T16:00:00Z')], { title: 'Not a giveaway' })] }, { type: 'freeGame', offers }] });
const gog = (x) => ({ properties: { endDate: '2026-12-28T16:00:59.000+02:00', product: { id: '1207659803', title: 'Memoria', slug: 'memoria', reviewsRating: 44, reviewsCount: 462, tags: [{ name: 'Adventure' }, { name: 'Classic' }, { name: 'Puzzle' }], features: [{ slug: 'single' }], price: { baseMoney: { amount: '19.99' }, final: '$1.99' }, ...x } } });
const sale = (x) => { const v = { title: 'Lost &amp; Found', off: 100, full: '$4.99', ends: 'Tue, 05 Jan 2027 18:00:00 GMT', link: 'https://dev-one.itch.io/lost-found', ...x }; return `<item><title>t</title><plainTitle>${v.title}</plainTitle><discountpercent>${v.off}</discountpercent><fullPrice>${v.full}</fullPrice><saleends>${v.ends}</saleends><link>${v.link}</link></item>`; };
const row = (name, ...v) => `<tr><td>${name}</td><td>${v.map((t) => `<a href="#">${t}</a>`).join(', ')}</td></tr>`;
const itchPage = ({ price = '0.00', until = '2027-01-05T18:00:00Z', rating = '4.5', count = 24, claimText = 'Download or claim', rows = '' } = {}) =>
  `<script type="application/ld+json">{"@type":"BreadcrumbList"}</script><script type="application/ld+json">${JSON.stringify({ '@type': 'Product', description: 'A short horror game.', offers: { price, priceValidUntil: until }, aggregateRating: { ratingValue: rating, ratingCount: count } })}</script><a>${claimText}</a><table>${row('Platforms', 'Windows', 'macOS')}${row('Genre', 'Adventure')}${row('Tags', 'Horror', '3D')}${rows}</table>`;
const [itchRow] = parseItchSales(sale(), NOW);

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

test('에픽 모바일: 지금 받을 수 있는 게임만 고르고 예고는 뺀다', () => {
  const now = claim('2026-12-27T09:59:00Z', '2026-12-31T16:00:00Z');
  const r = parseEpicMobile(mobileJson(mobile([now]), mobile([{ purchaseType: 'Purchase', price: { decimalPrice: 5100 } }, claim('2026-12-31T16:00:00Z', '2027-01-07T16:00:00Z')], { title: 'Next week' }), mobile([claim('2026-12-20T00:00:00Z', '2026-12-27T09:00:00Z')], { title: 'Ended' })), NOW);
  assert.deepEqual(r.map((g) => [g.title, g.url, g.krw, g.mobile]), [['Calico', 'https://store.epicgames.com/ko/p/calico-android-83faf9', 5100, true]]);
  assert.equal(deadlineText(r[0]), '1월 1일(금) 새벽 1시');
  assert.throws(() => parseEpicMobile({ errorCode: 'x' }, NOW));
});

test('GOG: 첫 화면의 배포 칸에서 마감 시각과 정가를 읽고, 받는 단추가 있는 곳으로 연결한다', () => {
  const g = parseGogGiveaway(gog(), NOW);
  assert.equal(deadlineText(g), '12월 28일(월) 밤 11시');
  assert.equal(priceText(g), '19.99달러'); // 90% 할인가(1.99달러)가 아니라 정가
  assert.equal(g.url, 'https://www.gog.com/en/#giveaway');
  assert.deepEqual([g.genres, g.modes, g.rating], [['어드벤처', '퍼즐'], ['1인용'], { value: 4.4, count: 462 }]);
  assert.equal(parseGogGiveaway(gog(), NOW + 2 * 864e5), null);
  assert.equal(parseGogGiveaway({ properties: {} }, NOW), null);
});

test('itch.io 할인 목록: 기간이 정해진 100% 할인만 고른다', () => {
  assert.equal(itchRow.title, 'Lost & Found');
  assert.equal(itchRow.usd, 4.99);
  const skip = [{ off: 50 }, { full: '$1.00' }, { full: '$0.00' }, { full: '4.99€' }, { ends: 'Thu, 28 Jun 2306 11:05:00 GMT' }, { ends: 'Sat, 26 Dec 2026 11:05:00 GMT' }, { title: 'Hentai Puzzle' }, { title: 'Lost Soundtrack' }, { link: 'https://evil.example/x' }];
  for (const x of skip) assert.equal(parseItchSales(sale(x), NOW).length, 0, JSON.stringify(x));
  assert.deepEqual(parseItchSales('', NOW), []);
});

test('itch.io 게임 페이지: 0원, 계정에 남는 배포, 평점을 확인한 것만 싣는다', () => {
  const g = parseItchPage(itchPage({ rows: row('Status', 'Released') + row('Languages', 'English', 'Korean') }), itchRow, NOW);
  assert.equal(g.id, 'itch:dev-one/lost-found:2027-01-05');
  assert.deepEqual([g.korean, g.genres, g.os, g.rating], [true, ['어드벤처', '공포'], ['윈도우', '맥'], { value: 4.5, count: 24 }]);
  assert.equal(parseItchPage(itchPage(), itchRow, NOW).korean, null); // 언어를 적지 않은 게임은 모른다고 둔다
  const skip = [{ price: '4.99' }, { until: '2026-12-27T09:00:00Z' }, { rating: '3.9' }, { count: 3 }, { claimText: 'Buy Now' }, { rows: row('Status', 'In development') }];
  for (const x of skip) assert.equal(parseItchPage(itchPage(x), itchRow, NOW), null, JSON.stringify(x));
  assert.equal(parseItchPage(itchPage().replace('>Horror<', '>Adult<'), itchRow, NOW), null);
  assert.equal(parseItchPage('<html>', itchRow, NOW), null);
});

test('날짜만 아는 마감은 "무렵"으로 쓰고, 그날이 되기 전까지만 확실하다고 본다', () => {
  const g = { endsAt: null, endsDate: steamEndDate('<p class="game_purchase_discount_countdown">특별 할인! 종료일: 2026년 12월 28일</p>', NOW) };
  assert.equal(deadlineText(g), '12월 28일 무렵');
  assert.equal(safeUntil(g), Date.parse('2026-12-27T15:00:00Z')); // 한국 시간 12/28 00:00
  assert.equal(hideAt(g), Date.parse('2026-12-28T15:00:00Z'));
  assert.equal(deadlineText({}), null);
  assert.equal(steamEndDate('<p class="game_purchase_discount_quantity ">1월 5일 오전 3:00 전에 받으면 계속 소장할 수 있습니다.</p>', NOW), '2027-01-05');
  assert.equal(steamEndDate('<html>', NOW), null);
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

test('같은 게임은 먼저 온 것 하나만 남기고, 휴대폰판은 따로 둔다', () => {
  const r = merge([{ title: 'UNBEATABLE', store: 'epic', id: 1 }], [{ title: 'Unbeatable!', store: 'epic', id: 2 }, { title: 'UNBEATABLE', store: 'epic', mobile: true, id: 3 }]);
  assert.deepEqual(r.map((g) => g.id), [1, 3]);
});

test('에픽을 먼저, itch.io의 작은 게임을 마지막에 놓는다', () => {
  const r = sortGames([{ id: 'i1', via: 'itch', usd: 60, rating: { count: 30 } }, { id: 'i2', via: 'itch', usd: 2, rating: { count: 90 } }, { id: 'g', via: 'gog', usd: 19.99 }, { id: 'm', via: 'epicMobile', krw: 5100 }, { id: 's', via: 'steam', krw: 32000 }, { id: 'e', via: 'epic', endsAt: 1 }]);
  assert.deepEqual(r.map((g) => g.id), ['e', 'm', 's', 'g', 'i2', 'i1']);
});

const ok = (x) => new Response(typeof x === 'string' ? x : JSON.stringify(x));
const stores = (u) => {
  if (u.includes('freeGamesPromotions')) return new Response('down', { status: 503 });
  if (u.includes('platform=android')) return ok(mobileJson(mobile([claim('2026-12-27T09:00:00Z', '2026-12-31T16:00:00Z')])));
  if (u.includes('/sections/s1')) return ok(gog());
  if (u.includes('sections.gog.com')) return ok({ sections: [{ sectionId: 's0', sectionType: 'PRODUCTS_SECTION' }, { sectionId: 's1', sectionType: 'GIVEAWAY_SECTION' }] });
  if (u.includes('api.gog.com')) return ok({ description: '<b>Point</b> and click.', _embedded: { localizations: [{ _embedded: { language: { code: 'en' }, localizationScope: { type: 'text' } } }, { _embedded: { language: { code: 'ko' }, localizationScope: { type: 'audio' } } }] } });
  if (u.endsWith('on-sale.xml?page=1')) return ok([1, 2, 3].map((n) => sale({ title: `Small ${n}`, link: `https://dev-one.itch.io/small-${n}` })).join(''));
  if (u.includes('on-sale.xml')) return ok('');
  if (u.includes('dev-one.itch.io')) return ok(itchPage());
  // 이름이 같은 스팀 게임이 있는 경우
  if (u.includes('storesearch')) return ok({ items: [{ type: 'app', id: 7, name: new URL(u).searchParams.get('term') }] });
  if (u.includes('appdetails')) return ok({ 7: { data: { type: 'game', name: 'X', supported_languages: '한국어', price_overview: { initial: 1100000 }, genres: [{ description: '어드벤처' }] } } });
  return ok({ results_html: '' });
};

test('상점 하나가 막혀도 나머지로 만들고, 막힌 상점만 지난 자료에서 이어받는다', async () => {
  const fresh = await collect({ fetchImpl: async (u) => stores(u), now: NOW, sleep: async () => {} });
  assert.deepEqual(fresh.sources, { epic: false, epicMobile: true, steam: true, gog: true, itch: true });
  assert.deepEqual(fresh.games.map((g) => g.title), ['Calico', 'Memoria', 'Small 1', 'Small 2']); // 한 개발자는 2개까지
  const [calico, memoria, small] = fresh.games;
  assert.deepEqual([calico.krw, calico.korean], [5100, null]); // 휴대폰판의 언어는 스팀으로 판단하지 않는다
  assert.deepEqual([memoria.krw, memoria.usd, memoria.korean], [null, 19.99, false]); // 받는 상점의 정가와 언어가 먼저다
  assert.equal(small.steamId, undefined);
  const quick = await collect({ skip: ['itch'], fetchImpl: async (u) => { assert.ok(!u.includes('itch.io')); return stores(u); }, now: NOW });
  assert.deepEqual([quick.sources.itch, quick.games.length], [undefined, 2]);
  const old = parseEpic(epicJson(epic(), epic({ id: 'x', title: 'Ended', promotions: { promotionalOffers: [offer('2026-12-26T16:00:00.000Z', '2026-12-27T10:30:00.000Z')] } })), NOW);
  const data = carryOver(fresh, { games: [...old, { title: 'From a list site', store: 'gog', via: 'gamerpower', url: 'https://www.gamerpower.com/x' }] }, NOW + 3600e3);
  assert.deepEqual(data.games.map((g) => g.title), ['GAME', 'Calico', 'Memoria', 'Small 1', 'Small 2']);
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
  assert.match(html, />에픽게임즈에서 받기<\/a>/);
  for (const [, u] of html.matchAll(/class="button[^"]*" href="([^"]+)"/g)) assert.ok(officialUrl(u), u);
  assert.match(freeGamesBody({ updated: null, games: [] }, NOW), /지금 보여 드릴 배포가 없습니다/);
  assert.equal(priceText({ usd: 19.99 }), '19.99달러');
  assert.ok(FREE_GAMES.description.length >= 50 && FREE_GAMES.description.length <= 160);
});

test('추천 구역: 평가가 나쁜 게임과 가격을 믿기 어려운 itch.io 게임은 넣지 않는다', () => {
  assert.equal(isPick({ via: 'steam', krw: 11000, review: { pct: 40, count: 10 } }), false);
  assert.equal(isPick({ via: 'steam', krw: 11000 }), true);
  assert.equal(isPick({ via: 'steam', krw: 5200, usd: 29.99 }), false);
  assert.equal(isPick({ via: 'epicMobile', krw: 5100 }), true);
  assert.equal(isPick({ via: 'gog', usd: 19.99, rating: { value: 2.1, count: 50 } }), false);
  assert.equal(isPick({ via: 'itch', usd: 60, rating: { value: 5, count: 200 } }), false);
});

test('공식 상점 주소만 연결한다', () => {
  for (const u of ['https://store.epicgames.com/ko/p/a', 'https://store.steampowered.com/app/1/', 'https://www.gog.com/en/#giveaway', 'https://dev-one.itch.io/a']) assert.ok(officialUrl(u), u);
  for (const u of ['https://www.gamerpower.com/x', 'https://itch.io.evil.example/a', 'http://dev.itch.io/a', 'https://a.b.itch.io/x', 'javascript:alert(1)', '']) assert.equal(officialUrl(u), false, u);
});
