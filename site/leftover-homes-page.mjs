// 무순위 청약 페이지(/jupjup/)의 본문. 자료는 site/leftover-homes.mjs가 모은 leftover-homes.json이다.
import { lcd } from '../client/lcd.js';
import { closesAt, openHomes, opensAt } from './leftover-homes.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const JUPJUP = {
  slug: 'jupjup',
  title: '무순위 청약(줍줍) 일정: 접수 중·접수 예정 아파트',
  h1: '무순위 청약 일정',
  description: '청약통장 없이 신청하는 무순위 청약(줍줍), 임의공급, 불법행위 재공급 아파트의 접수 날짜와 세대수, 분양가를 모으고 청약홈 공식 공고로 바로 연결합니다.',
};

// 청약홈 공고 화면으로만 연결한다.
export const officialUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.host === 'www.applyhome.co.kr'; } catch { return false; } };

const WEEK = '일월화수목금토';
const day = (ymd) => { const [, m, d] = ymd.split('-').map(Number); return `${m}월 ${d}일(${WEEK[new Date(`${ymd}T00:00:00Z`).getUTCDay()]})`; };
export const period = ([a, b]) => (a === b ? day(a) : a.slice(0, 7) === b.slice(0, 7) ? `${day(a)}~${day(b).replace(/^\d+월 /, '')}` : `${day(a)}~${day(b)}`);

// 만원 단위 금액: 74520 → "7억 4,520만 원"
export function manWon(n) {
  const [eok, man] = [Math.floor(n / 10000), n % 10000];
  return `${eok ? `${eok}억` : ''}${eok && man ? ' ' : ''}${man ? `${man.toLocaleString('ko-KR')}만` : ''} 원`;
}
export const priceText = (h) => (!h.priceMax ? null : h.priceMin === h.priceMax ? manWon(h.priceMax) : `${manWon(h.priceMin).replace(/ 원$/, '')}~${manWon(h.priceMax)}`);

// 청약홈 "잔여세대" 안내의 유형별 청약 자격 (확인: 2027-01-01). 모르는 유형이 나오면 공고문을 보라고만 적는다.
export function whoText(kind) {
  if (/무순위/.test(kind)) return '집이 없는 세대의 성인. 사는 지역 조건은 공고문에 있습니다.';
  if (/임의/.test(kind)) return '사업주체가 정한 조건을 따릅니다. 집이 있어도 신청할 수 있습니다.';
  if (/불법|재공급/.test(kind)) return '그 지역에 사는, 집이 없는 세대. 일반공급은 세대주만 됩니다.';
  return '공고문에서 신청 조건을 확인하세요.';
}

const clock = (ms) => { const s = new Date(ms + 9 * 3600e3).toISOString(); return `${s.slice(5, 7)}.${s.slice(8, 10)} ${s.slice(11, 16)}`; };

function card(h, now) {
  const [from, to] = [opensAt(h), closesAt(h)];
  const open = now >= from;
  const info = [h.units ? `${h.units.toLocaleString('ko-KR')}세대` : null, h.sizes?.length ? `전용 ${h.sizes.join('·')}㎡` : null, h.moveIn ? `입주 ${Number(h.moveIn.slice(0, 4))}년 ${Number(h.moveIn.slice(5))}월` : null].filter(Boolean);
  const split = h.special && h.general;
  const rows = [
    ['접수', split ? `특별공급 ${period(h.special)}, 일반공급 ${period(h.general)}` : period([h.begin, h.end])],
    ['분양가', priceText(h) || '공고문에서 확인'],
    h.announce ? ['발표', day(h.announce)] : null,
    h.contract ? ['계약', period(h.contract)] : null,
    ['자격', whoText(h.kind)],
  ].filter(Boolean);
  return `<li data-from="${from}" data-to="${to}"><div><p class="tag">${esc(h.region)} ${esc(h.kind.replace(/\(사후\)/, ''))}</p><h3>${esc(h.name)}</h3>
${h.address ? `<p class="info">${esc(h.address)}</p>` : ''}${info.length ? `<p class="info"><b>${esc(info.join(' · '))}</b></p>` : ''}
<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
<div><div class="lcd"><p>접수 <span class="state">${open ? '마감' : '시작'}</span><span class="left"></span></p><div class="clock">${lcd(clock(open ? to : from))}</div></div><a class="button key hot" href="${esc(h.url)}" rel="nofollow noopener" target="_blank">청약홈 공고 보기</a></div></li>`;
}

export const listedHomes = (data, now) => openHomes(data, now).filter((h) => officialUrl(h.url));

export function jupjupBody(data, now) {
  const homes = listedHomes(data, now);
  const at = data?.updated ? new Date(data.updated + 9 * 3600e3).toISOString() : null;
  const stamp = at ? `${Number(at.slice(5, 7))}월 ${Number(at.slice(8, 10))}일 ${at.slice(11, 16)}에 청약홈에서 확인했습니다.` : null;
  const link = (u, t) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`;
  return `
<div class="in">
<h1 class="name">${JUPJUP.h1}</h1>
${stamp ? `<p class="stamp">${stamp}</p>` : ''}
<p id="no-homes" class="empty"${homes.length ? ' hidden' : ''}>지금 접수 중이거나 예정된 잔여세대 공고가 없습니다. 새 공고가 올라오면 이 자리에 나옵니다.</p>
${homes.length ? `<section><h2 class="sr">접수 중이거나 예정인 아파트</h2><ul class="picks homes">${homes.map((h) => card(h, now)).join('\n')}</ul></section>` : ''}
</div>
<div class="sheet"><div class="in two"><div class="guide">
<h2>무순위 청약이 뭔가요</h2>
<p>아파트를 분양하고 남은 집을 다시 내놓는 청약입니다. 흔히 "줍줍"이라고 부릅니다. 청약통장이 필요 없고 보통 추첨으로 뽑습니다. 남은 이유에 따라 신청할 수 있는 사람이 다릅니다.</p>
<ul>
<li><b>무순위</b> 처음에 경쟁이 있었지만 부적격이나 계약 포기로 남은 집입니다. 집이 없는 세대의 성인만 신청할 수 있습니다. 사는 지역을 따지는지는 시·군·구가 정하므로 공고마다 다릅니다.</li>
<li><b>임의공급</b> 신청한 사람이 집보다 적어서 남은 집입니다. 조건은 사업주체가 정하고, 집이 있어도 신청할 수 있습니다.</li>
<li><b>불법행위 재공급</b> 불법 전매 같은 일이 드러나 계약이 취소된 집입니다. 그 지역에 사는, 집이 없는 세대만 신청할 수 있습니다. 일반공급은 세대주여야 합니다.</li>
</ul>
<h2>신청하는 방법</h2>
<ul>
<li>접수하는 날 <b>09:00부터 17:30까지</b> ${link('https://www.applyhome.co.kr/', '청약홈')}에서 신청합니다. 메뉴는 청약신청 → APT → 무순위, 임의공급, 불법행위재공급입니다.</li>
<li>공동인증서나 금융인증서가 있어야 합니다. 접수하는 날 만들려면 늦을 수 있으니 미리 준비하세요.</li>
<li>임의공급은 청약홈이 아니라 사업주체가 직접 접수하기도 합니다. 그런 집은 이 목록에 없습니다.</li>
</ul>
<h2>신청하기 전에 공고문에서 볼 것</h2>
<ul>
<li>계약금과 잔금을 언제 얼마나 내는지 봅니다. 이미 다 지은 아파트는 잔금 날이 빨리 올 수 있습니다.</li>
<li>발코니 확장이나 옵션 비용이 따로 붙는지, 전매 제한과 거주 의무가 있는지 봅니다.</li>
<li>규제지역의 무순위 당첨자에게는 재당첨 제한이 있습니다. 당첨된 뒤 포기하면 다른 청약에 영향을 줄 수 있습니다.</li>
<li>자격이 맞는지 확실하지 않으면 공고문에 적힌 분양사무실이나 청약홈(1644-7445)에 먼저 물어보세요.</li>
</ul>
</div>
<aside class="basis"><h2>이렇게 모읍니다</h2>
<ul>
<li>한국부동산원 청약홈의 APT 잔여세대 공고를 하루에 여러 번 읽습니다. 접수가 끝난 공고는 목록에서 빠집니다.</li>
<li>분양가는 공고에 적힌 주택형별 금액입니다. 층과 동에 따라 다를 수 있습니다.</li>
<li>어떤 집이 좋은지 추천하지 않습니다. 분양 광고도 싣지 않습니다.</li>
</ul>
<h2 style="margin-top:22px">근거</h2>
<ul>
<li>${link('https://www.applyhome.co.kr/ai/aia/selectAPTRemndrLttotPblancListView.do', '청약홈 APT 잔여세대 공고')}</li>
<li>${link('https://www.applyhome.co.kr/ar/ara/selectSubscrptIntroRemndrHshldView.do', '청약홈 잔여세대 유형별 자격')}</li>
<li>${link('https://www.law.go.kr/법령/주택공급에관한규칙', '주택공급에 관한 규칙')}</li>
</ul>
<p class="updated">자격 안내 확인: 2027-01-01</p></aside></div></div>
<script type="module" src="../jupjup.js"></script>`;
}
