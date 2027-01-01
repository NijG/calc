# 생활 계산기 정적 사이트 (PoC)

외부 의존성 없이 Node.js 내장 모듈만 쓴다. 아이디어 검토는 [IDEAS.md](IDEAS.md).

## 명령

| 명령 | 하는 일 |
|---|---|
| `npm test` | 계산 함수 테스트 + 모든 페이지가 빌드 규칙을 지키는지 확인 |
| `npm run build` | `dist/`에 배포용 정적 사이트 생성 (광고 설정이 없으면 광고 자리 없음) |
| `npm run dev` | 광고 자리를 점선으로 보여 주는 빌드 후 http://127.0.0.1:4040 실행 |

## 구조

- `lib/<name>.js` 계산 함수. 브라우저와 테스트가 같은 파일을 쓴다.
- `site/pages.mjs` 페이지 정의(제목, 설명, 입력, 출력, 본문, 근거).
- `site/tools.mjs` 딸깍 도구 정의. 화면 동작은 `client/tools/<slug>.js`.
- `site/leftover-homes.mjs`, `site/leftover-homes-page.mjs` 무순위 청약 일정(`/jupjup/`). `site/free-games*.mjs` 무료 게임. `site/hidden-money.mjs` 숨은 돈 찾기.
- `site/indexnow.mjs` 배포 뒤 바뀐 주소를 검색엔진에 알림. `site/health.mjs` 공개된 사이트 점검.
- `site/info.mjs` 안내 페이지(`/about/` 사이트 소개, `/privacy/` 개인정보처리방침). 광고 심사에 필요하다. 광고를 켜거나 수집하는 정보가 바뀌면 개인정보처리방침과 `updated`를 고친다.
- `client/app.js` 페이지의 폼을 계산 함수에 연결하는 공통 스크립트. `client/lcd.js` 액정 숫자(빌드와 브라우저 공용), `client/home.js` 첫 화면의 날짜와 찾기.
- `site/style.css` 탁상용 계산기 모양의 디자인. 원칙은 CLAUDE.md의 "화면 디자인"에 있다.
- `build.mjs` 페이지 HTML, `sitemap.xml`, `robots.txt`, 구조화 데이터(JSON-LD) 생성. 계산기 페이지 아래에 "함께 쓰는 계산기"(같은 분류 먼저, 4개)를, 모든 페이지 하단에 소개·개인정보처리방침·문의 링크를 넣는다. `validate()`가 아래 규칙을 검사한다.
- `site.config.json` 사이트 이름, 배포 주소(`baseUrl`), 문의 주소(`contactUrl`, GitHub 이슈), 검색 엔진 인증, 광고 설정.

## 페이지 규칙 (build.mjs `validate`)

- slug는 소문자·숫자·하이픈, 중복 금지
- title 60자 이하, description 50~160자
- 설명 본문 300자 이상 (얇은 페이지 방지)
- 근거 링크 1개 이상
- `test/<slug>.test.js`가 있어야 빌드된다

## 배포와 자동화

- 사이트: https://nijg.github.io/calc/ (저장소 NijG/calc, `main` push → GitHub Actions가 테스트·빌드·배포)
- Claude Code 예약 작업 `calc-site-daily`가 하루 두 번(약 11:40, 23:40 KST) TOPICS.md에서 계산기나 딸깍 도구를 1개씩 추가한다. 월요일 오전 실행은 `site/health.mjs`로 먼저 점검하고 고칠 것이 있으면 그것부터 고친다. 남은 주제가 5개 미만이면 새 주제 10개를 TOPICS.md에 보탠다. 규칙은 CLAUDE.md.
- 검색 등록 (2026-12-24 완료, 사이트맵 제출과 수집 요청까지):
  - Google Search Console: URL 접두어 속성 `https://nijg.github.io/calc/`, 인증 코드는 `site.config.json`의 `verification.google`.
  - 네이버 서치어드바이저: 호스트 단위만 받으므로 `https://nijg.github.io`로 등록했다. 인증 태그는 별도 저장소 NijG/nijg.github.io(`E:\nijg.github.io`)의 `index.html`에 있다. 그 저장소의 `robots.txt`가 호스트 전체에 적용되며 `/calc/sitemap.xml`을 알린다(`/calc/robots.txt`는 크롤러가 읽지 않는다).
- 사용자가 할 일:
  - 애드센스: 2026-12-24 계정을 만들고 게시자 ID(`ca-pub-9348526123349639`)를 `site.config.json`의 `ads`에 넣었다. 계산기 페이지와 최상위 페이지에 코드가 있고, `ads.txt`는 NijG/nijg.github.io 저장소 루트에 있다(github.io는 공개 접미사 목록에 있어서 애드센스 사이트는 `nijg.github.io`). 검토 요청은 계산기가 20개쯤 되는 2026-12-31 무렵에 사용자가 한다. 승인되면 자동 광고를 켜고 세금 정보(W-8BEN)를 낸다.
