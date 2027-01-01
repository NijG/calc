// 공개된 사이트를 점검하고 고칠 것을 한 줄씩 적는다. 아무것도 바꾸지 않는다.
// 사용: node --use-system-ca site/health.mjs   (문제가 있어도 종료 코드는 0)
import fs from 'node:fs';
import { pages } from './pages.mjs';
import { tools } from './tools.mjs';
import { HIDDEN_MONEY, SERVICES } from './hidden-money.mjs';

const DAY = 86400e3;
const cfg = JSON.parse(fs.readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));
const age = (ymd, now) => Math.floor((now - Date.parse(`${ymd}T00:00:00+09:00`)) / DAY);

// 해마다 바뀌는 숫자를 다루는 페이지: 해가 바뀌었는데 지난해에 확인한 그대로 30일이 지났으면 다시 본다.
const YEARLY = /최저임금|공제율|보험료|세율|요율|기준금리|귀속/;

export function stale({ now = Date.now(), list = pages, toolList = tools, services = SERVICES, moneyChecked = HIDDEN_MONEY.checked } = {}) {
  const today = new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
  const out = [];
  for (const p of list) {
    if (YEARLY.test(p.body || '') && p.checked.slice(0, 4) < today.slice(0, 4) && age(p.checked, now) > 30) out.push(`${p.slug}: ${p.checked}에 확인한 연도별 기준을 올해 기준으로 다시 확인`);
    else if (age(p.checked, now) > 365) out.push(`${p.slug}: 확인한 지 1년이 지남 (${p.checked})`);
  }
  for (const t of toolList) if (age(t.checked, now) > 365) out.push(`${t.slug}: 확인한 지 1년이 지남 (${t.checked})`);
  if (age(moneyChecked, now) > 90) out.push(`${HIDDEN_MONEY.slug}: 공식 서비스 안내를 확인한 지 90일이 지남 (${moneyChecked})`);
  for (const s of services.flatMap((g) => g.items)) if (s.notice && s.notice.until < today) out.push(`${HIDDEN_MONEY.slug}: "${s.name}"의 기간 안내(${s.notice.until})가 끝났으니 지우거나 새로 확인`);
  return out;
}

async function live(now) {
  const out = [];
  const base = cfg.baseUrl.replace(/\/$/, '');
  const get = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; calc-health/1.0)' }, signal: AbortSignal.timeout(20_000) });
  for (const slug of ['jupjup', 'free-games']) {
    try {
      const d = await (await get(`${base}/${slug}/data.json`)).json();
      const hours = Math.floor((now - d.updated) / 3600e3);
      if (!(hours < 30)) out.push(`${slug}: 자료를 마지막으로 읽은 지 ${hours}시간이 지남 (배포 기록에서 수집 단계를 확인)`);
      for (const [name, ok] of Object.entries(d.sources || {})) if (!ok && name !== 'epicMobile') out.push(`${slug}: ${name}을 읽지 못함`);
    } catch (e) { out.push(`${slug}: data.json을 읽지 못함 (${e.message})`); }
  }
  const mine = Object.keys(await get(`${base}/hashes.json`).then((r) => r.json()).catch(() => ({})));
  if (!mine.length) out.push('hashes.json을 읽지 못함');
  const urls = [...mine, ...SERVICES.flatMap((g) => g.items.map((s) => s.url)), ...pages.flatMap((p) => p.sources.map((s) => s.url))];
  const queue = [...new Set(urls)];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let u; (u = queue.shift());) {
      // 정부 사이트는 자동 접속을 막거나 느릴 때가 있어서, 없는 주소(404, 410)라고 분명히 답할 때만 적는다.
      const s = await get(u).then((r) => r.status).catch(() => 0);
      if (s === 404 || s === 410 || (u.startsWith(base) && s !== 200)) out.push(`열리지 않는 주소 (${s}): ${u}`);
    }
  }));
  return out;
}

if (process.argv[1]?.endsWith('health.mjs')) {
  const now = Date.now();
  const found = [...stale({ now }), ...await live(now)];
  console.log(found.length ? `고칠 것 ${found.length}개\n${found.map((s) => `- ${s}`).join('\n')}` : '고칠 것이 없습니다.');
}
