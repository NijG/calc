// 무순위 청약 페이지: 접수가 끝난 공고를 숨기고, 접수가 시작되면 마감 시각으로 바꿔 보여 준다.
import { lcd } from './lcd.js';

const two = (n) => String(n).padStart(2, '0');
const clock = (ms) => { const d = new Date(ms + 9 * 36e5); return `${two(d.getUTCMonth() + 1)}.${two(d.getUTCDate())} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
const day = (ms) => Math.floor((ms + 9 * 36e5) / 864e5);

function refresh() {
  const now = Date.now();
  for (const li of document.querySelectorAll('.homes li')) {
    const [from, to] = [Number(li.dataset.from), Number(li.dataset.to)];
    li.hidden = to <= now;
    const open = now >= from;
    const state = open ? '마감' : '시작';
    const el = li.querySelector('.state');
    if (el.textContent !== state) { el.textContent = state; li.querySelector('.clock').innerHTML = lcd(clock(open ? to : from)); }
    const d = day(open ? to : from) - day(now);
    li.querySelector('.left').textContent = d === 0 ? ' 오늘' : d === 1 ? ' 내일' : ` ${d}일 뒤`;
  }
  const any = document.querySelector('.homes li:not([hidden])');
  document.getElementById('no-homes').hidden = !!any;
}
refresh();
setInterval(refresh, 60e3);
