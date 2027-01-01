// 배포한 뒤 내용이 바뀐 주소를 검색엔진에 알린다 (IndexNow: 네이버, 빙 등. 구글은 참여하지 않는다).
// 사용: node site/indexnow.mjs <지난 배포의 hashes.json> <이번 배포의 hashes.json> [--all]
// 네이버 안내: https://searchadvisor.naver.com/guide/indexnow-request (확인: 2027-01-01)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ENDPOINTS = ['https://searchadvisor.naver.com/indexnow', 'https://api.indexnow.org/indexnow'];

export const changedUrls = (before, after) => Object.keys(after).filter((u) => before[u] !== after[u]);

export function payload(baseUrl, key, urlList) {
  const base = baseUrl.replace(/\/$/, '');
  // 확인 파일이 /calc/ 아래에 있으므로 그 아래의 주소만 알릴 수 있다.
  return { host: new URL(base).host, key, keyLocation: `${base}/${key}.txt`, urlList: urlList.filter((u) => u.startsWith(`${base}/`)) };
}

export async function submit(body, { fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = console.log } = {}) {
  // 확인 파일이 실제로 공개된 뒤에 알린다.
  for (let i = 0; ; i++) {
    const r = await fetchImpl(body.keyLocation, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (r?.ok && (await r.text()).trim() === body.key) break;
    if (i === 8) throw new Error('확인 파일이 아직 공개되지 않았습니다');
    await sleep(15_000);
  }
  const results = [];
  for (const url of ENDPOINTS) {
    try {
      const r = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
      results.push([new URL(url).host, r.status]);
    } catch (e) { results.push([new URL(url).host, e.message]); }
    log(`${results.at(-1)[0]}: ${results.at(-1)[1]}`);
  }
  return results;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
  const cfg = JSON.parse(fs.readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));
  const after = read(process.argv[3]);
  const urls = process.argv.includes('--all') ? Object.keys(after) : changedUrls(read(process.argv[2]), after);
  const body = payload(cfg.baseUrl, cfg.indexNowKey, urls);
  console.log(`바뀐 주소 ${body.urlList.length}개${body.urlList.length ? `\n${body.urlList.join('\n')}` : ''}`);
  if (body.urlList.length) await submit(body);
}
