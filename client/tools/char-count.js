import { countChars } from '../lib/char-count.js';
import { lcd } from '../lcd.js';

const form = document.getElementById('tool-form');
const nf = new Intl.NumberFormat('ko-KR');
const set = (id, v) => { document.getElementById(id).textContent = v; };

function run() {
  const r = countChars(form.elements.text.value, form.elements.limit.value);
  document.getElementById('tool-lcd').innerHTML = `<p>${r.left == null ? '글자 수 (공백 포함)' : r.left >= 0 ? `글자 수 (공백 포함), ${nf.format(r.left)}자 더 쓸 수 있음` : `글자 수 (공백 포함), ${nf.format(-r.left)}자 넘침`}</p>${lcd(`${nf.format(r.all)}자`)}`;
  set('no-space', `${nf.format(r.noSpace)}자`);
  set('euckr', `${nf.format(r.euckr)}바이트`);
  set('utf8', `${nf.format(r.utf8)}바이트`);
  set('words', `${nf.format(r.words)}개`);
  set('lines', `${nf.format(r.lines)}줄`);
  set('paper', `${nf.format(r.paper)}장`);
}
form.addEventListener('input', run);
form.addEventListener('submit', (e) => e.preventDefault());
document.getElementById('clear').addEventListener('click', () => { form.elements.text.value = ''; run(); form.elements.text.focus(); });
run();
