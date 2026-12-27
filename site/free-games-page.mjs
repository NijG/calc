// 무료 게임 페이지(/free-games/)의 본문. 자료는 site/free-games.mjs가 모은 free-games.json이다.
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

function item(g) {
  const info = [
    ...(g.genres || []), ...(g.modes || []),
    g.os?.length ? `${g.os.join('·')}용` : null,
    g.korean === true ? '한국어 지원' : g.korean === false ? '한국어 없음' : null,
    g.review && g.review.count >= 10 ? `스팀 평가 ${g.review.pct}% 긍정(${g.review.count.toLocaleString('ko-KR')}개)` : null,
    g.rating && g.rating.count >= 10 ? `${storeName(g.store)} 평점 ${g.rating.value}/5(${g.rating.count.toLocaleString('ko-KR')}명)` : null,
  ].filter(Boolean);
  const price = priceText(g);
  const deadline = deadlineText(g);
  return `<li${hideAt(g) ? ` data-hide="${hideAt(g)}"` : ''}${g.endsAt ? ` data-ends="${g.endsAt}"` : ''}>
<div class="game-head"><b>${esc(g.titleKo ? `${g.titleKo} (${g.title})` : g.title)}</b><span class="tag">${esc(storeName(g.store))}${g.mobile ? ' 안드로이드' : ''}</span>${g.adult ? '<span class="tag warn">청소년 이용불가</span>' : ''}</div>
<p class="game-price">${price ? `<s>${esc(price)}</s> ` : ''}<b>0원</b> <span class="game-deadline">${deadline ? `${esc(deadline)}까지` : '마감일 표시 없음'}</span></p>
${info.length ? `<p class="game-info">${esc(info.join(' · '))}</p>` : ''}
<a class="button" href="${esc(g.url)}" rel="nofollow noopener" target="_blank">${esc(storeName(g.store))}에서 받기</a>
</li>`;
}

export function freeGamesBody(data, now) {
  const games = liveGames(data, now);
  const picks = games.filter(isPick), indie = games.filter((g) => g.via === 'itch'), rest = games.filter((g) => !isPick(g) && g.via !== 'itch');
  const list = (items) => `<ul class="game-list">${items.map(item).join('\n')}</ul>`;
  const updated = data?.updated ? new Date(data.updated + 9 * 3600e3) : null;
  const stamp = updated ? `${updated.getUTCMonth() + 1}월 ${updated.getUTCDate()}일 ${String(updated.getUTCHours()).padStart(2, '0')}:${String(updated.getUTCMinutes()).padStart(2, '0')}` : null;
  return `
<h1>${FREE_GAMES.h1}</h1>
<p class="lead">한 번 받아 두면 계속 내 게임으로 남는 배포만 모았습니다. 단추를 누르면 게임을 나눠 주는 공식 상점이 바로 열립니다. ${stamp ? `마지막 갱신은 ${stamp}(한국 시간)입니다.` : ''}</p>
<p id="no-games" class="card"${games.length ? ' hidden' : ''}>지금 보여 드릴 배포가 없습니다. 하루에 여러 번 갱신하니 조금 뒤에 다시 확인해 주세요. 에픽게임즈의 이번 주 무료 게임은 <a href="https://store.epicgames.com/ko/free-games" rel="nofollow noopener" target="_blank">공식 페이지</a>에서 볼 수 있습니다.</p>
${picks.length ? `<section><h2>먼저 챙길 만한 게임</h2>${list(picks)}</section>` : ''}
${rest.length ? `<section><h2>그 밖의 게임</h2>${list(rest)}</section>` : ''}
${indie.length ? `<section><h2>개발자가 직접 나눠 주는 작은 게임</h2><p>인디 게임 상점 itch.io에서 개발자가 할인율을 100%로 정한 게임 가운데 이용자 평점이 높은 것만 골랐습니다. 대부분 영어로 되어 있습니다.</p>${list(indie)}</section>` : ''}
<article class="card">
<h2>어떻게 받나요</h2>
<ul>
<li><b>에픽게임즈:</b> 계정으로 로그인한 뒤 게임 페이지에서 "받기"를 누르고 주문 금액이 0원인지 확인한 다음 주문을 마칩니다. 프로그램을 설치하지 않아도 휴대폰 브라우저에서 받아 둘 수 있습니다.</li>
<li><b>에픽게임즈 모바일:</b> 매주 바뀌는 휴대폰용 무료 게임은 <a href="https://store.epicgames.com/ko/mobile" rel="nofollow noopener" target="_blank">에픽게임즈 앱</a>에서 받습니다. 안드로이드는 어디서나, 아이폰은 앱을 지원하는 나라에서만 쓸 수 있습니다.</li>
<li><b>스팀:</b> 로그인한 상태로 상점 페이지에서 계정에 추가합니다. 할인율이 100%로 표시된 기간에 추가해야 계속 남습니다.</li>
<li><b>GOG:</b> 첫 화면의 "Giveaway" 칸에서 "Add to library"를 누릅니다. 받으면 GOG의 홍보 메일을 받는 데 동의하게 되므로, 원하지 않으면 나중에 계정 설정에서 끄세요.</li>
<li><b>itch.io:</b> 게임 페이지에서 "Download or claim"을 누르고, 후원 금액을 묻는 화면에서 "No thanks, just take me to the downloads"를 고르면 0원으로 받습니다. 로그인한 뒤 받아야 계정에 남습니다.</li>
</ul>
<h2>표시 기준</h2>
<ul>
<li>마감은 모두 한국 시간입니다. 시각까지 적힌 것은 상점 자료로 확인한 값이고, "무렵"이라고 적힌 것은 날짜만 알려진 배포라서 하루쯤 일찍 끝날 수 있습니다.</li>
<li>가격은 게임을 나눠 주는 상점에 적힌 정가입니다. GOG와 itch.io는 달러로만 표시되어 그대로 적었습니다.</li>
<li>에픽게임즈 게임의 한국어 지원과 이용자 평가는 같은 게임의 스팀 자료를 옮긴 것이라 실제로 받는 판과 다를 수 있습니다.</li>
<li>며칠만 해 볼 수 있는 무료 체험, 추가 콘텐츠, 성인물, 도박이나 코인과 관련된 배포는 싣지 않습니다. 공식 상점에서 직접 확인할 수 없는 배포도 싣지 않습니다.</li>
</ul>
<h2>받기 전에 확인하세요</h2>
<p>무료 배포는 카드 번호를 요구하지 않습니다. 결제 금액이 0원이 아니거나 카드 정보를 먼저 묻는다면 멈추고 공식 상점 주소가 맞는지 확인하세요. 배포는 상점 사정에 따라 예고 없이 끝날 수 있고, 지역에 따라 받지 못하는 게임도 있습니다.</p>
<h2>자료 출처</h2>
<p>에픽게임즈, 스팀, GOG, itch.io가 공개한 자료를 각 상점에서 직접 읽어 자동으로 모았습니다. 이 사이트는 각 상점과 관계가 없고, 링크로 돈을 받지 않습니다.</p>
</article>
<script src="../free-games.js" defer></script>`;
}
