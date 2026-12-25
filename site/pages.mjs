// 계산기 페이지 정의. 새 계산기는 lib/<module>.js(계산 함수) + 여기 항목 + test/<slug>.test.js 를 함께 추가한다.
// category는 기존 값(근로·급여, 금융·대출, 날짜·생활)을 우선 쓰고, 새 분류는 꼭 필요할 때만 만든다.
// checked: 계산식과 근거를 마지막으로 확인한 날짜(YYYY-MM-DD). 페이지에 "마지막 확인"으로 표시되고 sitemap lastmod가 된다.
// inputs.type: date | number | select. default 'today'는 브라우저에서 오늘 날짜로 채운다.
// outputs.format: won | days | number | hours | bool | text | m2 | pyeong | table
export const pages = [
  {
    slug: 'severance',
    module: 'severance.js',
    fn: 'severance',
    title: '퇴직금 계산기 (평균임금·재직일수 자동 계산)',
    h1: '퇴직금 계산기',
    description: '입사일, 마지막 근무일, 최근 3개월 급여만 넣으면 평균임금과 예상 퇴직금을 바로 계산합니다. 상여금·연차수당 반영 방법과 계산식 근거를 함께 설명합니다.',
    category: '근로·급여',
    checked: '2026-12-23',
    inputs: [
      { id: 'start', label: '입사일', type: 'date', default: '2022-03-02' },
      { id: 'lastDay', label: '마지막 근무일', type: 'date', default: 'today' },
      { id: 'wage3m', label: '퇴직 전 3개월 급여 합계 (세전, 원)', type: 'number', default: 9000000, step: 10000 },
      { id: 'bonusYear', label: '최근 1년 상여금 합계 (원, 없으면 0)', type: 'number', default: 0, step: 10000 },
      { id: 'leavePay', label: '최근 1년 연차수당 (원, 없으면 0)', type: 'number', default: 0, step: 10000 },
    ],
    outputs: [
      { key: 'amount', label: '예상 퇴직금 (세전)', format: 'won', main: true },
      { key: 'eligible', label: '퇴직금 대상 (1년 이상 근무)', format: 'bool' },
      { key: 'avgDaily', label: '1일 평균임금', format: 'won' },
      { key: 'serviceDays', label: '재직일수', format: 'days' },
      { key: 'periodFrom', label: '평균임금 산정 시작일', format: 'text' },
      { key: 'periodDays', label: '평균임금 산정 기간', format: 'days' },
    ],
    body: `
<h2>계산식</h2>
<p><b>퇴직금 = 1일 평균임금 × 30일 × (재직일수 ÷ 365)</b></p>
<p>1일 평균임금은 퇴직일 이전 3개월 동안 받은 임금 총액을 그 기간의 날짜 수(89~92일)로 나눈 값입니다. 퇴직일은 마지막 근무일의 다음 날입니다.</p>
<h2>상여금과 연차수당은 어떻게 넣나요?</h2>
<p>최근 1년 동안 받은 상여금과 연차수당은 전액이 아니라 <b>3/12</b>만 3개월 임금에 더합니다. 이 계산기는 입력한 연간 금액에 자동으로 3/12을 곱합니다.</p>
<h2>주의할 점</h2>
<ul>
<li>계속 근로기간이 1년 이상이고, 4주 평균 1주 소정근로시간이 15시간 이상이어야 퇴직금 대상입니다.</li>
<li>평균임금이 통상임금보다 적으면 통상임금으로 계산합니다. 이 계산기는 이 경우를 따로 보정하지 않습니다.</li>
<li>결과는 세전 금액입니다. 실제 지급액은 퇴직소득세를 뺀 금액입니다.</li>
<li>정확한 금액은 회사나 고용노동부 퇴직금 계산기로 한 번 더 확인하세요.</li>
</ul>`,
    sources: [
      { label: '근로자퇴직급여 보장법 제8조', url: 'https://www.law.go.kr/법령/근로자퇴직급여보장법' },
      { label: '근로기준법 제2조 (평균임금 정의)', url: 'https://www.law.go.kr/법령/근로기준법' },
    ],
  },
  {
    slug: 'weekly-holiday-pay',
    module: 'weekly-holiday.js',
    fn: 'weeklyHolidayPay',
    title: '주휴수당 계산기 (주 15시간 기준, 월 환산까지)',
    h1: '주휴수당 계산기',
    description: '시급과 주 근무시간을 넣으면 주휴시간과 주휴수당, 한 달 기준 금액을 계산합니다. 주 15시간 미만, 40시간 초과일 때 계산 방법도 설명합니다.',
    category: '근로·급여',
    checked: '2026-12-23',
    inputs: [
      { id: 'hourly', label: '시급 (원)', type: 'number', default: 10000, step: 10 },
      { id: 'weeklyHours', label: '1주 소정근로시간 (시간)', type: 'number', default: 20, step: 0.5 },
    ],
    outputs: [
      { key: 'amount', label: '1주 주휴수당', format: 'won', main: true },
      { key: 'eligible', label: '주휴수당 대상 (주 15시간 이상)', format: 'bool' },
      { key: 'holidayHours', label: '주휴시간', format: 'hours' },
      { key: 'monthly', label: '한 달 환산 (약 4.345주)', format: 'won' },
    ],
    body: `
<h2>계산식</h2>
<p><b>주휴수당 = (1주 소정근로시간 ÷ 40) × 8시간 × 시급</b></p>
<p>1주 소정근로시간이 40시간을 넘어도 40시간으로 계산하므로 주휴시간은 최대 8시간입니다.</p>
<h2>받을 수 있는 조건</h2>
<ul>
<li>1주 소정근로시간이 15시간 이상이어야 합니다.</li>
<li>그 주에 정해진 근무일을 모두 나와야(개근) 합니다.</li>
</ul>
<h2>주의할 점</h2>
<ul>
<li>최저임금은 해마다 바뀝니다. 시급 칸에는 실제로 받는 시급을 넣으세요.</li>
<li>한 달 환산은 1년 365일을 7일과 12개월로 나눈 약 4.345주를 곱한 값입니다.</li>
<li>월급제라면 보통 월급에 주휴수당이 이미 들어 있습니다. 월 209시간(주 40시간 + 주휴 8시간 기준)이 그 계산입니다.</li>
</ul>
<h2>예시</h2>
<p>시급 10,000원으로 주 20시간 일하면 주휴시간은 20 ÷ 40 × 8 = 4시간이고, 주휴수당은 4 × 10,000 = 40,000원입니다. 한 달로 바꾸면 약 173,800원입니다.</p>`,
    sources: [
      { label: '근로기준법 제55조 (휴일)', url: 'https://www.law.go.kr/법령/근로기준법' },
      { label: '근로기준법 시행령 제30조', url: 'https://www.law.go.kr/법령/근로기준법시행령' },
    ],
  },
  {
    slug: 'hourly-to-monthly',
    module: 'hourly-monthly.js',
    fn: 'hourlyMonthly',
    title: '시급 월급 변환 계산기 (주휴수당 포함 월 209시간 기준)',
    h1: '시급 월급 변환 계산기',
    description: '시급을 월급으로, 월급을 시급으로 바꿉니다. 1주 소정근로시간을 넣으면 주휴시간을 포함한 월 환산 기준시간(주 40시간이면 209시간)과 연봉 환산액을 함께 계산합니다.',
    category: '근로·급여',
    checked: '2026-12-25',
    inputs: [
      { id: 'mode', label: '변환 방향', type: 'select', default: 'toMonthly', options: [
        ['toMonthly', '시급 → 월급'], ['toHourly', '월급 → 시급'],
      ] },
      { id: 'amount', label: '시급 또는 월급 (세전, 원)', type: 'number', default: 10320, step: 10 },
      { id: 'weeklyHours', label: '1주 소정근로시간 (시간, 최대 40)', type: 'number', default: 40, step: 0.5 },
    ],
    outputs: [
      { key: 'result', label: '변환 결과', format: 'text', main: true },
      { key: 'hourly', label: '시급', format: 'won' },
      { key: 'monthly', label: '월급 (주휴수당 포함)', format: 'won' },
      { key: 'yearly', label: '연봉 환산 (월급 × 12)', format: 'won' },
      { key: 'monthHours', label: '월 환산 기준시간', format: 'hours' },
      { key: 'holidayHours', label: '1주 주휴시간', format: 'hours' },
    ],
    body: `
<h2>계산식</h2>
<p><b>월 환산 기준시간 = (1주 소정근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12</b></p>
<p><b>월급 = 시급 × 월 환산 기준시간</b>, <b>시급 = 월급 ÷ 월 환산 기준시간</b></p>
<p>근로기준법 시행령 제6조는 월급을 시간급으로 바꿀 때 1주의 기준시간에 1년 동안의 평균 주 수(365 ÷ 7 ≈ 52.14주)를 곱하고 12로 나눈 시간을 쓰도록 정합니다. 1주 기준시간에는 소정근로시간과 유급 주휴시간이 함께 들어갑니다.</p>
<h2>주 40시간이면 왜 209시간인가요?</h2>
<p>주 40시간 일하면 주휴시간 8시간이 더해져 1주 48시간입니다. 48 × 365 ÷ 7 ÷ 12 = 208.57시간이고, 고용노동부는 이를 209시간으로 보고 최저임금 월 환산액을 발표합니다. 이 계산기도 기준시간을 1시간 단위로 반올림합니다.</p>
<h2>예시</h2>
<ul>
<li>2026년 최저임금 시급 10,320원으로 주 40시간 일하면 10,320 × 209 = <b>2,156,880원</b>입니다.</li>
<li>시급 10,000원으로 주 20시간 일하면 주휴시간이 4시간이라 1주 24시간, 월 104시간이고 월급은 1,040,000원입니다.</li>
<li>월급 250만 원을 주 40시간 기준으로 바꾸면 2,500,000 ÷ 209 ≈ 11,962원입니다.</li>
</ul>
<h2>주의할 점</h2>
<ul>
<li>1주 소정근로시간이 15시간 미만이면 주휴시간이 없으므로 근로시간만으로 계산합니다.</li>
<li>연장·야간·휴일근로 수당과 상여금, 식대 같은 수당은 넣지 않았습니다. 결과는 세금과 4대보험을 빼기 전 금액입니다.</li>
<li>토요일을 유급휴일로 정한 회사는 기준시간이 209시간보다 깁니다. 근로계약서나 취업규칙의 기준시간을 확인하세요.</li>
<li>최저임금은 해마다 바뀝니다. 월급을 시급으로 바꾼 값이 그해 최저임금보다 낮은지는 최저임금위원회에 고시된 금액과 비교하세요.</li>
<li>결과는 참고용입니다. 정확한 금액은 회사나 고용노동부에서 확인하세요.</li>
</ul>`,
    sources: [
      { label: '근로기준법 시행령 제6조 (통상임금)', url: 'https://www.law.go.kr/법령/근로기준법시행령/제6조' },
      { label: '근로기준법 제55조 (휴일)', url: 'https://www.law.go.kr/법령/근로기준법/제55조' },
      { label: '최저임금위원회 연도별 최저임금 결정 현황', url: 'https://www.minimumwage.go.kr/minWage/policy/decisionMain.do' },
    ],
  },
  {
    slug: 'overtime-pay',
    module: 'overtime-pay.js',
    fn: 'overtimePay',
    title: '연장·야간·휴일 수당 계산기 (1.5배·2배 가산수당)',
    h1: '연장·야간·휴일 수당 계산기',
    description: '통상시급과 연장·야간·휴일 근로시간을 넣으면 근로기준법 제56조에 따른 수당을 항목별로 계산합니다. 야간이 겹칠 때, 휴일 8시간 초과, 5인 미만 사업장 기준도 설명합니다.',
    category: '근로·급여',
    checked: '2026-12-25',
    inputs: [
      { id: 'size', label: '사업장 규모 (상시 근로자 수)', type: 'select', default: 'five', options: [
        ['five', '5명 이상 (가산수당 적용)'], ['under5', '5명 미만 (가산수당 적용 안 됨)'],
      ] },
      { id: 'hourly', label: '통상시급 (세전, 원)', type: 'number', default: 12000, step: 10 },
      { id: 'overtimeHours', label: '연장근로 시간 (휴일근로 제외)', type: 'number', default: 10, step: 0.5 },
      { id: 'nightHours', label: '야간근로 시간 (오후 10시~오전 6시에 일한 시간 전체)', type: 'number', default: 3, step: 0.5 },
      { id: 'holidayHours', label: '휴일근로 시간 (하루 8시간 이내분)', type: 'number', default: 8, step: 0.5 },
      { id: 'holidayOverHours', label: '휴일근로 시간 (하루 8시간 초과분)', type: 'number', default: 2, step: 0.5 },
    ],
    outputs: [
      { key: 'total', label: '수당 합계 (세전)', format: 'won', main: true },
      { key: 'overtime', label: '연장근로수당', format: 'won' },
      { key: 'night', label: '야간근로 가산수당', format: 'won' },
      { key: 'holiday', label: '휴일근로수당 (8시간 이내)', format: 'won' },
      { key: 'holidayOver', label: '휴일근로수당 (8시간 초과)', format: 'won' },
      { key: 'basePay', label: '합계 중 일한 시간의 기본 시급', format: 'won' },
      { key: 'premium', label: '합계 중 가산분', format: 'won' },
    ],
    body: `
<h2>계산식</h2>
<ul>
<li><b>연장근로수당</b> = 통상시급 × 연장시간 × 1.5</li>
<li><b>휴일근로수당</b> = 통상시급 × 8시간 이내 시간 × 1.5 + 통상시급 × 8시간 초과 시간 × 2</li>
<li><b>야간근로 가산수당</b> = 통상시급 × 야간시간 × 0.5</li>
</ul>
<p>근로기준법 제56조는 연장근로와 야간근로(오후 10시~다음 날 오전 6시)에 통상임금의 50% 이상을, 휴일근로에는 8시간까지 50%, 8시간을 넘는 시간에 100%를 더 주도록 정합니다. 1.5배와 2배는 일한 시간의 기본 시급 100%에 이 가산분을 더한 값입니다.</p>
<h2>시간이 겹치면 어떻게 하나요?</h2>
<ul>
<li><b>연장 + 야간</b>: 두 가산을 모두 더해 시급의 2배가 됩니다. 밤 10시 이후 연장근로를 2시간 했다면 연장 칸과 야간 칸에 모두 2를 넣으세요.</li>
<li><b>휴일 + 야간</b>: 휴일 가산에 야간 50%를 더합니다. 8시간 이내는 2배, 8시간 초과는 2.5배입니다.</li>
<li><b>휴일 + 연장</b>: 휴일 가산율만 적용합니다. 8시간을 넘긴 시간의 100% 가산에 연장분이 이미 들어 있으므로 연장 칸에 다시 넣지 않습니다.</li>
</ul>
<p>야간 칸의 금액에는 가산분 50%만 들어갑니다. 야간에 일한 시간의 기본 시급은 원래 임금이나 연장·휴일수당에 이미 들어 있기 때문입니다.</p>
<h2>예시</h2>
<p>통상시급이 12,000원이고 한 달에 연장 10시간, 야간 3시간, 휴일 하루 10시간(8시간 + 초과 2시간)을 일했다면 다음과 같습니다.</p>
<ul>
<li>연장: 12,000 × 10 × 1.5 = 180,000원</li>
<li>야간: 12,000 × 3 × 0.5 = 18,000원</li>
<li>휴일: 12,000 × 8 × 1.5 + 12,000 × 2 × 2 = 192,000원</li>
<li>합계: <b>390,000원</b></li>
</ul>
<h2>월급제의 통상시급</h2>
<p>주 40시간 근무라면 보통 월 통상임금을 209시간으로 나눕니다. 월 통상임금이 2,508,000원이면 2,508,000 ÷ 209 = 12,000원입니다. 기본급 외에 정기적으로 받는 수당이 통상임금에 들어가는지는 임금 항목마다 다릅니다.</p>
<h2>주의할 점</h2>
<ul>
<li>상시 근로자 5명 미만 사업장에는 제56조가 적용되지 않습니다. 이 경우 근로계약이나 취업규칙에 따로 정한 것이 없으면 일한 시간만큼의 시급만 계산합니다.</li>
<li>휴일 8시간 기준은 하루마다 따로 봅니다. 휴일에 이틀 동안 6시간씩 일했다면 8시간 이내 칸에 12를 넣고 초과 칸은 0으로 둡니다.</li>
<li>연장근로는 원칙적으로 1일 8시간 또는 1주 40시간을 넘긴 시간입니다. 같은 시간을 하루 기준과 한 주 기준으로 두 번 세지 마세요.</li>
<li>휴일근로는 주휴일처럼 법이나 회사 규정으로 정한 휴일에 일한 경우입니다. 단순히 근무가 없는 휴무일에 일했다면 휴일근로가 아니라 연장근로일 수 있습니다.</li>
<li>근로자대표와 서면으로 합의했다면 수당 대신 보상 휴가를 받을 수 있습니다(근로기준법 제57조).</li>
<li>결과는 세금과 4대보험을 빼기 전 금액이며 참고용입니다. 정확한 금액은 회사나 고용노동부에서 확인하세요.</li>
</ul>`,
    sources: [
      { label: '근로기준법 제56조 (연장·야간 및 휴일 근로)', url: 'https://www.law.go.kr/법령/근로기준법/제56조' },
      { label: '근로기준법 시행령 제7조 별표 1 (5명 미만 사업장 적용 범위)', url: 'https://www.law.go.kr/법령/근로기준법시행령' },
      { label: '고용노동부 빠른인터넷상담 (야간근로 중복 가산 답변)', url: 'https://www.moel.go.kr/minwon/fastcounsel/fastcounselView.do?inetDcssMngId=202511270328517700859' },
    ],
  },
  {
    slug: 'loan-interest',
    module: 'loan.js',
    fn: 'loan',
    title: '대출 이자 계산기 (원리금균등·원금균등·만기일시 비교)',
    h1: '대출 이자 계산기',
    description: '대출 금액, 연 금리, 기간을 넣으면 상환 방식별 월 납입액과 총이자를 계산하고 회차별 상환표를 보여 줍니다.',
    category: '금융·대출',
    checked: '2026-12-23',
    inputs: [
      { id: 'principal', label: '대출 금액 (원)', type: 'number', default: 100000000, step: 1000000 },
      { id: 'annualRate', label: '연 금리 (%)', type: 'number', default: 4.5, step: 0.01 },
      { id: 'months', label: '기간 (개월)', type: 'number', default: 360, step: 1, integer: true },
      { id: 'method', label: '상환 방식', type: 'select', default: 'equal-payment', options: [
        ['equal-payment', '원리금균등'], ['equal-principal', '원금균등'], ['bullet', '만기일시'],
      ] },
    ],
    outputs: [
      { key: 'firstPayment', label: '첫 달 납입액', format: 'won', main: true },
      { key: 'lastPayment', label: '마지막 달 납입액', format: 'won' },
      { key: 'totalInterest', label: '총이자', format: 'won' },
      { key: 'totalPayment', label: '총 상환액', format: 'won' },
      { key: 'rows', label: '회차별 상환표', format: 'table', columns: [
        ['n', '회차'], ['payment', '납입액'], ['principal', '원금'], ['interest', '이자'], ['balance', '잔액'],
      ] },
    ],
    body: `
<h2>상환 방식 차이</h2>
<ul>
<li><b>원리금균등</b>: 매달 같은 금액을 냅니다. 초반에는 이자 비중이 크고 뒤로 갈수록 원금 비중이 커집니다.</li>
<li><b>원금균등</b>: 매달 같은 원금에 남은 잔액 이자를 더해 냅니다. 첫 달 부담이 가장 크고 총이자는 원리금균등보다 적습니다.</li>
<li><b>만기일시</b>: 매달 이자만 내고 마지막 달에 원금을 한 번에 갚습니다. 총이자가 가장 많습니다.</li>
</ul>
<h2>계산식 (원리금균등)</h2>
<p><b>월 납입액 = 원금 × r ÷ (1 − (1 + r)<sup>−n</sup>)</b>, r = 연 금리 ÷ 12, n = 개월 수</p>
<h2>주의할 점</h2>
<p>실제 대출은 거치기간, 중도상환수수료, 변동금리, 일할 계산 때문에 금액이 조금 다를 수 있습니다. 이 계산 결과는 비교용 참고 값입니다.</p>`,
    sources: [
      { label: '금융감독원 금융소비자 정보포털 파인', url: 'https://fine.fss.or.kr' },
    ],
  },
  {
    slug: 'age',
    module: 'age.js',
    fn: 'age',
    title: '만 나이 계산기 (연 나이·살아온 날·다음 생일까지)',
    h1: '만 나이 계산기',
    description: '생년월일을 넣으면 오늘 기준 만 나이와 연 나이, 살아온 날 수, 다음 생일까지 남은 날을 계산합니다. 2023년 만 나이 통일법 기준입니다.',
    category: '날짜·생활',
    checked: '2026-12-23',
    inputs: [
      { id: 'birth', label: '생년월일', type: 'date', default: '1990-05-15' },
      { id: 'base', label: '기준일', type: 'date', default: 'today' },
    ],
    outputs: [
      { key: 'international', label: '만 나이', format: 'age', main: true },
      { key: 'yearAge', label: '연 나이 (현재 연도 − 출생 연도)', format: 'age' },
      { key: 'daysLived', label: '살아온 날', format: 'days' },
      { key: 'daysToBirthday', label: '다음 생일까지', format: 'days' },
    ],
    body: `
<h2>만 나이 계산 방법</h2>
<p>기준일 연도에서 출생 연도를 뺀 뒤, 올해 생일이 아직 지나지 않았으면 1을 더 뺍니다. 2023년 6월 28일부터 법령과 계약서의 나이는 특별한 규정이 없으면 만 나이로 봅니다.</p>
<h2>연 나이는 언제 쓰나요?</h2>
<p>병역법과 청소년보호법 등 일부 법은 지금도 현재 연도에서 출생 연도를 뺀 연 나이를 씁니다.</p>
<h2>2월 29일생은?</h2>
<p>평년에는 2월 29일이 없으므로 3월 1일에 나이가 한 살 오르는 것으로 계산합니다.</p>
<h2>예시</h2>
<p>1990년 5월 15일생은 2026년 5월 14일에는 만 35세이고, 생일인 5월 15일부터 만 36세입니다. 같은 해 연 나이는 생일과 관계없이 2026 − 1990 = 36세입니다.</p>`,
    sources: [
      { label: '민법 제158조 (나이의 계산과 표시)', url: 'https://www.law.go.kr/법령/민법' },
    ],
  },
  {
    slug: 'pyeong',
    module: 'pyeong.js',
    fn: 'pyeong',
    title: '평수 계산기 (평 ↔ 제곱미터 변환)',
    h1: '평수 계산기',
    description: '평을 제곱미터(㎡)로, 제곱미터를 평으로 바로 바꿉니다. 아파트 전용면적과 공급면적 차이도 함께 설명합니다.',
    category: '날짜·생활',
    checked: '2026-12-23',
    inputs: [
      { id: 'value', label: '면적', type: 'number', default: 84, step: 0.01 },
      { id: 'unit', label: '입력 단위', type: 'select', default: 'm2', options: [['m2', '제곱미터(㎡)'], ['pyeong', '평']] },
    ],
    outputs: [
      { key: 'pyeong', label: '평', format: 'pyeong', main: true },
      { key: 'm2', label: '제곱미터', format: 'm2' },
    ],
    body: `
<h2>환산 기준</h2>
<p><b>1평 = 400 ÷ 121 ㎡ ≈ 3.3058㎡</b>, 1㎡ ≈ 0.3025평</p>
<h2>"84㎡가 34평"인 이유</h2>
<p>아파트 분양 광고의 평형은 보통 <b>공급면적</b>(전용면적 + 계단·복도 같은 주거공용면적) 기준입니다. 전용 84㎡를 그대로 바꾸면 약 25.4평이지만, 공용면적을 더한 공급면적이 약 112㎡라서 34평형이라고 부릅니다.</p>
<h2>주의할 점</h2>
<p>법정 계량 단위는 제곱미터이며, 평은 관습적으로만 씁니다. 계약서와 등기부는 ㎡ 기준으로 확인하세요.</p>
<h2>자주 찾는 면적</h2>
<ul>
<li>전용 59㎡ ≈ 17.8평 (보통 24평형으로 부릅니다)</li>
<li>전용 84㎡ ≈ 25.4평 (보통 33~34평형으로 부릅니다)</li>
<li>원룸 20㎡ ≈ 6.0평</li>
</ul>`,
    sources: [
      { label: '계량에 관한 법률', url: 'https://www.law.go.kr/법령/계량에관한법률' },
    ],
  },
  {
    slug: 'annual-leave',
    module: 'annual-leave.js',
    fn: 'annualLeave',
    title: '연차 계산기 (입사일 기준 발생 연차·근속 가산)',
    h1: '연차 계산기',
    description: '입사일과 기준일을 넣으면 근로기준법 제60조에 따라 지금 발생한 연차 일수, 입사 후 누적 연차, 다음 연차 발생일을 계산합니다. 1년 미만 월 연차와 근속 가산도 반영합니다.',
    category: '근로·급여',
    checked: '2026-12-23',
    inputs: [
      { id: 'start', label: '입사일', type: 'date', default: '2022-03-02' },
      { id: 'base', label: '기준일', type: 'date', default: 'today' },
    ],
    outputs: [
      { key: 'leave', label: '현재 연차 연도에 발생한 연차', format: 'days', main: true },
      { key: 'service', label: '근속 기간', format: 'text' },
      { key: 'nextDate', label: '다음 연차 발생일', format: 'text' },
      { key: 'nextDays', label: '다음에 발생하는 연차', format: 'days' },
      { key: 'firstYear', label: '1년 미만 기간의 월 연차 (최대 11일)', format: 'days' },
      { key: 'total', label: '입사 후 발생한 연차 합계', format: 'days' },
    ],
    body: `
<h2>연차가 생기는 기준</h2>
<ul>
<li><b>1년 미만</b>: 1개월 개근할 때마다 1일씩, 최대 11일이 생깁니다.</li>
<li><b>1년 이상</b>: 1년간 80% 이상 출근하면 15일이 생깁니다.</li>
<li><b>3년 이상</b>: 최초 1년을 넘는 근속 2년마다 1일을 더합니다. 총 연차는 25일을 넘지 않습니다.</li>
</ul>
<p><b>근속 n년차 연차 = 15 + (n − 1) ÷ 2의 몫</b>, 최대 25일. 연차는 근로 기간을 채운 다음 날 생기므로, 입사일과 같은 날짜가 발생일입니다.</p>
<h2>예시</h2>
<p>2020년 3월 2일에 입사했다면 1년차(2021-03-02) 15일, 2년차 15일, 3년차 16일, 4년차 16일, 5년차 17일, 6년차(2026-03-02) 17일이 생기고, 2027년 3월 2일에는 18일이 생깁니다. 첫해에 생긴 월 연차 11일을 더하면 2026년 12월까지 생긴 연차는 모두 107일입니다.</p>
<h2>회계연도 기준으로 주는 회사</h2>
<p>회사가 1월 1일 같은 회계연도 기준으로 연차를 한꺼번에 주는 경우가 많습니다. 이때 중간 입사자는 첫해 연차를 근무 기간에 비례해 받고, 퇴직할 때 입사일 기준으로 다시 계산해 더 적게 받았다면 그 차이를 정산합니다. 이 계산기는 입사일 기준으로만 계산합니다.</p>
<h2>주의할 점</h2>
<ul>
<li>출근율 80% 이상, 매달 개근을 가정합니다. 출근율이 80% 미만인 해에는 1개월 개근마다 1일만 생깁니다.</li>
<li>상시 근로자 5명 미만 사업장과 1주 소정근로시간 15시간 미만 근로자에게는 연차 규정이 적용되지 않습니다.</li>
<li>1년 근로를 마친 다음 날 15일이 생기므로, 딱 1년만 근무하고 퇴직하면 15일은 생기지 않습니다.</li>
<li>연차는 1년 안에 쓰지 않으면 소멸하고, 쓰지 못한 일수는 보통 연차수당으로 정산합니다. 회사가 법에 따른 사용 촉진(근로기준법 제61조)을 했다면 수당이 없을 수 있습니다.</li>
<li>결과는 참고용입니다. 정확한 일수는 회사 취업규칙이나 고용노동부에서 확인하세요.</li>
</ul>`,
    sources: [
      { label: '근로기준법 제60조 (연차 유급휴가)', url: 'https://www.law.go.kr/법령/근로기준법/제60조' },
      { label: '근로기준법 시행령 제7조 별표 1 (5명 미만 사업장 적용 범위)', url: 'https://www.law.go.kr/법령/근로기준법시행령' },
    ],
  },
  {
    slug: 'd-day',
    module: 'dday.js',
    fn: 'dday',
    title: '디데이 계산기 (D-day·남은 날·100일 기념일)',
    h1: '디데이 계산기',
    description: '기준일과 목표일을 넣으면 D-day 표시와 남은 날 또는 지난 날 수, 당일 포함 날 수, 몇 주 며칠인지를 계산합니다. 100일 같은 기념일 날짜도 함께 구합니다.',
    category: '날짜·생활',
    checked: '2026-12-24',
    inputs: [
      { id: 'base', label: '기준일 (보통 오늘)', type: 'date', default: 'today' },
      { id: 'target', label: '목표일', type: 'date', default: '2027-01-01' },
      { id: 'nth', label: '기준일을 1일째로 셀 때 며칠째 되는 날', type: 'number', default: 100, step: 1, integer: true },
    ],
    outputs: [
      { key: 'label', label: '디데이', format: 'text', main: true },
      { key: 'days', label: '남은 날 또는 지난 날 (당일 미포함)', format: 'days' },
      { key: 'inclusive', label: '기준일과 목표일을 모두 센 날 수 (당일 포함)', format: 'days' },
      { key: 'weeks', label: '주 단위로 바꾸면', format: 'text' },
      { key: 'targetDay', label: '목표일 요일', format: 'text' },
      { key: 'nthDate', label: '기준일부터 며칠째 되는 날', format: 'text' },
    ],
    body: `
<h2>계산 방법</h2>
<p><b>디데이 = 목표일 − 기준일</b>. 목표일이 미래면 D-30처럼 남은 날을, 오늘이면 D-Day를, 이미 지났으면 D+5처럼 지난 날을 표시합니다.</p>
<p>민법 제157조는 기간을 일 단위로 정할 때 첫날을 넣지 않고 센다고 정합니다. 디데이도 같은 방식이라서 오늘이 12월 24일이고 목표일이 다음 해 1월 1일이면 D-8입니다.</p>
<h2>당일 포함과 미포함</h2>
<ul>
<li><b>당일 미포함</b>: 시험·마감일처럼 "며칠 남았나"를 셀 때 씁니다. 위 예시는 8일입니다.</li>
<li><b>당일 포함</b>: 시작한 날을 1일째로 세는 방식입니다. 연애·금연·아기 100일처럼 기념일을 셀 때 씁니다. 위 예시는 9일입니다.</li>
</ul>
<h2>100일 기념일 예시</h2>
<p>2026년 12월 24일을 1일째로 세면 100일째는 99일 뒤인 2027년 4월 2일(금)입니다. "며칠째 되는 날" 칸에 200, 365, 1000을 넣으면 다른 기념일도 구할 수 있습니다.</p>
<h2>주의할 점</h2>
<ul>
<li>윤년의 2월 29일도 하루로 셉니다.</li>
<li>법정 기한은 마지막 날이 토요일이나 공휴일이면 그다음 날까지 늘어납니다(민법 제161조). 이 계산기는 달력 날짜만 셉니다.</li>
<li>세금 신고나 소송 기한처럼 법적 효력이 있는 기한은 참고용으로만 보고, 정확한 날짜는 해당 기관에서 확인하세요.</li>
</ul>`,
    sources: [
      { label: '민법 제157조 (기간의 기산점)', url: 'https://www.law.go.kr/법령/민법/제157조' },
      { label: '민법 제161조 (공휴일 등과 기간의 만료점)', url: 'https://www.law.go.kr/법령/민법/제161조' },
    ],
  },
  {
    slug: 'week-number',
    module: 'week-number.js',
    fn: 'weekNumber',
    title: '주차 계산기 (오늘 몇 주차·ISO 주 번호·올해 주차 달력)',
    h1: '주차 계산기',
    description: '오늘이나 원하는 날짜가 그 해 몇 주차인지 계산합니다. 국가표준 ISO 8601 주 번호와 1월 1일 기준 주차, 그 주의 기간, 몇 월 몇째 주인지, 1년 전체 주차 달력을 함께 보여 줍니다.',
    category: '날짜·생활',
    checked: '2026-12-24',
    inputs: [
      { id: 'date', label: '날짜 (기본값은 오늘)', type: 'date', default: 'today' },
      { id: 'system', label: '주차를 세는 방식', type: 'select', default: 'iso', options: [
        ['iso', 'ISO 8601 · 국가표준 (월요일 시작, 첫 목요일이 든 주가 1주차)'],
        ['sun', '1월 1일이 든 주가 1주차 (일요일 시작, 엑셀 WEEKNUM 기본)'],
        ['mon', '1월 1일이 든 주가 1주차 (월요일 시작)'],
      ] },
    ],
    outputs: [
      { key: 'label', label: '주차', format: 'text', main: true },
      { key: 'range', label: '그 주의 기간', format: 'text' },
      { key: 'monthWeek', label: '몇 월 몇째 주', format: 'text' },
      { key: 'weekday', label: '요일', format: 'text' },
      { key: 'totalWeeks', label: '그 해 전체 주 수', format: 'text' },
      { key: 'dayOfYear', label: '1월 1일부터 몇 번째 날', format: 'days' },
      { key: 'daysLeft', label: '그 해 남은 날 (당일 미포함)', format: 'days' },
      { key: 'rows', label: '1년 주차 달력', format: 'table', unit: '주', columns: [
        ['n', '주차'], ['start', '시작일'], ['end', '종료일'],
      ] },
    ],
    body: `
<h2>주차를 세는 방법</h2>
<p>주차를 세는 방법은 하나가 아닙니다. 이 계산기는 세 가지 방식 가운데 고를 수 있고, 기본값은 국제표준이자 국가표준(KS X ISO 8601-1)인 ISO 8601 방식입니다.</p>
<ul>
<li><b>ISO 8601 (기본값)</b>: 주는 월요일에 시작해 일요일에 끝납니다. 그 해의 첫 목요일이 든 주, 곧 1월 4일이 든 주가 1주차입니다. 엑셀의 ISOWEEKNUM 함수, WEEKNUM 함수의 21번 방식과 결과가 같습니다.</li>
<li><b>1월 1일이 든 주가 1주차 (일요일 시작)</b>: 벽걸이 달력의 첫 줄을 1주차로 세는 방식입니다. 엑셀 WEEKNUM 함수의 기본값(1번)과 같습니다.</li>
<li><b>1월 1일이 든 주가 1주차 (월요일 시작)</b>: 엑셀 WEEKNUM 함수의 2번 방식과 같습니다.</li>
</ul>
<h2>1년은 52주일까, 53주일까</h2>
<p>1년은 365일(윤년은 366일)이라 52주를 채우고 1~2일이 남습니다. 그래서 ISO 방식에서는 대부분의 해가 52주이고, 1월 1일이 목요일인 해와 1월 1일이 수요일인 윤년은 53주입니다. 2026년은 1월 1일이 목요일이라 53주차까지 있고, 2027년은 52주차까지 있습니다.</p>
<p>1월 1일 기준 방식은 연초와 연말에 7일이 안 되는 주가 생기기 때문에 항상 53주이고, 토요일에 시작하는 윤년(월요일 시작 방식이면 일요일에 시작하는 윤년)은 54주까지 생깁니다.</p>
<h2>새해 첫날이 지난해 주차에 들어가는 경우</h2>
<p>ISO 방식에서는 1월 1~3일이 지난해의 마지막 주에 들어갈 수 있습니다. 예를 들어 2027년 1월 1일(금)은 2026년 53주차입니다. 반대로 12월 29~31일이 다음 해 1주차가 되기도 합니다. 결과의 "주차"에 연도를 함께 적는 이유입니다.</p>
<h2>몇 월 몇째 주</h2>
<p>ISO 방식을 고르면 그 주의 목요일이 속한 달을 기준으로 몇째 주인지 셉니다. 한 주 7일 가운데 4일 이상이 들어 있는 달에 그 주를 넣는 셈입니다. 1월 1일 기준 방식을 고르면 달력처럼 그 달 1일이 든 주를 첫째 주로 셉니다. 이 방식에서는 달에 따라 여섯째 주까지 생깁니다.</p>
<h2>예시</h2>
<p>2026년 12월 24일(목)은 ISO 방식으로 2026년 52주차이고, 그 주는 12월 21일(월)부터 27일(일)까지입니다. 그 주의 목요일이 12월의 넷째 목요일이므로 12월 넷째 주이며, 1월 1일부터 358번째 날입니다.</p>
<h2>주의할 점</h2>
<ul>
<li>일요일 시작 방식을 쓰는 프로그램과 ISO 방식을 쓰는 프로그램은 연초·연말의 주차가 한 주씩 어긋날 수 있습니다. 함께 일하는 곳이 어떤 기준을 쓰는지 먼저 맞추세요.</li>
<li>회사나 기관이 정한 주차 기준이 따로 있으면 그 기준을 따르세요. 이 계산기는 달력 날짜만 계산하며 공휴일이나 근무일은 반영하지 않습니다.</li>
</ul>`,
    sources: [
      { label: 'KS X ISO 8601-1 날짜 및 시간 표기 제1부: 기본 규칙 (e나라 표준인증)', url: 'https://www.standard.go.kr/KSCI/standardIntro/getStandardSearchView.do?ksNo=KSXISO8601-1' },
      { label: 'WEEKNUM 함수의 두 가지 주 번호 시스템 (Microsoft Learn)', url: 'https://learn.microsoft.com/ko-kr/dax/weeknum-function-dax' },
    ],
  },
  {
    slug: 'percent',
    module: 'percent.js',
    fn: 'percent',
    title: '퍼센트 계산기 (A의 B%·몇 퍼센트·증감률)',
    h1: '퍼센트 계산기',
    description: 'A의 B%가 얼마인지, A가 B의 몇 퍼센트인지, A에서 B로 몇 퍼센트 늘거나 줄었는지를 한 페이지에서 계산합니다. 계산식과 퍼센트포인트와의 차이도 함께 설명합니다.',
    category: '날짜·생활',
    checked: '2026-12-24',
    inputs: [
      { id: 'mode', label: '계산 종류', type: 'select', default: 'of', options: [
        ['of', 'A의 B%는 얼마? (A × B ÷ 100)'],
        ['ratio', 'A는 B의 몇 %? (A ÷ B × 100)'],
        ['change', 'A에서 B로 몇 % 증감? ((B − A) ÷ A × 100)'],
      ] },
      { id: 'a', label: 'A (전체 값·부분 값·처음 값)', type: 'number', default: 200, step: 'any' },
      { id: 'b', label: 'B (퍼센트·전체 값·나중 값)', type: 'number', default: 15, step: 'any' },
    ],
    outputs: [
      { key: 'result', label: '결과', format: 'text', main: true },
      { key: 'sentence', label: '풀어 쓰면', format: 'text' },
      { key: 'formula', label: '계산식', format: 'text' },
    ],
    body: `
<h2>세 가지 계산식</h2>
<p>퍼센트(%)는 전체를 100으로 보았을 때의 비율, 곧 100분의 몇인지를 나타내는 단위입니다. 위의 "계산 종류"에서 원하는 계산을 고르세요.</p>
<ul>
<li><b>A의 B%는 얼마?</b> = A × B ÷ 100. 예: 200의 15%는 200 × 15 ÷ 100 = 30입니다.</li>
<li><b>A는 B의 몇 %?</b> = A ÷ B × 100. 예: 50은 200의 50 ÷ 200 × 100 = 25%입니다.</li>
<li><b>A에서 B로 몇 % 증감?</b> = (B − A) ÷ A × 100. 예: 100에서 125로 늘면 (125 − 100) ÷ 100 × 100 = 25% 증가입니다.</li>
</ul>
<h2>생활 속 예시</h2>
<ul>
<li>월급 300만 원의 10%를 저축하려면 300만 × 10 ÷ 100 = 30만 원입니다.</li>
<li>시험 80문제 가운데 68문제를 맞혔다면 68 ÷ 80 × 100 = 85%입니다.</li>
<li>전기요금이 5만 원에서 4만 원으로 줄었다면 (4만 − 5만) ÷ 5만 × 100 = −20%, 곧 20% 감소입니다.</li>
</ul>
<h2>증감률을 계산할 때 주의할 점</h2>
<ul>
<li>기준은 <b>처음 값(A)</b>입니다. 100에서 125는 25% 증가지만, 125에서 100은 20% 감소입니다. 올랐다가 같은 비율만큼 내려도 처음 값으로 돌아가지 않습니다.</li>
<li>2배가 되면 100% 증가, 절반이 되면 50% 감소입니다.</li>
<li>처음 값이 0이면 증감률을 구할 수 없습니다.</li>
</ul>
<h2>퍼센트와 퍼센트포인트(%p)</h2>
<p>이미 퍼센트로 나타낸 값끼리 비교할 때는 둘을 구분해야 합니다. 금리가 2%에서 3%로 오르면 차이는 <b>1퍼센트포인트(1%p)</b>이고, 증감률로는 (3 − 2) ÷ 2 × 100 = <b>50% 증가</b>입니다. 금리·실업률·득표율 기사에서 %p를 쓰는 이유입니다.</p>
<p>결과는 소수점 넷째 자리에서 반올림해 보여 줍니다. 세금·이자처럼 금액이 걸린 계산은 참고용으로 보고, 정확한 금액은 해당 기관에서 확인하세요.</p>`,
    sources: [
      { label: '표준국어대사전 "퍼센트" (국립국어원)', url: 'https://kdict.korean.go.kr/standard/search/searchView.do?wordNo=497971&searchKeywordTo=3' },
    ],
  },
];
