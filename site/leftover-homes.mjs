// 무순위 청약(줍줍): 청약홈에 올라온 APT 잔여세대 공고 가운데 아직 접수가 끝나지 않은 것을 모은다.
// 사용: node site/leftover-homes.mjs [저장할 파일]   (기본 leftover-homes.json, git 제외)
//
// 자료: 한국부동산원 청약홈의 "APT 잔여세대" 목록과 공고 화면. 같은 자료가 공공데이터포털에
// "이용허락범위 제한 없음"으로 공개되어 있다(https://www.data.go.kr/data/15128105/fileData.do, 확인: 2027-01-01).
// 목록 2~3쪽과 접수 전인 공고 화면만 천천히 읽는다. 문의 전화번호는 개인 번호가 섞일 수 있어 옮기지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAGE_URL = 'https://nijg.github.io/calc/jupjup/';
const HOST = 'https://www.applyhome.co.kr';
const LIST = `${HOST}/ai/aia/selectAPTRemndrLttotPblancListView.do`;
const DETAIL = `${HOST}/ai/aia/selectAPTRemndrLttotPblancDetailView.do`;
const DAY = 86400e3;
const KST = 9 * 3600e3;
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; jupjup-page/1.0)', 'accept-language': 'ko' };

const unescape = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/&middot;/g, '·').replace(/&amp;/g, '&');
const text = (html) => unescape(String(html || '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const YMD = /\d{4}-\d{2}-\d{2}/g;
const cells = (tr, tag = 't[dh]') => [...tr.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => text(m[1]));

// 청약홈 접수 시간은 청약일 09:00~17:30이다 (청약홈 "청약신청방법" 이용시간, 확인: 2027-01-01).
export const opensAt = (h) => Date.parse(`${h.begin}T09:00:00Z`) - KST;
export const closesAt = (h) => Date.parse(`${h.end}T17:30:00Z`) - KST;
export const noticeUrl = (id, pb = id) => `${DETAIL}?houseManageNo=${id}&pblancNo=${pb}`;

export function parseList(html) {
  const out = [];
  for (const m of html.matchAll(/<tr data-pbno="(\d+)" data-hmno="(\d+)"[^>]*data-honm="([^"]*)"[^>]*>([\s\S]*?)<\/tr>/g)) {
    const td = cells(m[4], 'td');
    const [notice, period, announce] = [td[4], td[5], td[6]].map((s) => String(s || '').match(YMD) || []);
    if (td.length < 7 || !period.length || !notice.length) continue;
    out.push({ id: m[2], pb: m[1], region: td[0], kind: td[1], name: unescape(m[3]).trim(), notice: notice[0], begin: period[0], end: period[1] || period[0], announce: announce[0] || null, url: noticeUrl(m[2], m[1]) });
  }
  return out;
}

// 주택형 "084.9109A" → 84 (전용면적 ㎡의 정수 부분)
const size = (s) => { const m = String(s).match(/^0*(\d{2,3})\.\d+/); return m ? Number(m[1]) : null; };
const man = (s) => (/^\d{1,3}(,\d{3})+$|^\d{3,}$/.test(s) ? Number(s.replace(/,/g, '')) : null);

export function parseDetail(html) {
  const pairs = {};
  const sizes = new Set(), prices = [];
  let moveIn = text(html).match(/입주예정월 ?: ?(20\d{2})\.(\d{2})/);
  for (const [table] of html.matchAll(/<table[\s\S]*?<\/table>/g)) {
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => cells(m[1]));
    const head = rows[0] || [];
    for (const r of rows) if (r.length === 2) pairs[r[0]] ??= r[1];
    if (head[0] !== '주택형') continue;
    const at = head.findIndex((h) => /분양가|공급금액/.test(h));
    moveIn ||= rows[1]?.[head.indexOf('입주예정월')]?.match(/^(20\d{2})\.(\d{2})/);
    for (const r of rows.slice(1)) {
      const s = size(r[0]);
      if (s) sizes.add(s);
      const p = at > 0 ? man(r[at]) : null;
      if (s && p) prices.push(p);
    }
  }
  const plain = text(html);
  const when = (label) => { const m = plain.match(new RegExp(`${label} (\\d{4}-\\d{2}-\\d{2})(?: ~ (\\d{4}-\\d{2}-\\d{2}))?`)); return m ? [m[1], m[2] || m[1]] : null; };
  const contract = (pairs['계약일'] || '').match(YMD) || [];
  return {
    address: pairs['공급위치'] || null,
    units: Number(((pairs['공급규모'] || '').match(/([\d,]+)\s*세대/) || [])[1]?.replace(/,/g, '')) || null,
    sizes: [...sizes].sort((a, b) => a - b),
    priceMin: prices.length ? Math.min(...prices) : null, priceMax: prices.length ? Math.max(...prices) : null, // 만원
    special: when('특별공급'), general: when('일반공급'),
    contract: contract.length ? [contract[0], contract[1] || contract[0]] : null,
    moveIn: moveIn ? `${moveIn[1]}-${moveIn[2]}` : null,
  };
}

// 먼저 접수하는 순서. 날짜가 같으면 먼저 끝나는 것을 앞에 둔다.
export const sortHomes = (list) => [...list].sort((a, b) => a.begin.localeCompare(b.begin) || a.end.localeCompare(b.end) || a.name.localeCompare(b.name, 'ko'));
export const openHomes = (data, now) => sortHomes((data?.homes || []).filter((h) => closesAt(h) > now));

async function getText(fetchImpl, url) {
  const r = await fetchImpl(url, { headers: UA, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.text();
}

export async function collect({ fetchImpl = fetch, now = Date.now(), log = () => {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pages = 6 } = {}) {
  const found = new Map();
  const old = new Date(now + KST - 21 * DAY).toISOString().slice(0, 10);
  for (let page = 1; page <= pages; page++) {
    const rows = parseList(await getText(fetchImpl, page === 1 ? LIST : `${LIST}?pageIndex=${page}`));
    if (page === 1 && !rows.length) throw new Error('목록 형식이 바뀌었습니다');
    for (const h of rows) found.set(`${h.id}/${h.pb}`, h);
    // 목록은 공고일이 최근인 순서다. 3주보다 오래된 공고만 남으면 접수가 끝났다고 본다.
    if (!rows.length || rows.every((h) => h.notice < old)) break;
    await sleep(400);
  }
  const homes = openHomes({ homes: [...found.values()] }, now);
  for (const h of homes) {
    try { Object.assign(h, parseDetail(await getText(fetchImpl, h.url))); } catch (e) { log(`${h.name}: 공고 화면을 읽지 못했습니다 (${e.message})`); }
    await sleep(400);
  }
  return { updated: now, homes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.resolve(process.argv[2] || 'leftover-homes.json');
  let data;
  try { data = await collect({ log: (m) => console.log(m) }); }
  catch (e) {
    // 읽지 못하면 지난번에 공개한 자료를 그대로 쓴다. 확인 시각(updated)도 그때 것을 유지한다.
    console.log(`청약홈 읽기 실패: ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ''}`);
    data = await fetch(`${PAGE_URL}data.json`, { signal: AbortSignal.timeout(20_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!data) process.exit(1);
  }
  fs.writeFileSync(file, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`접수 중이거나 예정인 공고 ${data.homes.length}개를 ${path.basename(file)}에 저장했습니다.`);
}
