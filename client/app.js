// 페이지에 박힌 설정(#calc-config)을 읽어 폼을 계산 함수에 연결한다. 대표 결과는 액정에, 나머지는 아래 목록에 쓴다.
import { lcd, readWon } from './lcd.js';

const cfg = JSON.parse(document.getElementById('calc-config').textContent);
const mod = await import(`./lib/${cfg.module}`);
const fn = mod[cfg.fn];
const form = document.getElementById('calc-form');
const out = document.getElementById('calc-result');
const screen = document.getElementById('calc-lcd');
const main = cfg.outputs.find(o => o.main);

const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
for (const inp of cfg.inputs) {
  const el = form.elements[inp.id];
  if (inp.default === 'today') el.value = today;
}

const nf = new Intl.NumberFormat('ko-KR');
const fmt = {
  won: v => `${nf.format(Math.round(v))}원`,
  days: v => `${nf.format(v)}일`,
  hours: v => `${Math.round(v * 100) / 100}시간`,
  age: v => `${v}세`,
  number: v => nf.format(v),
  m2: v => `${nf.format(v)}㎡`,
  pyeong: v => `${nf.format(v)}평`,
  bool: v => (v ? '예' : '아니요'),
  text: v => String(v),
};

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

// 표 출력: 숫자는 천 단위 구분, 글자는 그대로. 행에 current가 있으면 강조한다.
function table(rows, o) {
  const head = o.columns.map(([, l]) => `<th>${esc(l)}</th>`).join('');
  const cell = (k, v) => (k === 'n' || typeof v !== 'number' ? esc(v) : nf.format(v));
  const body = rows.map(r => `<tr${r.current ? ' class="current"' : ''}>${o.columns.map(([k]) => `<td>${cell(k, r[k])}</td>`).join('')}</tr>`).join('');
  return `<details><summary>${esc(o.label)} 펼치기 (${rows.length}${esc(o.unit || '회')})</summary><div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
}

function run() {
  const args = {};
  for (const inp of cfg.inputs) {
    const raw = form.elements[inp.id].value;
    args[inp.id] = inp.type === 'number' ? (inp.integer ? parseInt(raw, 10) : Number(raw)) : raw;
  }
  for (const el of form.querySelectorAll('.read')) el.textContent = readWon(form.elements[el.dataset.for].value);
  try {
    const res = fn(args);
    screen.innerHTML = `<p>${esc(main.label)}</p>${lcd(fmt[main.format](res[main.key]))}`;
    out.innerHTML = cfg.outputs.filter(o => o !== main).map(o => {
      if (o.format === 'table') return table(res[o.key], o);
      return `<div class="row"><span>${esc(o.label)}</span><b>${esc(fmt[o.format](res[o.key]))}</b></div>`;
    }).join('');
  } catch (e) {
    screen.innerHTML = `<p>입력을 확인해 주세요</p><p class="msg">${esc(e.message)}</p>`;
    out.innerHTML = '';
  }
}

form.addEventListener('input', run);
form.addEventListener('submit', e => { e.preventDefault(); run(); });
run();
