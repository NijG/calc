// 지금 무료로 받을 수 있는 게임을 모은다. 사이트 빌드(GitHub Actions)와 E:\THREAD의 브리프가 함께 쓴다.
// 사용: node site/free-games.mjs [저장할 파일]   (기본 free-games.json, git 제외)
//
// 출처
// - 에픽게임즈 스토어 무료 게임 자료: 시작·마감 시각이 정확하다.
// - GamerPower API(https://www.gamerpower.com/api-read): 무료, 출처 링크 표시가 조건이다. 마감은 날짜만 있고 시간대가 없다.
// - 스팀 상점: 100% 할인 목록과 한국 정가, 한국어 지원, 이용자 평가.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAGE_URL = 'https://nijg.github.io/calc/free-games/';
const DAY = 86400e3;
const KST = 9 * 3600e3;
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; free-games-page/1.0)' };
const STORES = { epic: '에픽게임즈', steam: '스팀', gog: 'GOG', itch: 'itch.io', indiegala: '인디갈라', stove: '스토브', other: '기타' };
export const storeName = (s) => STORES[s] || STORES.other;

// 성인물·도박·코인 관련 배포는 싣지 않는다.
const BLOCKED = /hentai|nsfw|\bsex|erotic|porn|adult only|nude|casino|gambl|slot machine|betting|crypto|nft|blockchain/i;

export const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const kstDate = (ms) => new Date(ms + KST).toISOString().slice(0, 10);
const kstMidnight = (ymd) => Date.parse(`${ymd}T00:00:00Z`) - KST;

async function get(fetchImpl, url, as = 'json') {
  const r = await fetchImpl(url, { headers: UA, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return as === 'json' ? JSON.parse(await r.text()) : r.text();
}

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

// ---- GamerPower

const GP_STORE = [[/epic/i, 'epic'], [/steam/i, 'steam'], [/gog/i, 'gog'], [/itch/i, 'itch'], [/indiegala/i, 'indiegala'], [/stove/i, 'stove']];

export function parseGamerPower(list, now) {
  const out = [];
  const today = kstDate(now);
  for (const g of Array.isArray(list) ? list : []) {
    if (g.type !== 'Game' || g.status !== 'Active' || /^VR$/i.test(g.platforms)) continue;
    if (BLOCKED.test(`${g.title} ${g.description}`)) continue;
    const ends = /^\d{4}-\d{2}-\d{2}/.test(g.end_date) ? g.end_date.slice(0, 10) : null;
    if (ends && ends < today) continue;
    // 마감이 적히지 않은 오래된 배포는 이미 끝났거나 수량이 떨어진 경우가 많다.
    if (!ends && now - Date.parse(`${g.published_date.slice(0, 10)}T00:00:00Z`) > 60 * DAY) continue;
    const label = g.title.match(/\(([^)]*)\)\s*(?:Steam\s+)?(?:Key\s+)?Giveaway\s*$/i)?.[1] || '';
    const store = GP_STORE.find(([re]) => re.test(label))?.[1] || GP_STORE.find(([re]) => re.test(g.platforms))?.[1] || 'other';
    const usd = Number(String(g.worth).replace(/[^\d.]/g, '')) || null;
    out.push({
      id: `gp:${g.id}`,
      title: g.title.replace(/\s*(\([^)]*\))?\s*(Steam\s+)?(Key\s+)?Giveaway\s*$/i, '').trim(),
      store, via: 'gamerpower', mobile: /android|ios/i.test(g.platforms) && !/\bPC\b/.test(g.platforms),
      url: g.gamerpower_url,
      startsAt: Date.parse(`${g.published_date.slice(0, 10)}T00:00:00Z`), endsAt: null, endsDate: ends,
      krw: null, usd, about: g.description || '',
    });
  }
  return out;
}

// ---- 스팀

const unescape = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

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

async function steamFree(fetchImpl, now) {
  const j = await get(fetchImpl, steamSearch('maxprice=free&specials=1'));
  return parseSteamRows(j.results_html).filter((r) => r.discount === 100).map((r) => ({
    id: `steam:${r.appid}:${kstDate(now).slice(0, 7)}`, title: r.title, store: 'steam', via: 'steam', steamId: r.appid,
    url: `https://store.steampowered.com/app/${r.appid}/`, startsAt: now, endsAt: null, endsDate: null, krw: r.original, usd: null, about: '',
  }));
}

// 이름이 정확히 같은 스팀 게임이 있으면 한국 정가, 한국어 지원, 장르, 이용자 평가를 붙인다.
async function enrich(fetchImpl, g) {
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
    krw: d.price_overview ? Math.round(d.price_overview.initial / 100) : g.krw,
    korean: /한국어/.test(d.supported_languages || ''),
    genres: (d.genres || []).map((x) => x.description).filter((x) => !/무료|앞서 해보기/.test(x)).slice(0, 3),
    modes: [cats.has(2) && '1인용', (cats.has(9) || cats.has(38) || cats.has(39)) && '협동', (cats.has(1) || cats.has(36) || cats.has(49)) && '여러 명'].filter(Boolean),
    adult: Number(d.required_age) >= 18,
    review: rows.find((r) => r.appid === id)?.review || null,
    aboutKo: unescape(d.short_description || ''),
  };
}

// ---- 모으기

// 같은 게임이 여러 출처에 있으면 마감 시각이 정확한 쪽(먼저 오는 목록)을 남긴다.
export function merge(...lists) {
  const seen = new Map();
  for (const g of lists.flat()) {
    const key = `${norm(g.title)}|${g.store}|${g.mobile ? 'm' : ''}`;
    const prev = seen.get(key);
    if (!prev) seen.set(key, g);
    else seen.set(key, { ...prev, usd: prev.usd ?? g.usd, about: prev.about || g.about, endsDate: prev.endsAt ? null : prev.endsDate ?? g.endsDate });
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

// 에픽 공식 배포를 먼저, 그다음은 비싼 순서.
export const sortGames = (list) => [...list].sort((a, b) =>
  (b.via === 'epic') - (a.via === 'epic') || (a.via === 'epic' ? a.endsAt - b.endsAt : (b.krw || (b.usd || 0) * 1400) - (a.krw || (a.usd || 0) * 1400)));

export async function collect({ fetchImpl = fetch, now = Date.now(), log = () => {} } = {}) {
  const sources = {};
  const from = async (name, run) => {
    try { const r = await run(); sources[name] = true; return r; }
    catch (e) { sources[name] = false; log(`${name} 읽기 실패: ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ''}`); return []; }
  };
  const [epic, gp, steam] = await Promise.all([
    from('epic', async () => parseEpic(await get(fetchImpl, 'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=ko&country=KR&allowCountries=KR'), now)),
    from('gamerpower', async () => parseGamerPower(await get(fetchImpl, 'https://www.gamerpower.com/api/giveaways?type=game&sort-by=date'), now)),
    from('steam', () => steamFree(fetchImpl, now)),
  ]);
  const games = merge(epic, steam, gp);
  // 한 번에 4개씩만 조회한다.
  const queue = games.map((g, i) => [g, i]);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let next; (next = queue.shift());) {
      const [g, i] = next;
      try { games[i] = await enrich(fetchImpl, g); } catch (e) { log(`${g.title}: 스팀 정보 없음 (${e.message})`); }
    }
  }));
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
