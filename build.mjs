// 정적 사이트 빌드: site/pages.mjs + lib/*.js + free-games.json(있으면) → dist/
// 사용: node build.mjs [--dev]   (--dev면 광고 자리를 점선 상자로 보여 준다)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from './site/pages.mjs';
import { infoPages } from './site/info.mjs';
import { FREE_GAMES, freeGamesBody, liveGames } from './site/free-games-page.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const dev = process.argv.includes('--dev');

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

function calcList(list, prefix) {
  return `<ul class="calc-list">${list.map(p => `<li><a href="${prefix}${p.slug}/"><b>${esc(p.h1)}</b><small>${esc(p.description.slice(0, 60))}…</small></a></li>`).join('')}</ul>`;
}

function adSlot(name) {
  const a = cfg.ads;
  if (a.provider === 'adsense' && a.client && a.slots[name]) {
    return `<ins class="adsbygoogle ad-slot" style="display:block" data-ad-client="${esc(a.client)}" data-ad-slot="${esc(a.slots[name])}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>`;
  }
  return dev ? `<div class="ad-slot dev">광고 자리 (${name})</div>` : '';
}

function layout({ title, description, canonical, body, jsonld, depth, ads = true, note = '계산 결과는 참고용이며 법적 효력이 없습니다. 중요한 결정 전에는 관련 기관에서 다시 확인하세요.' }) {
  // depth: 0 = 사이트 최상위, 1 = 계산기 폴더, 'abs' = 어느 경로에서 열릴지 모르는 페이지(404)
  // ads: false면 광고 코드를 넣지 않는다 (404·소개·개인정보처리방침처럼 계산 내용이 없는 페이지).
  const up = depth === 'abs' ? `${cfg.baseUrl.replace(/\/$/, '')}/` : depth ? '../' : './';
  const adsense = cfg.ads.provider === 'adsense' && cfg.ads.client;
  const adHead = adsense
    ? `<meta name="google-adsense-account" content="${esc(cfg.ads.client)}">${ads ? `\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.ads.client)}" crossorigin="anonymous"></script>` : ''}` : '';
  return `<!doctype html>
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
<link rel="stylesheet" href="${up}style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
${adHead}
</head>
<body>
<header class="site"><div class="inner"><a class="logo" href="${up}">${esc(cfg.siteName)}</a></div></header>
<main>
${body}
</main>
<footer class="site"><div class="inner">
<nav class="footer-links"><a href="${up}">전체 계산기</a> · <a href="${up}${FREE_GAMES.slug}/">무료 게임</a> · <a href="${up}about/">사이트 소개</a> · <a href="${up}privacy/">개인정보처리방침</a> · <a href="${esc(cfg.contactUrl)}" rel="noopener" target="_blank">문의</a></nav>
<p>${esc(note)}</p>
</div></footer>
</body>
</html>
`;
}

function input(i) {
  const id = `f-${i.id}`;
  if (i.type === 'select') {
    const opts = i.options.map(([v, l]) => `<option value="${esc(v)}"${v === i.default ? ' selected' : ''}>${esc(l)}</option>`).join('');
    return `<label for="${id}">${esc(i.label)}</label><select id="${id}" name="${i.id}">${opts}</select>`;
  }
  const val = i.default === 'today' ? '' : ` value="${esc(i.default)}"`;
  const step = i.step ? ` step="${i.step}"` : '';
  const mode = i.type === 'number' ? ' inputmode="decimal" min="0"' : '';
  return `<label for="${id}">${esc(i.label)}</label><input id="${id}" name="${i.id}" type="${i.type}"${val}${step}${mode} required>`;
}

function calcPage(p) {
  const canonical = url(`${p.slug}/`);
  const config = { module: p.module, fn: p.fn, inputs: p.inputs, outputs: p.outputs };
  const body = `
<h1>${esc(p.h1)}</h1>
<p class="lead">${esc(p.description)}</p>
${adSlot('top')}
<div class="card"><form id="calc-form" novalidate>${p.inputs.map(input).join('\n')}</form></div>
<div class="card" id="calc-result" aria-live="polite"><noscript>이 계산기는 자바스크립트가 필요합니다.</noscript></div>
${adSlot('bottom')}
<article class="card">${p.body}
<h2>근거</h2>
<ul class="sources">${p.sources.map(s => `<li><a href="${esc(s.url)}" rel="nofollow noopener" target="_blank">${esc(s.label)}</a></li>`).join('')}</ul>
<p class="updated">마지막 확인: ${esc(p.checked)}</p>
</article>
<nav class="related"><h2>함께 쓰는 계산기</h2>${calcList(related(p, pages), '../')}</nav>
<script type="application/json" id="calc-config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script type="module" src="../app.js"></script>`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: p.h1, description: p.description,
    url: canonical, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ko',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  };
  return layout({ title: `${p.title} | ${cfg.siteName}`, description: p.description, canonical, body, jsonld, depth: 1 });
}

function indexPage(list) {
  const cats = [...new Set(list.map(p => p.category))];
  const body = `
<h1>${esc(cfg.siteName)}</h1>
<p class="lead">자주 찾는 생활 계산 ${list.length}가지를 바로 해 볼 수 있습니다. 모든 계산식에 법령·공식 근거를 함께 적었고, 입력한 값은 이 브라우저 밖으로 보내지 않습니다.</p>
${cats.map(c => `<h2>${esc(c)}</h2>${calcList(list.filter(p => p.category === c), './')}`).join('\n')}
<h2>오늘의 정보</h2>${calcList([FREE_GAMES], './')}`;
  return layout({ title: `${cfg.siteName}: 퇴직금·주휴수당·대출 이자 계산`, description: `퇴직금, 주휴수당, 대출 이자, 연차 등 생활 계산 ${list.length}가지를 한곳에서. 계산식과 법령 근거를 함께 설명하는 무료 생활 계산기 모음입니다.`, canonical: url(''), body, depth: 0 });
}

function infoPage(ip) {
  const body = `
<h1>${esc(ip.title)}</h1>
<article class="card">${ip.body}
<p class="updated">시행·수정일: ${esc(ip.updated)}</p>
</article>`;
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
  fs.copyFileSync(path.join(root, 'client', 'app.js'), path.join(dist, 'app.js'));
  fs.copyFileSync(path.join(root, 'site', 'style.css'), path.join(dist, 'style.css'));
  fs.writeFileSync(path.join(dist, 'index.html'), indexPage(pages));
  for (const p of pages) {
    fs.mkdirSync(path.join(dist, p.slug), { recursive: true });
    fs.writeFileSync(path.join(dist, p.slug, 'index.html'), calcPage(p));
  }
  const info = infoPages(cfg);
  for (const ip of info) {
    fs.mkdirSync(path.join(dist, ip.slug), { recursive: true });
    fs.writeFileSync(path.join(dist, ip.slug, 'index.html'), infoPage(ip));
  }
  const free = readFreeGames();
  fs.mkdirSync(path.join(dist, FREE_GAMES.slug), { recursive: true });
  fs.writeFileSync(path.join(dist, FREE_GAMES.slug, 'index.html'), freeGamesPage(free, Date.now()));
  fs.writeFileSync(path.join(dist, FREE_GAMES.slug, 'data.json'), `${JSON.stringify(free)}\n`);
  fs.copyFileSync(path.join(root, 'client', 'free-games.js'), path.join(dist, 'free-games.js'));
  const latest = pages.map(p => p.checked).sort().at(-1);
  const urls = [[url(''), latest], ...pages.map(p => [url(`${p.slug}/`), p.checked]),
    ...(free.updated ? [[url(`${FREE_GAMES.slug}/`), new Date(free.updated + 9 * 3600e3).toISOString().slice(0, 10)]] : []), ...info.map(ip => [url(`${ip.slug}/`), ip.updated])];
  fs.writeFileSync(path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${esc(u)}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(dist, '404.html'), layout({ title: `페이지를 찾을 수 없습니다 | ${cfg.siteName}`, description: '요청한 계산기 페이지를 찾을 수 없습니다. 첫 화면에서 다른 계산기를 찾아보세요.', canonical: url(''), body: `<h1>페이지를 찾을 수 없습니다</h1><p><a href="${esc(url(''))}">계산기 목록으로 가기</a></p>`, depth: 'abs', ads: false }));
  fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url('sitemap.xml')}\n`);
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');
  console.log(`dist/ 에 ${pages.length}개 계산기 페이지와 무료 게임 ${liveGames(free, Date.now()).length}개를 만들었습니다.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
