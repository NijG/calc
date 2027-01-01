// 사다리 타기. 가로줄을 아무렇게나 그으면 자기 자리 근처로 내려올 확률이 더 높다.
// 그래서 누가 어디로 갈지를 먼저 모두 같은 확률로 뽑고, 그 결과가 나오는 사다리를 만든다.
import { draw, randomBelow } from './random-draw.js';

export const MAX = 12;

export function checkInput(names, results) {
  if (names.length < 2) throw new Error('이름을 2개 이상 넣어 주세요.');
  if (names.length > MAX) throw new Error(`한 번에 ${MAX}명까지 할 수 있습니다.`);
  if (!results.length) throw new Error('결과를 하나 이상 넣어 주세요. 예: 당첨');
  if (results.length > names.length) throw new Error(`결과가 ${results.length}개라서 이름 ${names.length}개보다 많습니다.`);
  // 모자라는 결과는 꽝으로 채운다
  return [...results, ...Array(names.length - results.length).fill('꽝')];
}

// 반환: rungs는 [왼쪽 세로줄 번호, 높이(1부터)] 목록, goal[i]는 i번째 사람이 도착하는 세로줄 번호
export function buildLadder(n, next) {
  const bottom = draw([...Array(n).keys()], n, next); // bottom[c] = c번 줄에 도착하는 사람
  const goal = Array(n);
  bottom.forEach((who, c) => { goal[who] = c; });

  const at = [...Array(n).keys()]; // 지금 각 세로줄에 있는 사람
  const cols = [];
  const cross = (c) => { [at[c], at[c + 1]] = [at[c + 1], at[c]]; cols.push(c); };
  // 먼저 마음대로 섞고
  for (let i = 0; i < (n - 1) * 2; i++) {
    let c = randomBelow(n - 1, next);
    if (n > 2 && c === cols.at(-1)) c = (c + 1) % (n - 1); // 같은 자리에 잇달아 긋지 않는다
    cross(c);
  }
  // 정해 둔 자리로 갈 때까지 어긋난 이웃을 하나씩 바꾼다
  for (;;) {
    const wrong = [...Array(n - 1).keys()].filter((c) => goal[at[c]] > goal[at[c + 1]]);
    if (!wrong.length) break;
    cross(wrong[randomBelow(wrong.length, next)]);
  }

  // 세로줄 하나에서 가로줄 두 개가 같은 높이에 오지 않게 높이를 정한다
  const last = Array(n).fill(0);
  const rungs = cols.map((c) => { const y = Math.max(last[c], last[c + 1]) + 1; last[c] = last[c + 1] = y; return [c, y]; });
  return { n, rungs, height: Math.max(...last) + 1, goal };
}

// start번 줄에서 내려가며 지나는 점 [세로줄, 높이]. 마지막 점의 세로줄이 도착한 자리다.
export function trace({ rungs, height }, start) {
  let c = start;
  const points = [[c, 0]];
  for (const [left, y] of [...rungs].sort((a, b) => a[1] - b[1])) {
    if (left !== c && left !== c - 1) continue;
    points.push([c, y]);
    c = left === c ? c + 1 : c - 1;
    points.push([c, y]);
  }
  points.push([c, height]);
  return points;
}

// 내려가는 시간표. 바닥에 가까울수록 느려지고, 마지막 세 칸은 한 칸마다, 바닥 바로 위에서는 길게 멈칫한다.
// 멈칫하는 자리는 가로줄이 있든 없든 같아서 어디서 꺾일지 미리 알 수 없다. 반환: [{ t(밀리초), c, y }]
export function pace(points, height) {
  const frames = [{ t: 0, c: points[0][0], y: points[0][1] }];
  const go = (c, y, dt) => frames.push({ t: frames.at(-1).t + dt, c, y });
  for (let i = 1; i < points.length; i++) {
    const [c, y] = points[i];
    for (;;) {
      const p = frames.at(-1);
      const slow = 1 + 1.8 * Math.max(0, p.y / height - 0.4);
      if (p.c !== c) { go(c, y, 230 * slow); break; }
      if (p.y >= y) break;
      if (p.y === height - 1) { go(c, height - 0.45, 260 * slow); go(c, height - 0.45, 750); go(c, height, 160); break; }
      go(c, p.y + 1, 120 * slow);
      if (height - p.y - 1 <= 3) go(c, p.y + 1, 200);
    }
  }
  // 사람이 많아 사다리가 길어도 너무 오래 걸리지 않게 한다
  const total = frames.at(-1).t, k = Math.min(8000, Math.max(3600, total)) / total;
  return frames.map((f) => ({ ...f, t: f.t * k }));
}

// t 시각의 위치. i는 그때까지 지나온 마지막 시간표 칸이다.
export function at(frames, t) {
  let i = frames.length - 1;
  while (i > 0 && frames[i].t > t) i--;
  const [a, b] = [frames[i], frames[i + 1]];
  if (!b) return { c: a.c, y: a.y, i };
  const k = Math.max(0, t - a.t) / (b.t - a.t);
  return { c: a.c + (b.c - a.c) * k, y: a.y + (b.y - a.y) * k, i };
}
