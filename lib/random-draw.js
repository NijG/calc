// 제비뽑기: 이름 목록에서 겹치지 않게 n명을 뽑는다. 모두 같은 확률이다.

// 0 이상 max 미만의 정수. 나머지 때문에 앞 번호가 더 자주 나오지 않도록 남는 구간은 버리고 다시 뽑는다.
export function randomBelow(max, next = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
  const limit = Math.floor(2 ** 32 / max) * max;
  for (;;) { const v = next(); if (v < limit) return v % max; }
}

// 줄바꿈이나 쉼표로 나눈 이름. 숫자 범위 "1-30"이나 "1~30"은 번호로 펼친다.
export function parseNames(text) {
  const out = [];
  for (const raw of String(text ?? '').split(/[\n,]/)) {
    const s = raw.trim();
    if (!s) continue;
    const m = s.match(/^(\d{1,5})\s*[-~]\s*(\d{1,5})$/);
    if (!m) { out.push(s); continue; }
    const [a, b] = [Number(m[1]), Number(m[2])].sort((x, y) => x - y);
    if (b - a >= 1000) throw new Error('번호는 한 번에 1,000개까지 넣을 수 있습니다.');
    for (let i = a; i <= b; i++) out.push(String(i));
  }
  return out;
}

export function draw(names, count, next) {
  if (!names.length) throw new Error('이름이나 번호를 넣어 주세요.');
  if (!(Number.isInteger(count) && count > 0)) throw new Error('뽑을 수를 1 이상으로 넣어 주세요.');
  if (count > names.length) throw new Error(`넣은 이름이 ${names.length}개라서 ${count}개를 뽑을 수 없습니다.`);
  const pool = [...names];
  return Array.from({ length: count }, () => pool.splice(randomBelow(pool.length, next), 1)[0]);
}
