import test from 'node:test';
import assert from 'node:assert/strict';
import { closesAt, collect, noticeUrl, openHomes, opensAt, parseDetail, parseList } from '../site/leftover-homes.mjs';
import { JUPJUP, jupjupBody, listedHomes, manWon, officialUrl, period, priceText, whoText } from '../site/leftover-homes-page.mjs';

const NOW = Date.parse('2027-01-01T08:00:00Z'); // 한국 시간 1/1 17:00
const row = ({ id = '2026910322', region = '서울', kind = '무순위(사후)', name = '청계 노르웨이숲(15차)', notice = '2026-12-28', period = '2027-01-04 ~ 2027-01-05', announce = '2027-01-08' } = {}) =>
  `<tr data-pbno="${id}" data-hmno="${id}" data-hsecd="04" data-honm="${name}">\n<td>${region}</td><td>${kind}</td><td class="txt_l"><a href="#a"><b>${name}<img src="x" alt="NEW"/></b></a></td><td class="word_cut">조합</td><td>${notice}</td><td>\n${period}\n</td><td>${announce}</td><td><button>경쟁률</button></td></tr>`;
const list = (...rows) => `<table><thead><tr><th>지역</th></tr></thead><tbody>${rows.join('\n')}</tbody></table>`;
const pair = (k, v) => `<tr><th scope="row">${k}</th><td class="txt_l">\n${v}\n</td></tr>`;
// 무순위·임의공급 공고 화면
const detail = (price = '75,840', rows) => `<table><thead><tr><th colspan="2">단지</th></tr></thead><tbody><tr><td>공급위치</td><td class="txt_l">경기도 김포시 고촌읍</td></tr><tr><td>공급규모</td><td class="txt_l">1,009세대</td></tr></tbody></table>
<p>문의 (010-1234-5678)</p><table><tbody>${pair('모집공고일', '2026-12-21')}${pair('청약접수', '2027-01-04 ~ 2027-01-05')}${pair('당첨자 발표일', '2027-01-08')}${pair('계약일', '2027-01-14 ~ 2027-01-17')}</tbody></table>
<table><thead><tr><th>주택형</th><th>공급세대수</th><th>분양가</th></tr></thead><tbody>${rows || `<tr><td>084.9109A </td><td>4</td><td>${price}</td></tr><tr><td>084.3506B</td><td>3</td><td>74,520</td></tr><tr><td>105.9852</td><td>2</td><td>93,780</td></tr>`}</tbody></table><ul><li>* 입주예정월 : 2027.08</li></ul>`;
// 불법행위 재공급 공고 화면: 특별·일반공급 날짜가 따로 있고 입주예정월이 표 안에 있다
const resupply = `<table><tbody><tr><th rowspan="2">청약접수</th><th>구분</th><th>접수기간</th><th>접수장소</th></tr><tr><td>특별공급</td><td>2027-01-04</td><td>인터넷</td></tr><tr><td>일반공급</td><td>2027-01-05</td><td>인터넷</td></tr></tbody></table>
<table><thead><tr><th>주택형</th><th>공급금액(최고가 기준)</th><th>입주예정월</th></tr></thead><tbody><tr><td>042.7600C</td><td class="txt_r">66,100</td><td rowspan="2">2027.01</td></tr><tr><td>043.2110D</td><td>68,700</td></tr></tbody></table>`;

test('목록: 날짜와 주소를 읽고, 날짜가 없는 줄은 건너뛴다', () => {
  const r = parseList(list(row(), row({ id: '1', period: '-' }), row({ id: '2026910329', name: 'A&amp;B', period: '2027-01-04 ~ 2027-01-04' })));
  assert.equal(r.length, 2);
  assert.deepEqual({ ...r[0] }, { id: '2026910322', pb: '2026910322', region: '서울', kind: '무순위(사후)', name: '청계 노르웨이숲(15차)', notice: '2026-12-28', begin: '2027-01-04', end: '2027-01-05', announce: '2027-01-08', url: noticeUrl('2026910322') });
  assert.equal(r[1].name, 'A&B');
});

test('공고 화면: 세대수, 전용면적, 분양가 범위, 입주월', () => {
  const d = parseDetail(detail());
  assert.deepEqual(d, { address: '경기도 김포시 고촌읍', units: 1009, sizes: [84, 105], priceMin: 74520, priceMax: 93780, special: null, general: null, contract: ['2027-01-14', '2027-01-17'], moveIn: '2027-08' });
  const none = parseDetail(detail('', '<tr><td>039.6950 </td><td>10</td><td rowspan="1"><ul><li>공급금액 : 사업주체 문의</li></ul></td></tr>'));
  assert.deepEqual([none.sizes, none.priceMin, none.priceMax], [[39], null, null]);
  const re = parseDetail(resupply);
  assert.deepEqual([re.sizes, re.priceMin, re.priceMax, re.special, re.general, re.moveIn], [[42, 43], 66100, 68700, ['2027-01-04', '2027-01-04'], ['2027-01-05', '2027-01-05'], '2027-01']);
  assert.ok(!JSON.stringify(d).includes('010-'), '문의 전화번호는 옮기지 않는다');
});

test('접수 시간은 한국 시간 09:00~17:30이고, 끝난 공고는 빠진다', () => {
  const [h] = parseList(list(row()));
  assert.equal(new Date(opensAt(h)).toISOString(), '2027-01-04T00:00:00.000Z');
  assert.equal(new Date(closesAt(h)).toISOString(), '2027-01-05T08:30:00.000Z');
  assert.equal(openHomes({ homes: [h] }, closesAt(h) - 1).length, 1);
  assert.equal(openHomes({ homes: [h] }, closesAt(h)).length, 0);
  assert.deepEqual(openHomes(null, NOW), []);
});

test('수집: 접수 전인 공고만 화면을 읽고, 오래된 공고만 나오면 멈춘다', async () => {
  const asked = [];
  const fetchImpl = async (u) => {
    asked.push(u);
    const html = u.includes('Detail') ? detail() : u.includes('pageIndex=2') ? list(row({ id: '3', notice: '2026-12-01', period: '2026-12-05 ~ 2026-12-05' })) : list(row(), row({ id: '2', period: '2026-12-29 ~ 2026-12-30' }));
    return { ok: true, text: async () => html };
  };
  const r = await collect({ fetchImpl, now: NOW, sleep: async () => {} });
  assert.deepEqual(r.homes.map((h) => [h.id, h.units]), [['2026910322', 1009]]);
  assert.equal(asked.filter((u) => u.includes('Detail')).length, 1);
  assert.equal(asked.filter((u) => !u.includes('Detail')).length, 2);
  await assert.rejects(collect({ fetchImpl: async () => ({ ok: true, text: async () => '<html></html>' }), now: NOW, sleep: async () => {} }), /형식/);
  const broken = await collect({ fetchImpl: async (u) => (u.includes('Detail') ? { ok: false, status: 500 } : { ok: true, text: async () => list(row({ notice: '2026-12-30' })) }), now: NOW, sleep: async () => {}, pages: 1 });
  assert.equal(broken.homes.length, 1);
});

test('글자: 금액, 날짜, 자격', () => {
  assert.deepEqual([manWon(74520), manWon(100000), manWon(9800)], ['7억 4,520만 원', '10억 원', '9,800만 원']);
  assert.equal(priceText({ priceMin: 74520, priceMax: 93780 }), '7억 4,520만~9억 3,780만 원');
  assert.equal(priceText({ priceMin: 74520, priceMax: 74520 }), '7억 4,520만 원');
  assert.equal(priceText({ priceMin: null, priceMax: null }), null);
  assert.equal(period(['2027-01-04', '2027-01-04']), '1월 4일(월)');
  assert.equal(period(['2027-01-04', '2027-01-05']), '1월 4일(월)~5일(화)');
  assert.equal(period(['2027-01-31', '2027-02-01']), '1월 31일(일)~2월 1일(월)');
  assert.match(whoText('무순위(사후)'), /집이 없는/);
  assert.match(whoText('임의공급'), /집이 있어도/);
  assert.match(whoText('불법행위 재공급'), /그 지역에 사는/);
  assert.match(whoText('새 유형'), /공고문/);
});

test('페이지: 청약홈 공고로만 연결하고, 추천이나 시세 차익을 말하지 않는다', () => {
  const [h] = parseList(list(row({ name: '<b>이름' })));
  Object.assign(h, parseDetail(detail()));
  const data = { updated: NOW, homes: [h, { ...h, id: 'x', url: 'https://example.com/a' }] };
  const html = jupjupBody(data, NOW);
  assert.equal(listedHomes(data, NOW).length, 1);
  assert.ok(html.includes(h.url.replace('&', '&amp;')) && !html.includes('example.com'));
  assert.ok(!html.includes('<b>이름'));
  assert.match(html, /접수 <span class="state">시작/);
  assert.match(jupjupBody(data, opensAt(h)), /접수 <span class="state">마감/);
  assert.match(html, /1월 1일 17:00에 청약홈에서 확인/);
  assert.doesNotMatch(html, /로또|시세|차익|수익|대박|기회를 잡/);
  assert.match(jupjupBody({ updated: NOW, homes: [] }, NOW), /id="no-homes" class="empty">/);
  assert.equal(officialUrl('http://www.applyhome.co.kr/x'), false);
  assert.ok(JUPJUP.description.length >= 50 && JUPJUP.description.length <= 160);
});
