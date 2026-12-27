// 지금 무료로 받을 수 있는 게임을 모은다. 사이트 빌드(GitHub Actions)와 E:\THREAD의 브리프가 함께 쓴다.
// 사용: node site/free-games.mjs [저장할 파일]   (기본 free-games.json, git 제외)
//
// 배포하는 상점을 직접 읽고, 그 상점의 페이지로 바로 연결한다. 배포를 모아 놓은 다른 사이트는 거치지 않는다.
// - 에픽게임즈: 무료 게임 자료(PC)와 안드로이드 스토어 첫 화면 자료. 시작·마감 시각이 정확하다.
//   안드로이드 자료는 GitHub Actions의 접속을 막아서(403) 이 컴퓨터에서 읽을 때만 나온다. 우회하지 않고 페이지에 공식 링크를 둔다.
// - 스팀: 100% 할인 검색 결과와 상점 페이지. 한국 정가, 한국어 지원, 이용자 평가도 여기서 읽는다.
// - GOG: 첫 화면의 배포 칸. 마감 시각과 지원 언어가 있다.
// - itch.io: 할인 목록에서 개발자가 100% 할인으로 나눠 주는 게임. 게임 페이지에서 0원과 마감 시각을 다시 확인한다.
// 상점에서 직접 확인할 수 없는 배포는 싣지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAGE_URL = 'https://nijg.github.io/calc/free-games/';
const DAY = 86400e3;
const KST = 9 * 3600e3;
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; free-games-page/1.0)' };
const STORES = { epic: '에픽게임즈', steam: '스팀', gog: 'GOG', itch: 'itch.io' };
export const storeName = (s) => STORES[s] || s;

// 성인물·도박·코인 관련 배포는 싣지 않는다.
const BLOCKED = /hentai|nsfw|\bsex|erotic|porn|adult only|nude|casino|gambl|slot machine|betting|crypto|nft|blockchain/i;

export const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const unescape = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const won = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || null;
const dollars = (s) => (/^\s*\$/.test(s || '') ? Number(String(s).replace(/[^\d.]/g, '')) || null : null);
const kstDate = (ms) => new Date(ms + KST).toISOString().slice(0, 10);
const kstMidnight = (ymd) => Date.parse(`${ymd}T00:00:00Z`) - KST;

// 한 번에 4개씩만 요청한다.
async function eachOf(list, run) {
  const queue = list.map((x, i) => [x, i]);
  await Promise.all(Array.from({ length: 4 }, async () => { for (let next; (next = queue.shift());) await run(...next); }));
}

async function get(fetchImpl, url, as = 'json', headers = {}) {
  const r = await fetchImpl(url, { headers: { ...UA, ...headers }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return as === 'json' ? JSON.parse(await r.text()) : r.text();
}

// 상점의 영어 분류를 우리말로 바꾼다. 여기에 없는 분류는 쓰지 않는다.
const GENRE = { Action: '액션', Adventure: '어드벤처', 'Card Game': '카드', Fighting: '격투', Horror: '공포', 'Interactive Fiction': '글 읽는 게임', Platformer: '플랫포머', Puzzle: '퍼즐', Racing: '레이싱', Rhythm: '리듬', 'Role Playing': 'RPG', Shooter: '슈팅', Simulation: '시뮬레이션', Sports: '스포츠', Strategy: '전략', Survival: '생존', 'Visual Novel': '비주얼 노벨' };
const genresOf = (tags) => [...new Set(tags.map((t) => GENRE[t]).filter(Boolean))].slice(0, 3);

// ---- 에픽

const slugOk = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]*$/i.test(s);

export function parseEpic(json, now) {
  const out = [];
  for (const e of json.data.Catalog.searchStore.elements) {
    const offer = (e.promotions?.promotionalOffers || []).flatMap((p) => p.promotionalOffers)
      .find((o) => o.discountSetting?.discountPercentage === 0 && Date.parse(o.startDate) <= now && Date.parse(o.endDate) > now);
    if (!offer || /^mystery game/i.test(e.title)) continue;
    const slug = [e.productSlug, ...(e.catalogNs?.mappings || []).map((m) => m.pageSlug), ...(e.offerMappings || []).map((m) => m.pageSlug), e.urlSlug]
      .find((s) => slugOk(s) && !/^holidaysale-/.test(s));
    const original = e.price?.totalPrice?.originalPrice || 0;
    out.push({
      id: `epic:${e.id}:${offer.endDate.slice(0, 10)}`,
      title: e.title, store: 'epic', via: 'epic',
      url: slug ? `https://store.epicgames.com/ko/p/${slug}` : 'https://store.epicgames.com/ko/free-games',
      startsAt: Date.parse(offer.startDate), endsAt: Date.parse(offer.endDate), endsDate: null,
      krw: original > 0 ? original : null, usd: null,
      about: e.description && e.description !== e.title ? e.description : '',
    });
  }
  return out;
}

// 안드로이드용 에픽게임즈 스토어. 지금 받을 수 있으면 purchase에 Claim이 들어 있고, 예고는 시작 시각이 미래다.
export function parseEpicMobile(json, now) {
  if (!Array.isArray(json?.data)) throw new Error('에픽 모바일 자료 형식이 바뀌었습니다');
  const out = [];
  for (const { offerId, content: c } of json.data.filter((m) => m.type === 'freeGame').flatMap((m) => m.offers || [])) {
    const p = (c?.purchase || []).find((x) => x.purchaseType === 'Claim' && x.price?.decimalPrice === 0 && Date.parse(x.purchaseStateEffectiveDate) <= now + 10 * 60e3);
    const ends = Date.parse(p?.discount?.discountEndDate);
    if (!(ends > now) || !slugOk(c.mapping?.slug) || BLOCKED.test(c.title)) continue;
    out.push({
      id: `epicMobile:${offerId}:${new Date(ends).toISOString().slice(0, 10)}`,
      title: c.title, store: 'epic', via: 'epicMobile', mobile: true, url: `https://store.epicgames.com/ko/p/${c.mapping.slug}`,
      startsAt: now, endsAt: ends, endsDate: null, krw: won(p.discount.originalPriceDisplay), usd: null, about: '',
    });
  }
  return out;
}

// ---- GOG

const GOG_PAGE = 'https://sections.gog.com/v1/pages/2f'; // 2f = "/" (첫 화면)
const GOG_QUERY = 'locale=en-US&countryCode=KR&currencyCode=USD';

export function parseGogGiveaway(section, now) {
  const { endDate, product: p } = section?.properties || {};
  const ends = Date.parse(endDate);
  if (!p?.title || !(ends > now) || BLOCKED.test(p.title)) return null;
  return {
    id: `gog:${p.id}:${new Date(ends).toISOString().slice(0, 10)}`, gogId: p.id,
    // 받는 단추는 GOG 첫 화면의 배포 칸에만 있다. 게임 페이지에서는 유료 구매 단추가 나온다.
    title: p.title, store: 'gog', via: 'gog', url: 'https://www.gog.com/en/#giveaway',
    startsAt: now, endsAt: ends, endsDate: null, krw: null, usd: Number(p.price?.baseMoney?.amount) || null, about: '',
    genres: genresOf((p.tags || []).map((t) => t.name)), modes: (p.features || []).some((f) => f.slug === 'single') ? ['1인용'] : [],
    rating: p.reviewsCount ? { value: p.reviewsRating / 10, count: p.reviewsCount } : null, // GOG 평점은 50점 만점으로 온다.
  };
}

async function gogFree(fetchImpl, now) {
  const page = await get(fetchImpl, `${GOG_PAGE}?${GOG_QUERY}`);
  if (!Array.isArray(page.sections)) throw new Error('GOG 첫 화면 자료 형식이 바뀌었습니다');
  const out = [];
  for (const s of page.sections.filter((x) => x.sectionType === 'GIVEAWAY_SECTION')) {
    const g = parseGogGiveaway(await get(fetchImpl, `${GOG_PAGE}/sections/${s.sectionId}?${GOG_QUERY}`), now);
    if (!g) continue;
    const { gogId, ...game } = g;
    const d = await get(fetchImpl, `https://api.gog.com/v2/games/${gogId}?locale=en-US`).catch(() => null);
    const langs = (d?._embedded?.localizations || []).filter((l) => l._embedded?.localizationScope?.type === 'text').map((l) => l._embedded.language?.code);
    out.push({ ...game, korean: langs.length ? langs.includes('ko') : null, about: unescape(String(d?.description || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 600) });
  }
  return out;
}

// ---- itch.io

const ITCH = { pages: 8, check: 24, gapMs: 700, show: 10, perMaker: 2, minUsd: 2, minRating: 4.2, minVotes: 20, maxDays: 45 };
const ITCH_OS = { Windows: '윈도우', macOS: '맥', Linux: '리눅스', Android: '안드로이드', HTML5: '웹 브라우저' };

// 할인 목록(RSS)에서 전액 할인만 고른다. 몇 년씩 계속되는 할인은 원래 무료인 게임으로 보고 뺀다.
export function parseItchSales(xml, now) {
  return String(xml).split('<item>').slice(1).map((x) => {
    const tag = (t) => unescape(x.match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1]).trim();
    return { title: tag('plainTitle'), url: tag('link'), off: Number(tag('discountpercent')), usd: dollars(tag('fullPrice')), endsAt: Date.parse(tag('saleends')) };
  }).filter((g) => g.off === 100 && g.usd >= ITCH.minUsd && g.endsAt > now && g.endsAt < now + ITCH.maxDays * DAY
    && /^https:\/\/[\w-]+\.itch\.io\/[\w-]+$/.test(g.url) && !BLOCKED.test(g.title) && !/soundtrack|\bost\b|\bdemo\b|prologue|alpha|asset|artbook/i.test(g.title));
}

// 게임 페이지에서 지금 0원인지, 계정에 남는 배포인지("Download or claim"), 평점은 어떤지 확인한다.
export function parseItchPage(html, g, now) {
  let p = null;
  for (const [, j] of String(html).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { const o = JSON.parse(j); if (o['@type'] === 'Product') p = o; } catch { /* 다음 자료를 본다 */ }
  }
  const row = (name) => [...(html.match(new RegExp(`<tr><td>${name}</td>[\\s\\S]*?</tr>`))?.[0] || '').matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((m) => unescape(m[1]));
  const ends = Date.parse(p?.offers?.priceValidUntil);
  const rating = { value: Number(p?.aggregateRating?.ratingValue), count: Number(p?.aggregateRating?.ratingCount) };
  const tags = [...row('Genre'), ...row('Tags')];
  const status = row('Status')[0];
  if (Number(p?.offers?.price) !== 0 || !(ends > now) || !/Download or claim/.test(html)) return null;
  if (!(rating.value >= ITCH.minRating && rating.count >= ITCH.minVotes)) return null;
  if ((status && status !== 'Released') || tags.some((t) => BLOCKED.test(t) || /^(adult|eroge|nsfw|18\+)$/i.test(t))) return null;
  const langs = row('Languages');
  return {
    id: `itch:${new URL(g.url).host.split('.')[0]}${new URL(g.url).pathname}:${new Date(ends).toISOString().slice(0, 10)}`,
    title: g.title, store: 'itch', via: 'itch', url: g.url, startsAt: now, endsAt: ends, endsDate: null, krw: null, usd: g.usd,
    korean: langs.length ? langs.includes('Korean') : null, rating,
    genres: genresOf(tags),
    os: row('Platforms').map((o) => ITCH_OS[o]).filter(Boolean),
    about: unescape(p.description || ''),
  };
}

async function itchFree(fetchImpl, now, log, sleep) {
  // 빠르게 여러 번 읽으면 itch.io가 거절한다(429). 하나씩 간격을 두고 읽고, 거절당하면 쉬었다가 한 번만 다시 읽는다.
  const read = async (url) => {
    await sleep(ITCH.gapMs);
    return get(fetchImpl, url, 'text').catch(async (e) => {
      if (!/ 429$/.test(e.message)) throw e;
      await sleep(6000);
      return get(fetchImpl, url, 'text');
    });
  };
  const pages = [], errors = [];
  for (let n = 1; n <= ITCH.pages; n++) {
    try { pages[n] = parseItchSales(await read(`https://itch.io/games/on-sale.xml?page=${n}`), now); } catch (e) { errors.push(e); }
    if (errors.length > 2) throw errors[0];
  }
  // 목록은 인기순이다. 앞쪽부터 정해진 수만큼만 게임 페이지를 연다.
  const rows = [...new Map(pages.flat().filter(Boolean).map((g) => [g.url, g])).values()].slice(0, ITCH.check);
  const found = [];
  for (const g of rows) {
    try { found.push(parseItchPage(await read(g.url), g, now)); } catch (e) { log(`${g.title}: itch.io 페이지를 읽지 못함 (${e.message})`); }
  }
  const maker = (g) => new URL(g.url).host;
  return found.filter(Boolean).sort((a, b) => b.rating.count - a.rating.count)
    .filter((g, i, all) => all.slice(0, i).filter((x) => maker(x) === maker(g)).length < ITCH.perMaker).slice(0, ITCH.show);
}

// ---- 스팀

export function parseSteamRows(html) {
  return String(html || '').split(/<a href="/).slice(1).map((row) => ({
    appid: Number(row.match(/data-ds-appid="(\d+)"/)?.[1]) || null,
    title: unescape(row.match(/<span class="title">([^<]*)<\/span>/)?.[1]).trim(),
    discount: Number(row.match(/data-discount="(\d+)"/)?.[1] || 0),
    original: Number(String(row.match(/discount_original_price">([^<]*)</)?.[1] || '').replace(/[^\d]/g, '')) || null,
    review: (() => {
      const tip = unescape(row.match(/search_review_summary[^>]*data-tooltip-html="([^"]*)"/)?.[1]);
      const m = tip.match(/([\d,]+)개 중 (\d+)%/);
      return m ? { label: tip.split('<br>')[0], count: Number(m[1].replace(/,/g, '')), pct: Number(m[2]) } : null;
    })(),
  })).filter((r) => r.appid && r.title);
}

const steamSearch = (q) => `https://store.steampowered.com/search/results/?query&start=0&count=25&infinite=1&cc=kr&l=koreana&category1=998&${q}`;

// 상점 페이지에 적힌 할인 종료일. 날짜만 읽는다.
export function steamEndDate(html, now) {
  const text = html.match(/game_purchase_discount_(?:countdown|quantity)[^>]*>([^<]*)/)?.[1] || '';
  const m = text.match(/(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/);
  if (!m) return null;
  const ymd = (y) => `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const today = kstDate(now), year = Number(m[1] || today.slice(0, 4));
  return !m[1] && ymd(year) < today ? ymd(year + 1) : ymd(year);
}

async function steamFree(fetchImpl, now) {
  const j = await get(fetchImpl, steamSearch('maxprice=free&specials=1'));
  const rows = parseSteamRows(j.results_html).filter((r) => r.discount === 100);
  return Promise.all(rows.map(async (r) => {
    const url = `https://store.steampowered.com/app/${r.appid}/`;
    const html = await get(fetchImpl, `${url}?cc=kr&l=koreana`, 'text', { cookie: 'birthtime=0; lastagecheckage=1-0-1990; wants_mature_content=1' }).catch(() => '');
    return { id: `steam:${r.appid}:${kstDate(now).slice(0, 7)}`, title: r.title, store: 'steam', via: 'steam', steamId: r.appid, url, startsAt: now, endsAt: null, endsDate: steamEndDate(html, now), krw: r.original, usd: null, about: '' };
  }));
}

// 이름이 정확히 같은 스팀 게임이 있으면 장르, 이용자 평가와 받는 상점이 알려 주지 않은 정가·한국어 지원을 붙인다.
// itch.io의 작은 게임은 이름만 같은 다른 게임일 수 있어서 제외한다.
async function enrich(fetchImpl, g) {
  if (g.via === 'itch') return g;
  let id = g.steamId;
  if (!id) {
    const s = await get(fetchImpl, `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(g.title)}&l=english&cc=KR`);
    id = (s.items || []).find((i) => i.type === 'app' && norm(i.name) === norm(g.title))?.id;
    if (!id) return g;
  }
  const d = (await get(fetchImpl, `https://store.steampowered.com/api/appdetails?appids=${id}&l=koreana&cc=KR`))[id]?.data;
  if (!d || d.type !== 'game') return g;
  const cats = new Set((d.categories || []).map((c) => c.id));
  const rows = await get(fetchImpl, steamSearch(`term=${encodeURIComponent(d.name)}`)).then((j) => parseSteamRows(j.results_html)).catch(() => []);
  return {
    ...g, steamId: id,
    titleKo: /[가-힣]/.test(d.name) && norm(d.name) !== norm(g.title) ? d.name : null,
    krw: g.krw ?? (g.usd || !d.price_overview ? null : Math.round(d.price_overview.initial / 100)),
    // 휴대폰판은 지원 언어가 PC판과 다를 수 있으므로 스팀 자료로 판단하지 않는다.
    korean: g.korean ?? (g.mobile ? null : /한국어/.test(d.supported_languages || '')),
    genres: (d.genres || []).map((x) => x.description).filter((x) => !/무료|앞서 해보기/.test(x)).slice(0, 3),
    modes: [cats.has(2) && '1인용', (cats.has(9) || cats.has(38) || cats.has(39)) && '협동', (cats.has(1) || cats.has(36) || cats.has(49)) && '여러 명'].filter(Boolean),
    adult: Number(d.required_age) >= 18,
    review: rows.find((r) => r.appid === id)?.review || null,
    aboutKo: unescape(d.short_description || ''),
  };
}

// ---- 모으기

// 같은 게임이 여러 자료에 있으면 먼저 오는 목록의 것을 남긴다.
export function merge(...lists) {
  const seen = new Map();
  for (const g of lists.flat()) {
    const key = `${norm(g.title)}|${g.store}|${g.mobile ? 'm' : ''}`;
    if (!seen.has(key)) seen.set(key, g);
  }
  return [...seen.values()];
}

// 글이나 화면에서 "아직 받을 수 있다"고 말해도 되는 마지막 시각.
// 날짜만 아는 배포는 시간대를 모르므로, 그날이 시작되기 전까지만 확실하다고 본다.
export const safeUntil = (g) => g.endsAt ?? (g.endsDate ? kstMidnight(g.endsDate) : null);
// 목록에서 빼는 시각. 날짜만 아는 배포는 그날까지는 보여 준다.
export const hideAt = (g) => g.endsAt ?? (g.endsDate ? kstMidnight(g.endsDate) + DAY : null);

const WEEK = '일월화수목금토';
export function deadlineText(g) {
  if (g.endsAt) {
    const d = new Date(g.endsAt + KST);
    const [h, m] = [d.getUTCHours(), d.getUTCMinutes()];
    const part = h === 0 ? '밤 12시' : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : h < 21 ? `오후 ${h - 12}시` : `밤 ${h - 12}시`;
    return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${WEEK[d.getUTCDay()]}) ${part}${m ? ` ${m}분` : ''}`;
  }
  if (g.endsDate) { const [, m, d] = g.endsDate.split('-').map(Number); return `${m}월 ${d}일 무렵`; }
  return null;
}
export const priceText = (g) => (g.krw ? `${g.krw.toLocaleString('ko-KR')}원` : g.usd ? `${g.usd}달러` : null);

// 에픽 공식 배포를 먼저, 그다음은 비싼 순서, itch.io의 작은 게임은 마지막에 평점을 준 사람이 많은 순서.
const ORDER = { epic: 0, epicMobile: 1, itch: 3 };
const rank = (g) => ORDER[g.via] ?? 2;
const worth = (g) => g.krw || (g.usd || 0) * 1400;
export const sortGames = (list) => [...list].sort((a, b) =>
  rank(a) - rank(b) || (rank(a) === 0 ? a.endsAt - b.endsAt : rank(a) === 3 ? (b.rating?.count || 0) - (a.rating?.count || 0) : worth(b) - worth(a)));

// skip: 읽지 않을 출처. itch.io는 천천히 읽어서 30초쯤 걸린다.
export async function collect({ skip = [], fetchImpl = fetch, now = Date.now(), log = () => {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const sources = {};
  const from = async (name, run) => {
    if (skip.includes(name)) return [];
    try { const r = await run(); sources[name] = true; return r; }
    catch (e) { sources[name] = false; log(`${name} 읽기 실패: ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ''}`); return []; }
  };
  const lists = await Promise.all([
    from('epic', async () => parseEpic(await get(fetchImpl, 'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=ko&country=KR&allowCountries=KR'), now)),
    from('epicMobile', async () => parseEpicMobile(await get(fetchImpl, 'https://egs-platform-service.store.epicgames.com/api/v2/public/discover/home?count=10&country=KR&locale=ko&platform=android&start=0&store=EGS'), now)),
    from('steam', () => steamFree(fetchImpl, now)),
    from('gog', () => gogFree(fetchImpl, now)),
    from('itch', () => itchFree(fetchImpl, now, log, sleep)),
  ]);
  const games = merge(...lists);
  await eachOf(games, async (g, i) => {
    try { games[i] = await enrich(fetchImpl, g); } catch (e) { log(`${g.title}: 스팀 정보 없음 (${e.message})`); }
  });
  return { updated: now, sources, games: sortGames(games.filter((g) => !BLOCKED.test(`${g.title} ${g.aboutKo || ''}`))) };
}

// 수집에 실패한 출처의 게임은 지난번에 공개한 자료에서 이어받고, 끝난 것은 뺀다.
export function carryOver(fresh, prev, now = Date.now()) {
  const kept = (prev?.games || []).filter((g) => fresh.sources[g.via] === false && (hideAt(g) == null || hideAt(g) > now));
  return { ...fresh, games: sortGames(merge(fresh.games, kept)) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.resolve(process.argv[2] || 'free-games.json');
  let data = await collect({ log: (m) => console.log(m) });
  if (Object.values(data.sources).includes(false)) {
    const prev = await get(fetch, `${PAGE_URL}data.json`).catch(() => null);
    data = carryOver(data, prev);
  }
  // 상점 소개 문장은 글을 쓸 때 참고하는 자료이므로 공개 파일에는 넣지 않는다.
  data.games = data.games.map(({ about, aboutKo, ...g }) => g);
  fs.writeFileSync(file, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`무료 게임 ${data.games.length}개를 ${path.basename(file)}에 저장했습니다. 출처: ${Object.entries(data.sources).map(([k, ok]) => `${k} ${ok ? '정상' : '실패'}`).join(', ')}`);
}
