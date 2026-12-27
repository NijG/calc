// 첫 화면: 액정에 오늘 날짜를 보여 주고, 찾기 칸에 적은 말로 단추를 추린다.
import { lcd } from './lcd.js';
import { weekNumber } from './lib/week-number.js';

const now = new Date();
const ymd = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((v) => String(v).padStart(2, '0'));
const set = (id, v) => { document.getElementById(id).textContent = v; };
document.getElementById('today').innerHTML = lcd(`${ymd[1]}.${ymd[2]}`);
const week = weekNumber({ date: ymd.join('-'), system: 'iso' });
set('today-day', week.weekday);
set('today-week', week.label);
set('today-left', week.daysLeft ? `올해 ${week.daysLeft}일 남음` : '올해 마지막 날');

const find = document.getElementById('find');
const squash = (s) => s.toLowerCase().replace(/[\s·]/g, '');
find.addEventListener('input', () => {
  const q = squash(find.value);
  for (const li of document.querySelectorAll('.keys li')) li.hidden = !squash(li.dataset.find || li.textContent).includes(q);
  for (const g of document.querySelectorAll('.group')) g.hidden = !g.querySelector('li:not([hidden])');
  document.getElementById('none').hidden = !!document.querySelector('.group:not([hidden])');
});
find.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const only = document.querySelectorAll('.keys li:not([hidden]) a');
  if (find.value.trim() && only.length) only[0].click();
});
