import { buildLadder, checkInput, trace } from '../lib/ladder.js';
import { parseNames } from '../lib/random-draw.js';
import { lcd } from '../lcd.js';

const form = document.getElementById('tool-form');
const screen = document.getElementById('tool-lcd');
const board = document.getElementById('board');
const found = document.getElementById('found');
const all = document.getElementById('all');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const show = (label, value) => { screen.innerHTML = `<p>${esc(label)}</p>${[...value].length <= 12 ? lcd(value) : `<p class="msg">${esc(value)}</p>`}`; };
const still = matchMedia('(prefers-reduced-motion: reduce)');

let game = null, timer = 0, began = 0, ms = 0;

// 사다리는 화면 폭에 맞춰 점(px) 단위로 그린다. 첫 사람이 출발하기 전에는 가로줄을 가려 둔다.
function paint() {
  if (!game) return;
  const box = board.querySelector('.lines');
  const w = box.clientWidth / game.ladder.n, h = game.ladder.height <= 14 ? 28 : 22;
  const x = (c) => (c + 0.5) * w, y = (v) => v * h;
  const [W, H] = [box.clientWidth, y(game.ladder.height)];
  const posts = [...Array(game.ladder.n).keys()].map((c) => `M${x(c)} 0V${H}`).join('');
  const bars = game.open ? game.ladder.rungs.map(([c, v]) => `M${x(c)} ${y(v)}H${x(c + 1)}`).join('') : '';
  const line = game.now == null ? '' : `<polyline pathLength="1" points="${trace(game.ladder, game.now).map(([c, v]) => `${x(c)},${y(v)}`).join(' ')}"/>`;
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${posts}${bars}"/>${line}</svg>${game.open ? '' : '<p>이름을 누르면 출발합니다</p>'}`;
  // 내려가는 도중에 화면 폭이 바뀌어 다시 그려도 지나온 곳부터 이어서 움직인다
  if (timer) box.querySelector('polyline').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, delay: began - performance.now(), fill: 'backwards' });
}

function list() {
  found.innerHTML = game.names.map((n, i) => (game.done.has(i) ? `<div class="row"><span>${esc(n)}</span><b>${esc(game.results[game.ladder.goal[i]])}</b></div>` : '')).join('');
  board.querySelectorAll('[data-end]').forEach((el) => el.classList.toggle('on', game.now != null && !timer && game.ladder.goal[game.now] === Number(el.dataset.end)));
  all.hidden = game.done.size === game.names.length;
}

function arrive(i) {
  timer = 0;
  game.done.add(i);
  show(game.names[i], game.results[game.ladder.goal[i]]);
  list();
}

function go(i) {
  clearTimeout(timer);
  game.open = true;
  game.now = i;
  board.querySelectorAll('[data-start]').forEach((b) => b.classList.toggle('on', Number(b.dataset.start) === i));
  ms = still.matches ? 0 : Math.min(3200, 900 + game.ladder.height * 90);
  began = performance.now();
  timer = setTimeout(() => arrive(i), ms);
  paint();
  show('내려가는 중', game.names[i]);
  list();
}

function start() {
  clearTimeout(timer);
  timer = 0;
  try {
    const names = parseNames(form.elements.names.value);
    const results = checkInput(names, parseNames(form.elements.results.value));
    game = { names, results, ladder: buildLadder(names.length), done: new Set(), now: null, open: false };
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
  clearTimeout(timer);
  timer = 0;
  game.open = true;
  game.now = null;
  board.querySelectorAll('[data-start]').forEach((b) => b.classList.remove('on'));
  game.names.forEach((_, i) => game.done.add(i));
  paint();
  show('결과를 모두 열었습니다', `${game.names.length}명`);
  list();
});
let width = 0;
new ResizeObserver(() => { if (board.clientWidth !== width) { width = board.clientWidth; paint(); } }).observe(board);
start();
