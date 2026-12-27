// 계산기 액정에 나오는 7세그먼트 숫자. build.mjs(첫 화면)와 브라우저(계산 결과)가 함께 쓴다.
// 숫자와 부호만 세그먼트로 그리고, 한글 단위는 글자로 둔다.
const SEG = {
  a: 'M2 .6h8L8 3H4z', b: 'M10.7 1.2v8.7l-1 .5-1.3-1.2V3.5z', c: 'M10.7 19.8v-8.7l-1-.5-1.3 1.2v5.7z',
  d: 'M2 20.4h8L8 18H4z', e: 'M1.3 19.8v-8.7l1-.5 1.3 1.2v5.7z', f: 'M1.3 1.2v8.7l1 .5 1.3-1.2V3.5z', g: 'M3 10.5l1.2-1.2h3.6L9 10.5l-1.2 1.2H4.2z',
};
const ON = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', D: 'bcdeg', E: 'adefg' };
const DOT = { '.': 'M1 18h2.6v2.6H1z', ',': 'M1.2 17.4h2.9v3.2L1.7 25.4H.1l1.1-4.6z', ':': 'M1 5.6h2.6v2.6H1zM1 13h2.6v2.6H1z' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TOKEN = /D(?=[-+]\d)|E(?=$| \d)|\d|-(?=\d|$)|[.,:](?=\d)|\s+|(?:(?!D[-+]\d|\d)\S)+/g;

const digit = c => `<svg viewBox="0 0 12 21"><path class="off" d="${Object.values(SEG).join('')}"/><path d="${[...ON[c]].map(s => SEG[s]).join('')}"/></svg>`;

// 반환: 화면 낭독기용 글자 + 그림. --n은 글자 높이를 1로 본 전체 폭이고, 액정 폭에 맞춰 크기를 줄이는 데 쓴다.
export function lcd(text) {
  let n = 0;
  const parts = (String(text).match(TOKEN) || []).map(t => {
    if (ON[t]) { n += 0.66; return digit(t); }
    if (DOT[t]) { n += 0.27; return `<svg class="dot" viewBox="0 0 4.4 21"><path d="${DOT[t]}"/></svg>`; }
    if (!t.trim()) { n += 0.32; return '<i></i>'; }
    n += [...t].reduce((w, c) => w + (/[ᄀ-퟿]/.test(c) ? 0.62 : 0.4), 0.06);
    return `<span>${esc(t)}</span>`;
  });
  return `<span class="sr">${esc(text)}</span><span class="seg" aria-hidden="true" style="--n:${n.toFixed(2)}">${parts.join('')}</span>`;
}

// 입력한 금액을 읽기 쉽게: 9000000 → "900만 원", 10320 → "1만 320원"
export function readWon(v) {
  let n = Math.round(Number(v));
  if (!(n >= 10000) || n >= 1e16) return '';
  const out = [];
  for (const [unit, size] of [['조', 1e12], ['억', 1e8], ['만', 1e4]]) {
    if (n >= size) out.push(`${Math.floor(n / size).toLocaleString('ko-KR')}${unit}`);
    n %= size;
  }
  return n ? `${out.join(' ')} ${n.toLocaleString('ko-KR')}원` : `${out.join(' ')} 원`;
}
