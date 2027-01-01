import { draw, parseNames } from '../lib/random-draw.js';
import { lcd } from '../lcd.js';

const form = document.getElementById('tool-form');
const screen = document.getElementById('tool-lcd');
const result = document.getElementById('tool-result');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fail = (e) => { screen.innerHTML = `<p>입력을 확인해 주세요</p><p class="msg">${esc(e.message)}</p>`; };

function count() {
  try {
    const n = parseNames(form.elements.names.value).length;
    screen.innerHTML = `<p>넣은 이름</p>${lcd(`${n}개`)}`;
  } catch (e) { fail(e); }
}
form.addEventListener('input', () => { result.innerHTML = ''; count(); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    const won = draw(parseNames(form.elements.names.value), Number(form.elements.count.value));
    screen.innerHTML = `<p>${won.length === 1 ? '뽑힌 이름' : `첫 번째로 뽑힌 이름 (모두 ${won.length}개)`}</p>${[...won[0]].length <= 12 ? lcd(won[0]) : `<p class="msg">${esc(won[0])}</p>`}`;
    result.innerHTML = won.map((name, i) => `<div class="row"><span>${i + 1}번째</span><b>${esc(name)}</b></div>`).join('');
  } catch (err) { result.innerHTML = ''; fail(err); }
});
count();
