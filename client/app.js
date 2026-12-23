// 페이지에 박힌 설정(#calc-config)을 읽어 폼을 계산 함수에 연결한다.
const cfg = JSON.parse(document.getElementById('calc-config').textContent);
const mod = await import(`./lib/${cfg.module}`);
const fn = mod[cfg.fn];
const form = document.getElementById('calc-form');
const out = document.getElementById('calc-result');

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

function table(rows, columns) {
  const head = columns.map(([, l]) => `<th>${esc(l)}</th>`).join('');
  const body = rows.map(r => `<tr>${columns.map(([k]) => `<td>${k === 'n' ? r[k] : nf.format(r[k])}</td>`).join('')}</tr>`).join('');
  return `<details><summary>회차별 상환표 펼치기 (${rows.length}회)</summary><div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
}

function run() {
  const args = {};
  for (const inp of cfg.inputs) {
    const raw = form.elements[inp.id].value;
    args[inp.id] = inp.type === 'number' ? (inp.integer ? parseInt(raw, 10) : Number(raw)) : raw;
  }
  try {
    const res = fn(args);
    out.innerHTML = cfg.outputs.map(o => {
      if (o.format === 'table') return table(res[o.key], o.columns);
      return `<div class="row${o.main ? ' main' : ''}"><span>${esc(o.label)}</span><b>${esc(fmt[o.format](res[o.key]))}</b></div>`;
    }).join('');
  } catch (e) {
    out.innerHTML = `<div class="error">${esc(e.message)}</div>`;
  }
}

form.addEventListener('input', run);
form.addEventListener('submit', e => { e.preventDefault(); run(); });
run();
