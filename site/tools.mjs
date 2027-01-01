// 딸깍 도구: 법령이나 기준 자료 없이, 브라우저 안에서 바로 끝나는 도구.
// 항목마다 client/tools/<slug>.js(화면 동작), lib/<이름>.js(계산), test/<slug>.test.js(검사)를 함께 만든다.
// form의 입력 칸은 계산기와 같은 모양(div.field > label + input)을 쓰고, 결과는 #tool-lcd와 #tool-result에 쓴다.

const row = (label, id, value) => `<div class="row"><span>${label}</span><b id="${id}">${value}</b></div>`;

export const tools = [
  {
    slug: 'char-count',
    title: '글자 수 세기 (공백 포함·제외, 바이트, 원고지)',
    h1: '글자 수 세기',
    hint: '공백 제외, 바이트까지',
    description: '글을 붙여 넣으면 공백을 포함한 글자 수와 제외한 글자 수, 바이트, 낱말 수, 200자 원고지 장수를 바로 셉니다. 자기소개서 글자 수 제한까지 얼마나 남았는지도 보여 줍니다.',
    checked: '2027-01-01',
    lcd: ['글자 수 (공백 포함)', '0자'],
    form: `<div class="field"><label for="f-text">글</label><textarea id="f-text" name="text" rows="9" placeholder="여기에 글을 쓰거나 붙여 넣으세요"></textarea></div>
<div class="field"><label for="f-limit">글자 수 제한 <small>없으면 비워 두세요</small></label><input id="f-limit" name="limit" type="number" inputmode="numeric" min="0" placeholder="500"></div>
<div class="field"><button class="key" type="button" id="clear"><b>모두 지우기</b></button></div>`,
    result: row('글자 수 (공백 제외)', 'no-space', '0자') + row('바이트 (한글 2바이트)', 'euckr', '0바이트') + row('바이트 (UTF-8, 한글 3바이트)', 'utf8', '0바이트') + row('낱말 수', 'words', '0개') + row('줄 수', 'lines', '0줄') + row('200자 원고지', 'paper', '0장'),
    body: `
<h2>어떻게 세나요</h2>
<ul>
<li><b>공백 포함</b> 띄어쓰기를 한 글자로 셉니다. 줄바꿈은 글자로 세지 않고 줄 수로 따로 보여 줍니다.</li>
<li><b>공백 제외</b> 띄어쓰기와 탭을 빼고 셉니다.</li>
<li><b>이모지</b> 여러 기호가 합쳐진 이모지도 눈에 보이는 대로 한 글자로 셉니다.</li>
</ul>
<h2>바이트는 왜 두 가지인가요</h2>
<p>채용 사이트나 공공기관 양식은 한글 한 글자를 2바이트로 세는 곳이 많습니다. 요즘 프로그램에서 쓰는 UTF-8 방식은 한글 한 글자가 3바이트입니다. 제출하는 곳에 적힌 기준을 보고 맞는 줄을 확인하세요. "가나다 abc"는 공백을 포함해 7글자이고, 한글 2바이트 방식으로 10바이트, UTF-8로 13바이트입니다.</p>
<h2>주의할 점</h2>
<ul>
<li>줄바꿈을 1글자나 2바이트로 세는 곳도 있습니다. 제한에 딱 맞춰 쓸 때는 몇 글자 여유를 두세요.</li>
<li>원고지 장수는 글자 수를 200으로 나눈 값입니다. 실제 원고지에서는 문단을 바꿀 때 빈칸이 생겨서 더 늘어납니다.</li>
</ul>`,
  },
  {
    slug: 'image-resize',
    title: '사진 용량 줄이기 (JPG·PNG, 여러 장, 업로드 없음)',
    h1: '사진 용량 줄이기',
    hint: '여러 장 한 번에',
    description: '사진을 고르면 크기와 용량을 줄여 줍니다. 500KB나 1MB처럼 올릴 수 있는 용량이 정해진 곳에 맞추기 좋습니다. 사진을 서버로 보내지 않고 이 브라우저 안에서 처리합니다.',
    checked: '2027-01-01',
    lcd: ['줄인 뒤 용량', '0KB'],
    form: `<div class="field" id="drop"><label for="f-files">사진 <small>여러 장 가능</small></label><input id="f-files" name="files" type="file" accept="image/*" multiple></div>
<div class="field"><label for="f-bytes">목표 용량 <small>한 장마다</small></label><select id="f-bytes" name="bytes"><option value="0">정하지 않음</option><option value="5120">5MB 이하</option><option value="2048">2MB 이하</option><option value="1024" selected>1MB 이하</option><option value="500">500KB 이하</option><option value="200">200KB 이하</option><option value="100">100KB 이하</option></select></div>
<div class="field"><label for="f-side">긴 쪽 길이</label><select id="f-side" name="side"><option value="0">원본 그대로</option><option value="2560">2,560px</option><option value="1920" selected>1,920px</option><option value="1280">1,280px</option><option value="800">800px</option></select></div>
<div class="field"><label for="f-type">저장 형식</label><select id="f-type" name="type"><option value="image/jpeg" selected>JPG</option><option value="image/webp">WebP</option></select></div>`,
    body: `
<h2>쓰는 방법</h2>
<ul>
<li>사진을 고르면 바로 줄여서 목록에 보여 줍니다. "저장"을 누르면 내 기기에 새 파일로 저장됩니다. 원본은 그대로 남습니다.</li>
<li>목표 용량을 정하면 그보다 작아질 때까지 화질을 낮추고, 그래도 크면 사진 크기를 함께 줄입니다.</li>
<li>원서 접수나 민원 첨부처럼 용량 제한이 적힌 곳이 있으면 그 값보다 작은 것을 고르세요.</li>
</ul>
<h2>사진이 서버로 올라가나요</h2>
<p>올라가지 않습니다. 사진을 읽고 줄이는 일을 모두 이 브라우저가 합니다. 인터넷을 끊어도 움직입니다. 신분증이나 통장 사본처럼 남에게 보이면 안 되는 사진도 밖으로 나가지 않습니다.</p>
<h2>알아 둘 점</h2>
<ul>
<li>줄인 사진에는 찍은 위치와 시간 정보가 남지 않습니다. 중고 거래에 사진을 올릴 때 집 위치가 드러날 걱정을 덜 수 있습니다.</li>
<li>JPG에는 투명한 배경이 없어서 투명한 부분은 흰색이 됩니다. 투명한 배경이 필요하면 WebP를 고르세요.</li>
<li>아이폰의 HEIC 사진은 사파리에서만 열립니다. 다른 브라우저에서는 JPG로 바꾼 사진을 골라 주세요.</li>
<li>한 번 줄인 사진은 원래 화질로 돌아가지 않으므로 원본을 지우지 마세요.</li>
</ul>`,
    note: '줄인 사진을 제출하기 전에 글자가 잘 보이는지 확인하세요.',
  },
  {
    slug: 'ladder',
    title: '사다리 게임 (사다리 타기, 2~12명 바로 시작)',
    h1: '사다리 게임',
    hint: '2~12명 사다리 타기',
    description: '이름과 결과를 넣으면 사다리를 그려 줍니다. 이름을 누르면 사다리를 타고 내려가 결과를 보여 줍니다. 커피 내기, 청소 당번, 발표 순서를 정할 때 쓰고, 누구나 확률이 같습니다.',
    checked: '2027-01-01',
    lcd: ['사다리에 오른 사람', '4명'],
    form: `<div class="field"><label for="f-names">이름 <small>한 줄에 하나, 쉼표도 가능</small></label><textarea id="f-names" name="names" rows="4">민수, 지영, 현우, 서연</textarea></div>
<div class="field"><label for="f-results">결과 <small>모자라면 꽝으로 채웁니다</small></label><textarea id="f-results" name="results" rows="3">당첨</textarea></div>
<div class="field"><button class="key hot" type="submit"><b>새 사다리 만들기</b></button></div>`,
    result: '<div id="board" class="ladder"></div><div id="found"></div><button class="key" type="button" id="all" hidden><b>결과 모두 보기</b></button>',
    body: `
<h2>쓰는 방법</h2>
<ul>
<li>이름을 2명부터 12명까지 적습니다. 번호로 하려면 "1-6"처럼 적어도 됩니다.</li>
<li>결과를 적습니다. 한 명만 뽑을 때는 "당첨" 하나만 적으면 나머지는 꽝이 됩니다. "1등, 2등, 3등"처럼 여러 개를 적어도 됩니다.</li>
<li>사다리 위의 이름을 누르면 줄을 타고 내려갑니다. 내려가는 동안 액정에는 그대로 내려가면 나올 결과가 보입니다.</li>
<li>기다리지 않고 바로 보려면 같은 이름을 한 번 더 누릅니다. 한꺼번에 보려면 "결과 모두 보기"를 누릅니다.</li>
</ul>
<h2>가로줄은 왜 처음에 안 보이나요</h2>
<p>미리 눈으로 따라가 볼 수 없게 가려 두었습니다. 가로줄은 내려가는 사람이 닿기 직전에 하나씩 나타납니다. 사다리는 처음 만들 때 정해지고 도중에 바뀌지 않습니다. 모두 내려가거나 "결과 모두 보기"를 누르면 가로줄이 전부 보이므로, 결과가 맞는지 손가락으로 따라가며 확인할 수 있습니다.</p>
<h2>자리에 따라 유리하거나 불리한가요</h2>
<p>아닙니다. 보통 사다리는 자기 자리 근처로 내려올 때가 많습니다. 6명 사다리에 가로줄 10개를 아무 데나 그으면, 맨 왼쪽에서 출발한 사람이 맨 왼쪽에 도착할 확률은 약 37%이고 맨 오른쪽에 도착할 확률은 약 1%입니다. 공평하다면 어디든 약 17%여야 합니다.</p>
<p>이 사다리는 누가 어디로 갈지를 먼저 같은 확률로 뽑고, 그 결과가 나오도록 가로줄을 긋습니다. 그래서 4명이면 어느 자리에서 출발해도 당첨될 확률이 똑같이 4분의 1입니다.</p>
<h2>주의할 점</h2>
<ul>
<li>"새 사다리 만들기"를 누르거나 이름과 결과를 고치면 사다리가 새로 만들어지고 앞의 결과는 사라집니다.</li>
<li>여러 사람이 함께 볼 때는 첫 번째 사다리로 정한다고 미리 약속하세요.</li>
</ul>`,
    note: '결과는 저장되지 않습니다. 필요하면 화면을 찍어 두세요.',
  },
  {
    slug: 'random-draw',
    title: '제비뽑기 (이름·번호 랜덤 추첨)',
    h1: '제비뽑기',
    hint: '이름이나 번호 추첨',
    description: '이름이나 번호를 넣고 누르면 겹치지 않게 무작위로 뽑습니다. 당번 정하기, 발표 순서, 선물 추첨에 쓸 수 있습니다. 모두 같은 확률이고 넣은 이름은 밖으로 나가지 않습니다.',
    checked: '2027-01-01',
    lcd: ['넣은 이름', '0개'],
    form: `<div class="field"><label for="f-names">이름이나 번호 <small>한 줄에 하나, 쉼표도 가능</small></label><textarea id="f-names" name="names" rows="7" placeholder="1-30">1-30</textarea></div>
<div class="field"><label for="f-count">뽑을 수</label><input id="f-count" name="count" type="number" inputmode="numeric" min="1" step="1" value="1"></div>
<div class="field"><button class="key hot" type="submit"><b>뽑기</b></button></div>`,
    body: `
<h2>쓰는 방법</h2>
<ul>
<li>이름을 한 줄에 하나씩 적습니다. "민수, 지영, 현우"처럼 쉼표로 이어 적어도 됩니다.</li>
<li>번호로 뽑으려면 "1-30"처럼 적습니다. 1부터 30까지 30개가 들어갑니다.</li>
<li>뽑을 수를 정하고 "뽑기"를 누릅니다. 뽑힌 차례대로 나오므로 발표 순서를 정할 때는 전체 인원수를 넣으면 됩니다.</li>
</ul>
<h2>정말 공평한가요</h2>
<p>브라우저가 암호를 만들 때 쓰는 난수로 뽑습니다. 목록의 위쪽이나 아래쪽이 더 잘 뽑히지 않고, 앞에서 나온 결과가 다음 결과에 영향을 주지 않습니다. 한 번 뽑힌 이름은 그 회차에서 다시 나오지 않습니다.</p>
<h2>주의할 점</h2>
<ul>
<li>같은 이름을 두 번 적으면 뽑힐 기회도 두 번입니다. 같은 이름의 다른 사람이 있으면 "지영A, 지영B"처럼 구별해서 적으세요.</li>
<li>누를 때마다 새로 뽑고 지난 결과는 남기지 않습니다. 여러 사람 앞에서 뽑을 때는 몇 번째 결과를 쓸지 먼저 정하고 화면을 함께 보세요.</li>
</ul>`,
    note: '결과는 저장되지 않습니다. 필요하면 화면을 찍어 두세요.',
  },
];
