// 정적 사이트 빌드: site/pages.mjs + lib/*.js + free-games.json(있으면) → dist/
// 사용: node build.mjs [--dev]   (--dev면 광고 자리를 점선 상자로 보여 준다)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from './site/pages.mjs';
import { infoPages } from './site/info.mjs';
import { FREE_GAMES, freeGamesBody, liveGames } from './site/free-games-page.mjs';
import { lcd } from './client/lcd.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const dev = process.argv.includes('--dev');
const CLIENT = ['app.js', 'lcd.js', 'home.js', 'free-games.js'];
// 디자인이나 스크립트가 바뀌면 주소도 바뀌게 해서, 브라우저에 남은 옛 파일과 새 페이지가 섞이지 않게 한다.
const ver = crypto.createHash('sha1').update([path.join('site', 'style.css'), ...CLIENT.map(f => path.join('client', f))].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('')).digest('hex').slice(0, 8);
const versioned = html => html.replace(/((?:href|src)="[^"]*(?:style\.css|app\.js|home\.js|free-games\.js))"/g, `$1?v=${ver}"`);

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
<meta name="theme-color" content="#e8e5df">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(ICON)}">
<link rel="stylesheet" href="${up}style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
${adHead}
</head>
<body>
${home ? '' : `<header class="in top"><a class="brand" href="${up}">${esc(cfg.siteName)}</a><span class="solar"></span></header>\n`}<main${home ? ' class="home"' : ''}>
${body}
</main>
<footer class="site"><div class="in">
<nav><a href="${up}">전체 계산기</a><a href="${up}${FREE_GAMES.slug}/">무료 게임</a><a href="${up}about/">사이트 소개</a><a href="${up}privacy/">개인정보처리방침</a><a href="${esc(cfg.contactUrl)}" rel="noopener" target="_blank">문의</a></nav>
<p>${esc(note)}</p>
</div></footer>
</body>
</html>
`);
}

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#d8d4cc"/><rect x="4" y="4" width="24" height="9" fill="#2b2a27"/><path d="M5 16h6v5H5zM13 16h6v5h-6zM5 23h6v5H5zM13 23h6v5h-6z" fill="#fff"/><path d="M21 16h6v12h-6z" fill="#ff7a1a"/></svg>';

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
<nav class="in more"><h2>함께 쓰는 계산기</h2>${keys(related(p, pages), '../')}</nav>
<script type="application/json" id="calc-config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script type="module" src="../app.js"></script>`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: p.h1, description: p.description,
    url: canonical, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ko',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  };
  return layout({ title: `${p.title} | ${cfg.siteName}`, description: p.description, canonical, body, jsonld, depth: 1 });
}

function indexPage(list, free) {
  // 단추가 많은 분류부터 놓는다. 한두 개뿐인 분류(few)는 넓은 화면에서 옆 분류와 한 줄을 나눠 쓴다.
  const inCat = c => list.filter(p => p.category === c);
  const cats = [...new Set(list.map(p => p.category))].sort((a, b) => inCat(b).length - inCat(a).length);
  const now = new Date(Date.now() + 9 * 3600e3).toISOString();
  const games = liveGames(free, Date.now());
  const body = `
<div class="face"><div class="in">
<div class="top"><h1 class="brand">${esc(cfg.siteName)}</h1><span class="solar"></span></div>
<div class="head">
<div class="lcd today"><div id="today">${lcd(now.slice(5, 10).replace('-', '.'))}</div><p class="now"><span id="today-day">오늘</span><br><span id="today-week"></span><br><span id="today-left"></span></p></div>
<form class="find" role="search"><label for="find">무엇을 계산할까요?</label><input id="find" type="search" autocomplete="off" placeholder="연차, 월세, 이자"></form>
</div>
</div></div>
<div class="in">
<div class="groups">
${cats.map((c, i) => `<section class="group${inCat(c).length < 3 ? ' few' : ''}${i % 2 ? ' yellow' : ''}"><h2>${esc(c)}</h2>${keys(inCat(c), './')}</section>`).join('\n')}
<section class="group few"><h2>오늘의 정보</h2><ul class="keys"><li data-find="무료 게임 에픽 스팀 GOG"><a class="key hot" href="./${FREE_GAMES.slug}/"><b>무료 게임</b><small>${games.length ? `지금 0원으로 받는 게임 ${games.length}개` : '0원으로 받는 게임 목록'}</small></a></li></ul></section>
<p id="none" hidden>그런 계산기는 아직 없습니다. 다른 말로 찾아 보세요.</p>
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

// free-games.json은 배포할 때마다 새로 모은다(.github/workflows/pages.yml). 없으면 빈 목록으로 만든다.
function readFreeGames() {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'free-games.json'), 'utf8')); } catch { return { updated: null, games: [] }; }
}

function freeGamesPage(data, now) {
  return layout({
    title: `${FREE_GAMES.title} | ${cfg.siteName}`, description: FREE_GAMES.description, canonical: url(`${FREE_GAMES.slug}/`),
    body: freeGamesBody(data, now), depth: 1, ads: liveGames(data, now).length > 0,
    note: '배포 내용은 상점 사정에 따라 바뀔 수 있습니다. 받기 전에 상점 페이지에서 금액이 0원인지 확인하세요.',
  });
}

function build() {
  const errors = validate(pages);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(path.join(dist, 'lib'), { recursive: true });
  for (const f of fs.readdirSync(path.join(root, 'lib'))) fs.copyFileSync(path.join(root, 'lib', f), path.join(dist, 'lib', f));
  for (const f of CLIENT) fs.copyFileSync(path.join(root, 'client', f), path.join(dist, f));
  fs.copyFileSync(path.join(root, 'site', 'style.css'), path.join(dist, 'style.css'));
  const free = readFreeGames();
  fs.writeFileSync(path.join(dist, 'index.html'), indexPage(pages, free));
  for (const p of pages) {
    fs.mkdirSync(path.join(dist, p.slug), { recursive: true });
    fs.writeFileSync(path.join(dist, p.slug, 'index.html'), calcPage(p));
  }
  const info = infoPages(cfg);
  for (const ip of info) {
    fs.mkdirSync(path.join(dist, ip.slug), { recursive: true });
    fs.writeFileSync(path.join(dist, ip.slug, 'index.html'), infoPage(ip));
  }
  fs.mkdirSync(path.join(dist, FREE_GAMES.slug), { recursive: true });
  fs.writeFileSync(path.join(dist, FREE_GAMES.slug, 'index.html'), freeGamesPage(free, Date.now()));
  fs.writeFileSync(path.join(dist, FREE_GAMES.slug, 'data.json'), `${JSON.stringify(free)}\n`);
  const latest = pages.map(p => p.checked).sort().at(-1);
  const urls = [[url(''), latest], ...pages.map(p => [url(`${p.slug}/`), p.checked]),
    ...(free.updated ? [[url(`${FREE_GAMES.slug}/`), new Date(free.updated + 9 * 3600e3).toISOString().slice(0, 10)]] : []), ...info.map(ip => [url(`${ip.slug}/`), ip.updated])];
  fs.writeFileSync(path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${esc(u)}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(dist, '404.html'), layout({ title: `페이지를 찾을 수 없습니다 | ${cfg.siteName}`, description: '요청한 계산기 페이지를 찾을 수 없습니다. 첫 화면에서 다른 계산기를 찾아보세요.', canonical: url(''), body: `<div class="in"><h1 class="name">페이지를 찾을 수 없습니다</h1><div class="calc" style="display:block"><div class="screen"><div class="lcd"><p>없는 주소입니다</p>${lcd('E 404')}</div></div><p style="padding:26px 0 60px;max-width:320px"><a class="key" href="${esc(url(''))}"><b>전체 계산기</b></a></p></div></div>`, depth: 'abs', ads: false }));
  fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url('sitemap.xml')}\n`);
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');
  console.log(`dist/ 에 ${pages.length}개 계산기 페이지와 무료 게임 ${liveGames(free, Date.now()).length}개를 만들었습니다.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
