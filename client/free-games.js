// 무료 게임 페이지: 마감이 지난 항목을 숨기고, 하루 안에 끝나는 항목에는 남은 시간을 보여 준다.
(() => {
  // 쓰레드 카드용 화면 캡처(E:\THREAD의 photos.js가 #capture를 붙여 연다)는 몇 시간 뒤에 읽히므로 남은 시간을 넣지 않는다.
  const capture = location.hash === '#capture';
  const refresh = () => {
    const now = Date.now();
    for (const li of document.querySelectorAll('.game-list li')) {
      li.hidden = Number(li.dataset.hide || Infinity) <= now;
      const left = capture ? 0 : Number(li.dataset.ends || 0) - now;
      let tag = li.querySelector('.left');
      if (left <= 0 || left > 864e5) { tag?.remove(); continue; }
      if (!tag) { tag = document.createElement('span'); tag.className = 'tag warn left'; li.querySelector('.game-head').append(tag); }
      const h = Math.floor(left / 36e5), m = Math.floor(left / 6e4) % 60;
      tag.textContent = h ? `${h}시간 ${m}분 남음` : `${m}분 남음`;
    }
    for (const s of document.querySelectorAll('main section')) s.hidden = !s.querySelector('li:not([hidden])');
    document.getElementById('no-games').hidden = !!document.querySelector('.game-list li:not([hidden])');
  };
  refresh();
  setInterval(refresh, 60e3);
})();
