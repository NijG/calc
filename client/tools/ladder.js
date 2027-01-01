import { at, buildLadder, checkInput, pace, trace } from '../lib/ladder.js';
import { parseNames } from '../lib/random-draw.js';
import { lcd } from '../lcd.js';

const form = document.getElementById('tool-form');
const screen = document.getElementById('tool-lcd');
const board = document.getElementById('board');
const found = document.getElementById('found');
const all = document.getElementById('all');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const show = (label, value) => { screen.innerHTML = `<p>${esc(label)}</p>${[...value].length <= 12 ? lcd(value) : `<p class="msg">${esc(value)}</p>`}`; };
const each = (sel, fn) => board.querySelectorAll(sel).forEach(fn);

// run은 지금(또는 마지막으로) 내려간 사람, timer는 내려가는 동안에만 0이 아니다.
// 움직임 줄이기 설정이 켜진 컴퓨터에서도 움직인다: 이름을 직접 눌러야 시작하고, 작은 표시 하나만 움직이며, 다시 누르면 건너뛴다.
let game = null, run = null, timer = 0, size = null;

// 세로줄은 화면 폭에 맞춰 점(px) 단위로 그린다. 가로줄은 누가 닿았거나 모두 열었을 때만 보인다.
function paint() {
  if (!game) return;
  const box = board.querySelector('.lines');
  const { n, height } = game.ladder;
  size = { w: box.clientWidth / n, h: height <= 14 ? 30 : 23, rungs: -1 };
  const H = height * size.h;
  const posts = [...Array(n).keys()].map((c) => `M${(c + 0.5) * size.w} 0V${H}`).join('');
  box.innerHTML = `<svg width="${box.clientWidth}" height="${H}" aria-hidden="true"><path d="${posts}"/><path/><polyline/>${run ? `<g><rect x="-12" y="-12" width="24" height="24" rx="6"/><text y="5">${esc([...game.names[run.i]][0])}</text></g>` : ''}</svg>${run || game.open ? '' : '<p>이름을 누르면 출발합니다</p>'}`;
  draw(timer ? performance.now() - run.began : Infinity);
}

function draw(t) {
  const { w, h } = size, { ladder } = game;
  const svg = board.querySelector('svg'), x = (c) => (c + 0.5) * w;
  if (run) {
    const p = at(run.frames, t);
    for (const [c, y] of run.turns) if (p.y >= y - 0.6) game.seen.add(`${c}/${y}`);
    svg.querySelector('polyline').setAttribute('points', [...run.frames.slice(0, p.i + 1), p].map((f) => `${x(f.c)},${f.y * h}`).join(' '));
    svg.querySelector('g').setAttribute('transform', `translate(${x(p.c)} ${Math.min(p.y * h, ladder.height * h - 13)})`);
    const under = Math.round(p.c);
    if (timer && under !== run.under) {
      run.under = under;
      each('[data-end]', (el) => el.classList.toggle('near', Number(el.dataset.end) === under));
      show(`${game.names[run.i]}, 이대로 내려가면`, game.results[under]);
    }
  }
  const open = ladder.rungs.filter(([c, y]) => game.open || game.seen.has(`${c}/${y}`));
  if (open.length !== size.rungs) {
    size.rungs = open.length;
    svg.querySelectorAll('path')[1].setAttribute('d', open.map(([c, y]) => `M${x(c)} ${y * h}H${x(c + 1)}`).join(''));
  }
}

function step() {
  if (!timer) return;
  draw(performance.now() - run.began);
  // 사다리가 화면보다 길면 내려가는 사람을 따라간다. 직접 화면을 밀면 멈춘다.
  const below = board.querySelector('g').getBoundingClientRect().bottom + 90 - innerHeight;
  if (run.follow && below > 0) scrollBy(0, below);
  requestAnimationFrame(step);
}

function list() {
  found.innerHTML = game.names.map((n, i) => (game.done.has(i) ? `<div class="row"><span>${esc(n)}</span><b>${esc(game.results[game.ladder.goal[i]])}</b></div>` : '')).join('');
  each('[data-start]', (el) => el.classList.toggle('on', run?.i === Number(el.dataset.start)));
  each('[data-end]', (el) => { if (!timer) el.classList.remove('near'); el.classList.toggle('on', !timer && !!run && game.ladder.goal[run.i] === Number(el.dataset.end)); });
  all.hidden = game.done.size === game.names.length;
  screen.setAttribute('aria-busy', String(!!timer));
}

function stop() {
  clearTimeout(timer);
  timer = 0;
}

function arrive() {
  stop();
  game.done.add(run.i);
  if (game.done.size === game.names.length) game.open = true;
  draw(Infinity);
  list();
  show(game.names[run.i], game.results[game.ladder.goal[run.i]]);
}

function go(i) {
  if (timer) {
    const same = run.i === i;
    arrive(); // 내려가던 사람은 바로 도착시킨다
    if (same) return;
  }
  const points = trace(game.ladder, i);
  const frames = pace(points, game.ladder.height);
  const turns = points.flatMap(([c, y], k) => (k && points[k - 1][0] !== c ? [[Math.min(c, points[k - 1][0]), y]] : []));
  run = { i, frames, turns, under: -1, began: performance.now(), follow: true };
  timer = setTimeout(arrive, frames.at(-1).t);
  list();
  paint();
  requestAnimationFrame(step);
}

function start() {
  stop();
  run = null;
  try {
    const names = parseNames(form.elements.names.value);
    const results = checkInput(names, parseNames(form.elements.results.value));
    game = { names, results, ladder: buildLadder(names.length), done: new Set(), seen: new Set(), open: false };
  } catch (e) {
    game = null;
    board.innerHTML = found.innerHTML = '';
    all.hidden = true;
    screen.innerHTML = `<p>입력을 확인해 주세요</p><p class="msg">${esc(e.message)}</p>`;
    return;
  }
  board.innerHTML = `<div${game.names.length > 7 ? ' class="tight"' : ''} style="--n:${game.names.length}"><div class="ends">${game.names.map((n, i) => `<button type="button" data-start="${i}">${esc(n)}</button>`).join('')}</div><div class="lines"></div><div class="ends">${game.results.map((r, c) => `<b data-end="${c}">${esc(r)}</b>`).join('')}</div></div>`;
  show('사다리에 오른 사람', `${game.names.length}명`);
  paint();
  list();
}

form.addEventListener('submit', (e) => { e.preventDefault(); start(); });
form.addEventListener('input', start);
board.addEventListener('click', (e) => { const b = e.target.closest('[data-start]'); if (b) go(Number(b.dataset.start)); });
all.addEventListener('click', () => {
  stop();
  run = null;
  game.open = true;
  game.names.forEach((_, i) => game.done.add(i));
  paint();
  list();
  show('결과를 모두 열었습니다', `${game.names.length}명`);
});
for (const type of ['wheel', 'touchmove']) addEventListener(type, () => { if (run) run.follow = false; }, { passive: true });
let width = 0;
new ResizeObserver(() => { if (board.clientWidth !== width) { width = board.clientWidth; paint(); } }).observe(board);
start();
