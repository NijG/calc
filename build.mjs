// 정적 사이트 빌드: site/pages.mjs(계산기) + site/tools.mjs(딸깍 도구) + lib/*.js
// + free-games.json, leftover-homes.json(있으면, 배포할 때마다 새로 모음) → dist/
// 사용: node build.mjs [--dev]   (--dev면 광고 자리를 점선 상자로 보여 준다)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from './site/pages.mjs';
import { infoPages } from './site/info.mjs';
import { tools } from './site/tools.mjs';
import { FREE_GAMES, freeGamesBody, liveGames } from './site/free-games-page.mjs';
import { JUPJUP, jupjupBody, listedHomes } from './site/leftover-homes-page.mjs';
import { HIDDEN_MONEY, SERVICES, hiddenMoneyBody } from './site/hidden-money.mjs';
import { lcd } from './client/lcd.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const dev = process.argv.includes('--dev');
const CLIENT = ['app.js', 'lcd.js', 'home.js', 'free-games.js', 'jupjup.js', ...fs.readdirSync(path.join(root, 'client', 'tools')).map(f => `tools/${f}`)];
// 디자인이나 스크립트가 바뀌면 주소도 바뀌게 해서, 브라우저에 남은 옛 파일과 새 페이지가 섞이지 않게 한다.
const ver = crypto.createHash('sha1').update([path.join('site', 'style.css'), ...CLIENT.map(f => path.join('client', f)), ...fs.readdirSync(path.join(root, 'lib')).map(f => path.join('lib', f))].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('')).digest('hex').slice(0, 8);
// 스크립트가 불러오는 파일에도 같은 버전을 붙인다. 브라우저가 기억한 옛 계산 파일과 새 화면 파일이 섞이면 페이지가 멈춘다.
export const versionedJs = js => js.replace(/((?:\bfrom|\bimport\()\s*['"`]\.{1,2}\/[^'"`]+)(?=['"`])/g, `$1?v=${ver}`);
const versioned = html => html.replace(/((?:href|src)="[^"]*(?:style\.css|(?:app|home|free-games|jupjup|tools\/[a-z0-9-]+)\.js))"/g, `$1?v=${ver}"`);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const url = p => `${cfg.baseUrl.replace(/\/$/, '')}/${p}`;

export function validate(list) {
  const errors = [];
  const slugs = new Set();
  for (const p of list) {
    const at = `[${p.slug}]`;
    if (!/^[a-z0-9-]+$/.test(p.slug || '')) errors.push(`${at} slug는 소문자·숫자·하이픈만`);
    if (slugs.has(p.slug)) errors.push(`${at} slug 중복`);
    slugs.add(p.slug);
    if (!fs.existsSync(path.join(root, 'lib', p.module || ''))) errors.push(`${at} lib/${p.module} 없음`);
    if (!p.title || p.title.length > 60) errors.push(`${at} title은 1~60자`);
    if (!p.description || p.description.length < 50 || p.description.length > 160) errors.push(`${at} description은 50~160자`);
    if (!p.inputs?.length || !p.outputs?.some(o => o.main)) errors.push(`${at} inputs와 main output 필요`);
    if (!p.sources?.length) errors.push(`${at} 근거(sources) 필요`);
    if ((p.body || '').replace(/<[^>]+>/g, '').trim().length < 300) errors.push(`${at} 설명 본문이 300자 미만`);
    if (!fs.existsSync(path.join(root, 'test', `${p.slug}.test.js`))) errors.push(`${at} test/${p.slug}.test.js 없음`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.checked || '')) errors.push(`${at} checked(YYYY-MM-DD) 필요`);
    if (!p.hint || p.hint.length < 4 || p.hint.length > 22) errors.push(`${at} hint(첫 화면 단추의 짧은 설명)는 4~22자`);
    if (!p.category) errors.push(`${at} category 필요`);
    for (const s of p.sources || []) if (!/^https:\/\//.test(s.url || '')) errors.push(`${at} 근거 주소는 https://로 시작해야 함`);
  }
  return errors;
}

// 딸깍 도구: 누르면 바로 끝나는 도구. 화면(form)과 스크립트(client/tools/<slug>.js)가 도구마다 다르다.
export function validateTools(list, taken = []) {
  const errors = [];
  const slugs = new Set(taken);
  for (const t of list) {
    const at = `[도구 ${t.slug}]`;
    if (!/^[a-z0-9-]+$/.test(t.slug || '')) errors.push(`${at} slug는 소문자·숫자·하이픈만`);
    if (slugs.has(t.slug)) errors.push(`${at} slug 중복`);
    slugs.add(t.slug);
    if (!fs.existsSync(path.join(root, 'client', 'tools', `${t.slug}.js`))) errors.push(`${at} client/tools/${t.slug}.js 없음`);
    if (!fs.existsSync(path.join(root, 'test', `${t.slug}.test.js`))) errors.push(`${at} test/${t.slug}.test.js 없음`);
    if (!t.title || t.title.length > 60) errors.push(`${at} title은 1~60자`);
    if (!t.description || t.description.length < 50 || t.description.length > 160) errors.push(`${at} description은 50~160자`);
    if (!t.hint || t.hint.length < 4 || t.hint.length > 22) errors.push(`${at} hint는 4~22자`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.checked || '')) errors.push(`${at} checked(YYYY-MM-DD) 필요`);
    if (!t.form || !t.lcd?.length) errors.push(`${at} form과 lcd([이름, 값]) 필요`);
    if ((t.body || '').replace(/<[^>]+>/g, '').trim().length < 300) errors.push(`${at} 설명 본문이 300자 미만`);
  }
  return errors;
}

// 같은 분류의 계산기를 먼저, 모자라면 다른 분류에서 채워 n개를 고른다.
export function related(p, list, n = 4) {
  const others = list.filter(q => q.slug !== p.slug);
  return [...others.filter(q => q.category === p.category), ...others.filter(q => q.category !== p.category)].slice(0, n);
}

const shortName = p => p.h1.replace(/ 계산기$/, '');

function keys(list, prefix) {
  return `<ul class="keys">${list.map(p => `<li data-find="${esc([p.h1, p.title, p.hint, p.category].join(' '))}"><a class="key" href="${prefix}${p.slug}/"><b>${esc(shortName(p))}</b><small>${esc(p.hint)}</small></a></li>`).join('')}</ul>`;
}

function adSlot(name) {
  const a = cfg.ads;
  if (a.provider === 'adsense' && a.client && a.slots[name]) {
    return `<ins class="adsbygoogle ad-slot" style="display:block" data-ad-client="${esc(a.client)}" data-ad-slot="${esc(a.slots[name])}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>`;
  }
  return dev ? `<div class="ad-slot dev">광고 자리 (${name})</div>` : '';
}

// 첫 화면은 본체에 사이트 이름을 크게 적으므로 위쪽 이름 줄을 따로 만들지 않는다(home).
function layout({ title, description, canonical, body, jsonld, depth, home = false, ads = true, note = '계산 결과는 참고용이며 법적 효력이 없습니다. 중요한 결정 전에는 관련 기관에서 다시 확인하세요.' }) {
  // depth: 0 = 사이트 최상위, 1 = 계산기 폴더, 'abs' = 어느 경로에서 열릴지 모르는 페이지(404)
  // ads: false면 광고 코드를 넣지 않는다 (404·소개·개인정보처리방침처럼 계산 내용이 없는 페이지).
  const up = depth === 'abs' ? `${cfg.baseUrl.replace(/\/$/, '')}/` : depth ? '../' : './';
  const adsense = cfg.ads.provider === 'adsense' && cfg.ads.client;
  const adHead = adsense
    ? `<meta name="google-adsense-account" content="${esc(cfg.ads.client)}">${ads ? `\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.ads.client)}" crossorigin="anonymous"></script>` : ''}` : '';
  return versioned(`<!doctype html>
<html lang="${cfg.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
${cfg.verification?.google ? `<meta name="google-site-verification" content="${esc(cfg.verification.google)}">` : ''}
${cfg.verification?.naver ? `<meta name="naver-site-verification" content="${esc(cfg.verification.naver)}">` : ''}
<meta name="theme-color" content="#f0ece4">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(ICON)}">
<link rel="stylesheet" href="${up}style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
${adHead}
</head>
<body>
${home ? '' : `<header class="in top"><a class="brand" href="${up}">${esc(cfg.siteName)}</a></header>\n`}<main${home ? ' class="home"' : ''}>
${body}
</main>
<footer class="site"><div class="in">
<nav><a href="${up}">전체 계산기</a><a href="${up}${JUPJUP.slug}/">무순위 청약</a><a href="${up}${FREE_GAMES.slug}/">무료 게임</a><a href="${up}${HIDDEN_MONEY.slug}/">숨은 돈 찾기</a><a href="${up}about/">사이트 소개</a><a href="${up}privacy/">개인정보처리방침</a><a href="${esc(cfg.contactUrl)}" rel="noopener" target="_blank">문의</a></nav>
<p>${esc(note)}</p>
</div></footer>
</body>
</html>
`);
}

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#d8d4cc"/><rect x="4" y="4" width="24" height="9" rx="1.5" fill="#2b2a27"/><path d="M5 16h6v5H5zM13 16h6v5h-6zM5 23h6v5H5zM13 23h6v5h-6z" fill="#fff"/><path d="M21 16h6v12h-6z" fill="#ff7a1a"/></svg>';

// 이름표의 마지막 괄호(단위, 조건)는 작게 적는다.
const labelHtml = s => { const m = s.match(/^(.*?)\s*(\([^()]*\))$/); return m ? `${esc(m[1])} <small>${esc(m[2].slice(1, -1))}</small>` : esc(s); };

function input(i) {
  const id = `f-${i.id}`;
  if (i.type === 'select') {
    const opts = i.options.map(([v, l]) => `<option value="${esc(v)}"${v === i.default ? ' selected' : ''}>${esc(l)}</option>`).join('');
    return `<div class="field"><label for="${id}">${labelHtml(i.label)}</label><select id="${id}" name="${i.id}">${opts}</select></div>`;
  }
  const val = i.default === 'today' ? '' : ` value="${esc(i.default)}"`;
  const step = i.step ? ` step="${i.step}"` : '';
  const mode = i.type === 'number' ? ' inputmode="decimal" min="0"' : '';
  const read = i.type === 'number' && /원[,)]?/.test(i.label) ? `<output class="read" for="${id}" data-for="${i.id}"></output>` : '';
  return `<div class="field"><label for="${id}">${labelHtml(i.label)}</label><input id="${id}" name="${i.id}" type="${i.type}"${val}${step}${mode} required>${read}</div>`;
}

function calcPage(p) {
  const canonical = url(`${p.slug}/`);
  const config = { module: p.module, fn: p.fn, inputs: p.inputs, outputs: p.outputs };
  const main = p.outputs.find(o => o.main);
  const body = `
<div class="in">
<h1 class="name">${esc(p.h1)}</h1>
<div class="calc">
<div class="screen"><div class="lcd" id="calc-lcd" aria-live="polite"><p>${esc(main.label)}</p>${lcd('0')}</div></div>
<form id="calc-form" novalidate>${p.inputs.map(input).join('\n')}</form>
<div id="calc-result"><noscript>이 계산기는 자바스크립트를 켜야 움직입니다.</noscript></div>
</div>
${adSlot('top')}
</div>
<article class="sheet"><div class="in two">
<div class="guide"><p class="lead">${esc(p.description)}</p>${p.body}</div>
<aside class="basis"><h2>근거</h2>
<ul>${p.sources.map(s => `<li><a href="${esc(s.url)}" rel="nofollow noopener" target="_blank">${esc(s.label)}</a></li>`).join('')}</ul>
<p class="updated">마지막 확인: ${esc(p.checked)}</p>
</aside></div>
${cfg.ads.provider || dev ? `<div class="in">${adSlot('bottom')}</div>` : ''}
</article>
<div class="in more"><nav class="group"><h2>함께 쓰는 계산기</h2>${keys(related(p, pages), '../')}</nav></div>
<script type="application/json" id="calc-config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script type="module" src="../app.js"></script>`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: p.h1, description: p.description,
    url: canonical, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ko',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  };
  return layout({ title: `${p.title} | ${cfg.siteName}`, description: p.description, canonical, body, jsonld, depth: 1 });
}

function toolPage(t) {
  const others = tools.filter(x => x !== t);
  const body = `
<div class="in">
<h1 class="name">${esc(t.h1)}</h1>
<div class="calc">
<div class="screen"><div class="lcd" id="tool-lcd" aria-live="polite"><p>${esc(t.lcd[0])}</p>${lcd(t.lcd[1])}</div></div>
<form id="tool-form" novalidate>${t.form}</form>
<div id="tool-result">${t.result || ''}<noscript>이 도구는 자바스크립트를 켜야 움직입니다.</noscript></div>
</div>
${adSlot('top')}
</div>
<article class="sheet"><div class="in two">
<div class="guide"><p class="lead">${esc(t.description)}</p>${t.body}</div>
<aside class="basis"><h2>입력한 내용은 어디로 가나요</h2>
<p>아무 데도 보내지 않습니다. 모두 이 브라우저 안에서 처리하고, 창을 닫으면 사라집니다.</p>
<p class="updated">마지막 확인: ${esc(t.checked)}</p>
</aside></div>
${cfg.ads.provider || dev ? `<div class="in">${adSlot('bottom')}</div>` : ''}
</article>
<div class="in more"><nav class="group"><h2>다른 딸깍 도구</h2>${keys(others, '../')}</nav></div>
<script type="module" src="../tools/${t.slug}.js"></script>`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: t.h1, description: t.description,
    url: url(`${t.slug}/`), applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ko',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  };
  return layout({ title: `${t.title} | ${cfg.siteName}`, description: t.description, canonical: url(`${t.slug}/`), body, jsonld, depth: 1, note: t.note || '중요한 일에 쓰기 전에는 결과를 한 번 더 확인하세요.' });
}

function indexPage(list, free, homes) {
  // 분류마다 상자 하나를 쓰고, 계산기가 많은 분류부터 놓는다.
  const inCat = c => list.filter(p => p.category === c);
  const cats = [...new Set(list.map(p => p.category))].sort((a, b) => inCat(b).length - inCat(a).length);
  const now = new Date(Date.now() + 9 * 3600e3).toISOString();
  const games = liveGames(free, Date.now());
  const open = listedHomes(homes, Date.now());
  // 줍줍 모음: 때를 놓치면 없어지는 것들. 이름과 hint는 계산기 줄과 같은 모양으로 쓴다.
  const finds = [
    { slug: JUPJUP.slug, h1: '무순위 청약 일정', hint: open.length ? `접수 중·예정 ${open.length}곳` : '일정 보기', find: '줍줍 무순위 청약 아파트 잔여세대 임의공급' },
    { slug: FREE_GAMES.slug, h1: '지금 0원인 게임', hint: games.length ? `${games.length}개` : '목록 보기', find: '줍줍 무료 게임 에픽 스팀 GOG' },
    { slug: HIDDEN_MONEY.slug, h1: '숨은 돈 찾기', hint: `공식 조회 ${SERVICES.reduce((a, g) => a + g.items.length, 0)}곳`, find: '줍줍 환급금 카드포인트 휴면예금 미환급금 숨은 보험금' },
  ];
  const body = `
<div class="face"><div class="in">
<div class="top"><h1 class="brand">${esc(cfg.siteName)}</h1></div>
<div class="head">
<div class="lcd today"><div id="today">${lcd(now.slice(5, 10).replace('-', '.'))}</div><p class="now"><span id="today-day">오늘</span><br><span id="today-week"></span><br><span id="today-left"></span></p></div>
<form class="find" role="search"><label for="find">무엇을 찾으세요?</label><input id="find" type="search" autocomplete="off" placeholder="연차, 월세, 이자"></form>
</div>
</div></div>
<div class="in">
<div class="groups">
<section class="group games"><h2>줍줍 모음</h2><ul class="keys">${finds.map(f => `<li data-find="${esc(`${f.h1} ${f.find}`)}"><a class="key" href="./${f.slug}/"><b>${esc(f.h1)}</b><small>${esc(f.hint)}</small></a></li>`).join('')}</ul></section>
<section class="group games"><h2>딸깍 도구</h2>${keys(tools.map(t => ({ ...t, category: '딸깍 도구' })), './')}</section>
${cats.map(c => `<section class="group"><h2>${esc(c)}</h2>${keys(inCat(c), './')}</section>`).join('\n')}
<p id="none" hidden>찾는 것이 아직 없습니다. 다른 말로 찾아 보세요.</p>
</div>
<p class="promise">계산식마다 공식 근거를 적어 두었습니다. 입력한 값은 이 브라우저 밖으로 나가지 않습니다.</p>
</div>
<script type="module" src="./home.js"></script>`;
  return layout({ title: `${cfg.siteName}: 퇴직금·주휴수당·대출 이자 계산`, description: `퇴직금, 주휴수당, 대출 이자, 연차 등 생활 계산 ${list.length}가지를 한곳에서. 계산식과 법령 근거를 함께 설명하는 무료 생활 계산기 모음입니다.`, canonical: url(''), body, depth: 0, home: true });
}

function infoPage(ip) {
  const body = `
<div class="in"><h1 class="name" style="padding-bottom:28px">${esc(ip.title)}</h1></div>
<article class="sheet"><div class="in"><div class="guide">${ip.body}
<p class="updated">시행·수정일: ${esc(ip.updated)}</p></div></div></article>`;
  return layout({ title: `${ip.title} | ${cfg.siteName}`, description: ip.description, canonical: url(`${ip.slug}/`), body, depth: 1, ads: false });
}

// 배포할 때마다 새로 모으는 자료(.github/workflows/pages.yml). 없으면 빈 목록으로 만든다.
function readData(file, empty) {
  try { return JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); } catch { return empty; }
}

function freeGamesPage(data, now) {
  return layout({
    title: `${FREE_GAMES.title} | ${cfg.siteName}`, description: FREE_GAMES.description, canonical: url(`${FREE_GAMES.slug}/`),
    body: freeGamesBody(data, now), depth: 1, ads: liveGames(data, now).length > 0,
    note: '배포 내용은 상점 사정에 따라 바뀔 수 있습니다. 받기 전에 상점 페이지에서 금액이 0원인지 확인하세요.',
  });
}

function jupjupPage(data, now) {
  return layout({
    title: `${JUPJUP.title} | ${cfg.siteName}`, description: JUPJUP.description, canonical: url(`${JUPJUP.slug}/`),
    body: jupjupBody(data, now), depth: 1,
    note: '신청 자격과 날짜는 바뀔 수 있습니다. 신청하기 전에 청약홈의 입주자모집공고를 확인하세요. 이 사이트는 청약 신청을 대신 받지 않습니다.',
  });
}

function hiddenMoneyPage(today) {
  return layout({
    title: `${HIDDEN_MONEY.title} | ${cfg.siteName}`, description: HIDDEN_MONEY.description, canonical: url(`${HIDDEN_MONEY.slug}/`),
    body: hiddenMoneyBody(today), depth: 1,
    note: '운영 시간과 이용 방법은 각 기관 사정에 따라 바뀔 수 있습니다. 이 사이트는 조회나 신청을 대신하지 않습니다.',
  });
}

// 내용이 바뀐 주소만 검색엔진에 알리기 위한 표(hashes.json). 확인 시각과 파일 버전처럼 늘 바뀌는 부분은 빼고 계산한다.
export const contentHash = html => crypto.createHash('sha1').update(html.replace(/\?v=[0-9a-f]{8}/g, '').replace(/<p class="stamp">[\s\S]*?<\/p>/g, '').replace(/<div id="today">[\s\S]*?<\/div>/, '')).digest('hex').slice(0, 12);

function build() {
  const errors = [...validate(pages), ...validateTools(tools, pages.map(p => p.slug))];
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(path.join(dist, 'lib'), { recursive: true });
  const copyJs = (from, to) => fs.writeFileSync(path.join(dist, to), versionedJs(fs.readFileSync(path.join(root, from), 'utf8')));
  for (const f of fs.readdirSync(path.join(root, 'lib'))) copyJs(path.join('lib', f), path.join('lib', f));
  fs.mkdirSync(path.join(dist, 'tools'), { recursive: true });
  for (const f of CLIENT) copyJs(path.join('client', f), f);
  fs.copyFileSync(path.join(root, 'site', 'style.css'), path.join(dist, 'style.css'));
  const now = Date.now();
  const today = new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
  const free = readData('free-games.json', { updated: null, games: [] });
  const homes = readData('leftover-homes.json', { updated: null, homes: [] });
  const hashes = {};
  // slug가 ''이면 첫 화면
  const write = (slug, html) => {
    fs.mkdirSync(path.join(dist, slug), { recursive: true });
    fs.writeFileSync(path.join(dist, slug, 'index.html'), html);
    hashes[url(slug ? `${slug}/` : '')] = contentHash(html);
  };
  write('', indexPage(pages, free, homes));
  for (const p of pages) write(p.slug, calcPage(p));
  for (const t of tools) write(t.slug, toolPage(t));
  write(HIDDEN_MONEY.slug, hiddenMoneyPage(today));
  write(JUPJUP.slug, jupjupPage(homes, now));
  fs.writeFileSync(path.join(dist, JUPJUP.slug, 'data.json'), `${JSON.stringify(homes)}\n`);
  const info = infoPages(cfg);
  for (const ip of info) write(ip.slug, infoPage(ip));
  write(FREE_GAMES.slug, freeGamesPage(free, now));
  fs.writeFileSync(path.join(dist, FREE_GAMES.slug, 'data.json'), `${JSON.stringify(free)}\n`);
  const kst = ms => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
  const latest = [...pages, ...tools].map(p => p.checked).sort().at(-1);
  const urls = [[url(''), latest], ...pages.map(p => [url(`${p.slug}/`), p.checked]),
    ...tools.map(t => [url(`${t.slug}/`), t.checked]), [url(`${HIDDEN_MONEY.slug}/`), HIDDEN_MONEY.checked],
    ...(homes.updated ? [[url(`${JUPJUP.slug}/`), kst(homes.updated)]] : []), ...(free.updated ? [[url(`${FREE_GAMES.slug}/`), kst(free.updated)]] : []), ...info.map(ip => [url(`${ip.slug}/`), ip.updated])];
  fs.writeFileSync(path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${esc(u)}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(dist, '404.html'), layout({ title: `페이지를 찾을 수 없습니다 | ${cfg.siteName}`, description: '요청한 계산기 페이지를 찾을 수 없습니다. 첫 화면에서 다른 계산기를 찾아보세요.', canonical: url(''), body: `<div class="in"><h1 class="name">페이지를 찾을 수 없습니다</h1><div class="calc" style="display:block"><div class="screen"><div class="lcd"><p>없는 주소입니다</p>${lcd('E 404')}</div></div><p style="padding:26px 0 60px;max-width:320px"><a class="key" href="${esc(url(''))}"><b>전체 계산기</b></a></p></div></div>`, depth: 'abs', ads: false }));
  fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url('sitemap.xml')}\n`);
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');
  fs.writeFileSync(path.join(dist, 'hashes.json'), `${JSON.stringify(hashes, null, 1)}\n`);
  // IndexNow: 사이트 주인이 알린다는 것을 확인하는 공개 파일 (site/indexnow.mjs)
  if (cfg.indexNowKey) fs.writeFileSync(path.join(dist, `${cfg.indexNowKey}.txt`), cfg.indexNowKey);
  console.log(`dist/ 에 ${pages.length}개 계산기, 도구 ${tools.length}개, 무순위 청약 ${listedHomes(homes, now).length}곳, 무료 게임 ${liveGames(free, now).length}개를 만들었습니다.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
