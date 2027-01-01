// 숨은 돈 찾기 페이지(/hidden-money/): 환급금, 포인트, 휴면예금을 찾아 주는 공식 서비스로 바로 연결한다.
// 공식 기관의 서비스만 싣는다. 이용 조건은 그 서비스의 화면이나 정부 발표에서 확인한 것만 적는다.

export const HIDDEN_MONEY = {
  slug: 'hidden-money',
  title: '숨은 돈 찾기: 환급금·카드포인트·휴면예금 조회 모음',
  h1: '숨은 돈 찾기',
  description: '국세와 지방세 환급금, 건강보험료 환급금, 통신비 미환급액, 카드포인트, 휴면예금, 숨은 보험금을 무료로 조회하는 공식 서비스를 한곳에 모아 바로 연결합니다.',
  checked: '2027-01-01',
};

// notice: 기간이 정해진 안내. until이 지나면 빌드할 때 빠진다.
export const SERVICES = [
  { group: '세금과 보험료', items: [
    { name: '국세 환급금', by: '국세청 홈택스', url: 'https://www.hometax.go.kr/', text: '아르바이트나 프리랜서로 일하며 3.3%를 뗀 사람은 종합소득세 환급금이 남아 있을 수 있습니다. 홈택스에서 직접 신청하면 수수료가 없습니다.' },
    { name: '지방세 환급금', by: '위택스', url: 'https://www.wetax.go.kr/', text: '자동차를 팔거나 세금을 두 번 내서 돌려받을 지방세가 있는지 찾습니다.' },
    { name: '건강보험료 환급금', by: '국민건강보험공단', url: 'https://www.nhis.or.kr/', text: '더 낸 보험료와 돌려받을 병원비가 있는지 봅니다. 첫 화면의 "환급금 조회/신청"을 누릅니다.' },
  ] },
  { group: '은행, 카드, 보험', items: [
    { name: '카드포인트', by: '여신금융협회', url: 'https://www.cardpoint.or.kr/', text: '여러 카드사에 쌓인 포인트를 한 번에 조회하고 내 계좌로 입금받습니다.' },
    { name: '내 계좌 한눈에', by: '금융결제원 어카운트인포', url: 'https://www.payinfo.or.kr/', text: '쓰지 않는 계좌를 찾아 남은 돈을 옮기고 해지합니다.' },
    { name: '휴면예금', by: '서민금융진흥원', url: 'https://sleepmoney.kinfa.or.kr/', text: '오래 거래하지 않아 서민금융진흥원으로 넘어간 예금을 찾습니다.',
      notice: { until: '2027-01-14', text: '1월 14일까지는 점검 때문에 평일 09:00~19:00에만 열립니다.' } },
    { name: '숨은 보험금', by: '내보험찾아줌', url: 'https://cont.insure.or.kr/', text: '만기가 지났거나 청구하지 않은 보험금을 모든 보험사에서 한 번에 찾고 온라인으로 청구합니다.' },
  ] },
  { group: '통신과 방송', items: [
    { name: '통신비 미환급액', by: '스마트초이스', url: 'https://www.smartchoice.or.kr/smc/service/refund.do', text: '휴대폰이나 인터넷을 해지한 뒤 돌려받지 못한 돈을 찾습니다. 조회는 회원 가입 없이 됩니다. 09:00~20:00에 열고 공휴일에는 쉽니다.' },
    { name: '유료방송 미환급액', by: '스마트초이스', url: 'https://www.smartchoice.or.kr/smc/service/tvrefund.do', text: '케이블TV 같은 유료방송을 해지한 뒤 돌려받지 못한 돈을 찾습니다.' },
  ] },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function hiddenMoneyBody(today) {
  const row = (s) => `<li><h3>${esc(s.name)}</h3><p class="info">${esc(s.by)}</p><p class="say">${esc(s.text)}${s.notice && s.notice.until >= today ? ` <b class="left" style="white-space:normal">${esc(s.notice.text)}</b>` : ''}</p><a class="button" href="${esc(s.url)}" rel="nofollow noopener" target="_blank" aria-label="${esc(`${s.name} 조회하러 가기`)}">조회</a></li>`;
  const n = SERVICES.reduce((a, g) => a + g.items.length, 0);
  return `
<div class="in">
<h1 class="name">${HIDDEN_MONEY.h1}</h1>
<p class="stamp">공식 서비스 ${n}곳입니다. 모두 무료이고 본인이 직접 조회합니다.</p>
</div>
<div class="sheet"><div class="in">
${SERVICES.map((g) => `<section><h2>${esc(g.group)}</h2><ul class="small-games money">${g.items.map(row).join('\n')}</ul></section>`).join('\n')}
<div class="two"><div class="guide">
<h2>어디부터 보면 좋을까요</h2>
<ul>
<li><b>통신사를 옮긴 적이 있으면</b> 통신비 미환급액부터 봅니다. 해지한 뒤 요금을 다시 계산하면서 남은 돈이 있을 수 있습니다.</li>
<li><b>아르바이트나 프리랜서 일을 했으면</b> 국세 환급금을 봅니다. 국세 환급금은 5년이 지나면 받을 수 없습니다.</li>
<li><b>카드를 여러 장 쓰면</b> 카드포인트를 봅니다. 포인트에는 쓸 수 있는 기간이 있어서 미루면 사라집니다.</li>
<li><b>이사나 이직을 자주 했으면</b> 내 계좌 한눈에에서 잊고 있던 통장을 찾아봅니다.</li>
</ul>
<h2>조심할 점</h2>
<ul>
<li>"환급금이 있으니 누르세요"라는 문자 속 주소는 누르지 마세요. 이 페이지의 단추를 쓰거나 기관 이름을 직접 검색해서 들어가세요.</li>
<li>여기 있는 서비스는 조회와 신청에 돈을 받지 않습니다. 수수료를 먼저 보내 달라고 하면 사기를 의심하세요.</li>
<li>조회하려면 본인 인증이 필요합니다. 본인 인증 번호는 누구에게도 알려 주지 마세요.</li>
<li>휴면보험금에는 이자가 붙지 않으니 바로 찾는 편이 낫습니다. 다른 숨은 보험금은 약관에 따라 이자가 붙고 있을 수 있으니 이율을 보고 정하세요.</li>
</ul>
</div>
<aside class="basis"><h2>이렇게 골랐습니다</h2>
<ul>
<li>정부 기관과 금융·통신 협회가 운영하는 서비스만 실었습니다. 수수료를 받는 환급 대행 앱은 뺐습니다.</li>
<li>이 사이트는 개인정보를 받지 않습니다. 단추를 누르면 그 기관의 화면으로 넘어갑니다.</li>
</ul>
<h2 style="margin-top:22px">근거</h2>
<ul>
<li><a href="https://www.law.go.kr/법령/국세기본법/제54조" rel="nofollow noopener" target="_blank">국세기본법 제54조 (국세환급금의 소멸시효)</a></li>
<li><a href="https://www.fsc.go.kr/po020201/84836" rel="nofollow noopener" target="_blank">금융위원회 내보험찾아줌 문답</a></li>
<li><a href="https://www.smartchoice.or.kr/smc/service/refund01.do" rel="nofollow noopener" target="_blank">스마트초이스 통신 미환급액 안내</a></li>
</ul>
<p class="updated">마지막 확인: ${HIDDEN_MONEY.checked}</p></aside></div>
</div></div>`;
}
