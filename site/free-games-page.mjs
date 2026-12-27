// 무료 게임 페이지(/free-games/)의 본문. 자료는 site/free-games.mjs가 모은 free-games.json이다.
import { lcd } from '../client/lcd.js';
import { deadlineText, hideAt, priceText, sortGames, storeName } from './free-games.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const FREE_GAMES = {
  slug: 'free-games',
  title: '지금 무료로 받는 게임 모음 (에픽·스팀·GOG·itch.io)',
  h1: '지금 무료로 받는 게임',
  description: '에픽게임즈, 스팀, GOG, itch.io에서 지금 0원에 받을 수 있는 게임을 마감 시각(한국 시간), 원래 가격과 함께 모으고 공식 상점 페이지로 바로 연결합니다.',
};

// 상점의 공식 페이지로만 연결한다. itch.io는 개발자마다 주소가 다르다(개발자이름.itch.io).
const LINK_HOSTS = ['store.epicgames.com', 'store.steampowered.com', 'www.gog.com'];
export const officialUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && (LINK_HOSTS.includes(x.host) || /^[\w-]+\.itch\.io$/.test(x.host)); } catch { return false; } };

// 원래 1만 원(또는 10달러) 가까이 하던 게임과 에픽 공식 배포를 위쪽에 따로 보여 준다. 평가가 나쁜 게임은 뺀다.
// itch.io는 개발자가 정가를 마음대로 적을 수 있어서 가격으로 고르지 않고 따로 모은다.
export const isPick = (g) => g.via !== 'itch' && !(g.review && g.review.pct < 60) && !(g.rating && g.rating.value < 3)
  && (/^epic/.test(g.via) || (g.krw ? g.krw >= 9900 : (g.usd || 0) >= 9));

export function liveGames(data, now) {
  return sortGames((data?.games || []).filter((g) => officialUrl(g.url) && (hideAt(g) == null || hideAt(g) > now)));
}

const two = (n) => String(n).padStart(2, '0');

// 액정에 띄우는 마감: "12.28 01:00". 날짜만 아는 배포는 날짜만 적는다.
function clock(g) {
  if (g.endsAt) { const d = new Date(g.endsAt + 9 * 3600e3); return `${two(d.getUTCMonth() + 1)}.${two(d.getUTCDate())} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; }
  return g.endsDate ? g.endsDate.slice(5).replace('-', '.') : null;
}

// brief: 작은 게임 목록용. 상점 이름은 제목에 있으므로 되풀이하지 않는다.
function parts(g, brief = false) {
  const info = [
    ...(g.genres || []).slice(0, brief ? 2 : 3), ...(g.modes || []),
    g.os?.length ? `${g.os.join('·')}용` : null,
    g.korean === true ? '한국어 지원' : g.korean === false ? '한국어 없음' : null,
    g.review && g.review.count >= 10 ? `스팀 평가 ${g.review.pct}% 긍정(${g.review.count.toLocaleString('ko-KR')}개)` : null,
    g.rating && g.rating.count >= 10 ? `${brief ? '' : `${storeName(g.store)} `}평점 ${g.rating.value}/5(${g.rating.count.toLocaleString('ko-KR')}명)` : null,
    g.adult ? '청소년 이용불가' : null,
  ].filter(Boolean);
  const price = priceText(g), deadline = deadlineText(g);
  return {
    attrs: `${hideAt(g) ? ` data-hide="${hideAt(g)}"` : ''}${g.endsAt ? ` data-ends="${g.endsAt}"` : ''}`,
    name: esc(g.titleKo ? `${g.titleKo} (${g.title})` : g.title),
    price: `${price ? `<s>${esc(price)}</s> ` : ''}<b>0원</b>`,
    info: info.length ? `<p class="info">${esc(info.join(' · '))}</p>` : '',
    deadline: deadline ? `${esc(deadline)}까지` : '마감일 표시 없음',
    store: `${esc(storeName(g.store))}${g.mobile ? ' 안드로이드' : ''}`,
    link: (cls) => `<a class="${cls}" href="${esc(g.url)}" rel="nofollow noopener" target="_blank"${brief ? ` aria-label="${esc(`${g.title} ${storeName(g.store)}에서 받기`)}">받기` : `>${esc(storeName(g.store))}에서 받기`}</a>`,
  };
}

function pick(g) {
  const p = parts(g), c = clock(g);
  return `<li${p.attrs}><div><h3>${p.name}</h3><p class="price">${p.price}</p>${p.info}</div>
<div><div class="lcd"><p>${p.deadline}<span class="left"></span></p>${c ? lcd(c) : ''}</div>${p.link('button key red')}</div></li>`;
}

function small(g) {
  const p = parts(g, g.via === 'itch');
  return `<li${p.attrs}><h3>${p.name}</h3>${p.info}<p class="price">${p.price} ${p.deadline}<span class="left"></span></p>${p.link('button')}</li>`;
}

export function freeGamesBody(data, now) {
  const games = liveGames(data, now);
  const picks = games.filter(isPick), indie = games.filter((g) => g.via === 'itch'), rest = games.filter((g) => !isPick(g) && g.via !== 'itch');
  const updated = data?.updated ? new Date(data.updated + 9 * 3600e3) : null;
  const stamp = updated ? `${updated.getUTCMonth() + 1}월 ${updated.getUTCDate()}일 ${two(updated.getUTCHours())}:${two(updated.getUTCMinutes())}` : null;
  const link = (u, t) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`;
  return `
<div class="in">
<h1 class="name">${FREE_GAMES.h1}</h1>
${stamp ? `<p class="stamp">${stamp}(한국 시간)에 상점에서 확인했습니다.</p>` : ''}
<p id="no-games" class="stamp"${games.length ? ' hidden' : ''}>지금 보여 드릴 배포가 없습니다. 에픽게임즈의 이번 주 무료 게임은 ${link('https://store.epicgames.com/ko/free-games', '공식 페이지')}에서 볼 수 있습니다.</p>
${picks.length ? `<section><h2 class="sr">먼저 챙길 만한 게임</h2><ul class="picks game-list">${picks.map(pick).join('\n')}</ul></section>` : '<div style="height:36px"></div>'}
</div>
<div class="sheet"><div class="in">
${rest.length ? `<section><h2>그 밖의 게임</h2><ul class="small-games game-list">${rest.map(small).join('\n')}</ul></section>` : ''}
${indie.length ? `<section><h2>개발자가 itch.io에서 직접 푸는 작은 게임</h2><p>이용자 평점이 높은 것만 골랐습니다. 대부분 영어 게임입니다.</p><ul class="small-games game-list">${indie.map(small).join('\n')}</ul></section>` : ''}
<div class="two"><div class="guide">
<h2>받는 방법</h2>
<ul>
<li><b>에픽게임즈</b> 로그인하고 게임 페이지에서 "받기"를 누릅니다. 금액이 0원인지 보고 주문을 마치면 됩니다. 휴대폰 브라우저에서도 받아 둘 수 있습니다.</li>
<li><b>에픽게임즈 모바일</b> 휴대폰용 무료 게임은 매주 바뀌고 ${link('https://store.epicgames.com/ko/mobile', '에픽게임즈 앱')}에서 받습니다. 안드로이드는 어디서나, 아이폰은 앱을 지원하는 나라에서만 됩니다.</li>
<li><b>스팀</b> 할인율이 100%인 동안 로그인해서 계정에 추가합니다.</li>
<li><b>GOG</b> 첫 화면의 "Giveaway" 칸에서 "Add to library"를 누릅니다. 이때 홍보 메일 수신에도 동의하게 됩니다. 싫으면 계정 설정에서 끄세요.</li>
<li><b>itch.io</b> 로그인하고 "Download or claim"을 누른 뒤 "No thanks, just take me to the downloads"를 고릅니다.</li>
</ul>
<h2>받기 전에</h2>
<p>무료 배포는 카드 번호를 묻지 않습니다. 0원이 아니거나 카드 정보를 먼저 달라고 하면 멈추고 주소부터 확인하세요. 상점 사정으로 일찍 끝나거나, 지역에 따라 받지 못하는 게임도 있습니다.</p>
</div>
<aside class="basis"><h2>이렇게 고릅니다</h2>
<ul>
<li>한 번 받으면 계속 내 것으로 남는 게임만 싣습니다. 며칠짜리 체험판과 추가 콘텐츠, 성인물, 도박·코인 게임은 뺍니다.</li>
<li>에픽게임즈, 스팀, GOG, itch.io에서 직접 확인하고 그 상점으로 바로 연결합니다. 링크로 돈을 받지 않습니다.</li>
<li>마감은 한국 시간입니다. "무렵"은 날짜만 알려진 경우라 하루쯤 일찍 끝날 수 있습니다.</li>
<li>가격은 그 상점의 정가입니다. 에픽 게임의 한국어 지원과 평가는 같은 게임의 스팀 자료라서 다를 수 있습니다.</li>
</ul></aside></div>
</div></div>
<script src="../free-games.js" defer></script>`;
}
