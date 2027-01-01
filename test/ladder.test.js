import test from 'node:test';
import assert from 'node:assert/strict';
import { at, buildLadder, checkInput, pace, trace } from '../lib/ladder.js';

test('손으로 따라갈 수 있는 사다리: 가로줄을 만나면 옆줄로 건너간다', () => {
  // 세로줄 3개, 1층에 0-1, 2층에 1-2
  const l = { rungs: [[0, 1], [1, 2]], height: 3 };
  assert.deepEqual(trace(l, 0), [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]]);
  assert.deepEqual(trace(l, 1), [[1, 0], [1, 1], [0, 1], [0, 3]]);
  assert.deepEqual(trace(l, 2), [[2, 0], [2, 2], [1, 2], [1, 3]]);
});

test('2~12명: 모두 다른 자리에 도착하고, 그림을 따라간 자리가 뽑은 자리와 같다', () => {
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 60; k++) {
    const l = buildLadder(n);
    const ends = l.goal.map((_, i) => trace(l, i).at(-1)[0]);
    assert.deepEqual(ends, l.goal);
    assert.equal(new Set(ends).size, n);
    assert.ok(l.rungs.length >= (n - 1) * 2);
  }
});

test('한 세로줄에서 가로줄 두 개가 같은 높이에 오지 않는다', () => {
  for (let k = 0; k < 100; k++) {
    const l = buildLadder(8);
    const seen = new Set();
    for (const [c, y] of l.rungs) {
      assert.ok(c >= 0 && c < 7 && y >= 1 && y < l.height);
      for (const post of [c, c + 1]) { assert.ok(!seen.has(`${post}/${y}`)); seen.add(`${post}/${y}`); }
    }
  }
});

test('내려가는 시간표: 3.6초에서 8초 사이에 정해진 자리에 도착하고, 시간이 거꾸로 가지 않는다', () => {
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 30; k++) {
    const l = buildLadder(n), i = k % n;
    const f = pace(trace(l, i), l.height);
    const end = f.at(-1);
    assert.ok(end.t > 3599 && end.t < 8001, `${n}명 ${end.t}`);
    for (let j = 1; j < f.length; j++) assert.ok(f[j].t > f[j - 1].t && f[j].y >= f[j - 1].y && Math.abs(f[j].c - f[j - 1].c) <= 1);
    assert.deepEqual([at(f, 0).c, at(f, 0).y], [i, 0]);
    assert.deepEqual([at(f, Infinity).c, at(f, Infinity).y], [l.goal[i], l.height]);
    assert.deepEqual([at(f, end.t).c, at(f, end.t).y], [l.goal[i], l.height]);
    // 아래쪽 절반이 위쪽 절반보다 오래 걸린다
    assert.ok(at(f, end.t / 2).y > l.height / 2);
  }
});

test('시간표 사이의 위치는 앞뒤 칸의 중간이다', () => {
  const f = [{ t: 0, c: 0, y: 0 }, { t: 100, c: 0, y: 1 }, { t: 300, c: 1, y: 1 }];
  assert.deepEqual(at(f, 50), { c: 0, y: 0.5, i: 0 });
  assert.deepEqual(at(f, 200), { c: 0.5, y: 1, i: 1 });
  assert.deepEqual(at(f, 999), { c: 1, y: 1, i: 2 });
});

test('어느 자리에서 출발해도 모든 결과의 확률이 같다', () => {
  const N = 12000, hits = Array.from({ length: 4 }, () => Array(4).fill(0));
  for (let k = 0; k < N; k++) buildLadder(4).goal.forEach((g, i) => { hits[i][g]++; });
  // 기대값 3000, 표준편차 약 47. 6배 넘게 벗어나면 치우친 것이다
  for (const row of hits) for (const h of row) assert.ok(Math.abs(h - N / 4) < 290, JSON.stringify(hits));
});

test('모자라는 결과는 꽝으로 채우고, 잘못된 입력은 알려 준다', () => {
  assert.deepEqual(checkInput(['a', 'b', 'c'], ['당첨']), ['당첨', '꽝', '꽝']);
  assert.deepEqual(checkInput(['a', 'b'], ['1등', '2등']), ['1등', '2등']);
  assert.throws(() => checkInput(['a'], []), /2개 이상/);
  assert.throws(() => checkInput(['a', 'b'], ['1', '2', '3']), /결과가 3개/);
  assert.throws(() => checkInput(['a', 'b'], []), /결과를 하나 이상/);
  assert.throws(() => checkInput(Array(13).fill('a'), []), /12명/);
});
