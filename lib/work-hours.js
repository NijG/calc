// 근무시간 = 출근부터 퇴근까지 − 휴게시간 (근로기준법 제50조: 근로시간은 휴게시간을 제외하고 센다)
// 휴게 기준은 제54조(근로시간 4시간에 30분, 8시간에 1시간 이상), 야간은 제56조(오후 10시~오전 6시)
// 휴게시간을 뺀 근무시간으로 휴게 기준을 판단한다. 퇴근이 출근보다 이르면 다음 날 퇴근한 것으로 본다.
const DAY = 1440;
const DAY_LIMIT = 8 * 60;
const WEEK_LIMIT = 40 * 60;
const WEEK_MAX = 52 * 60; // 제50조 40시간 + 제53조 연장 12시간

function parse(t, name) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(t || '');
  if (!m) throw new Error(`${name} 시각을 입력해 주세요.`);
  return Number(m[1]) * 60 + Number(m[2]);
}

function shift(start, end, rest, prefix) {
  const from = parse(start, `${prefix}출근`);
  let to = parse(end, `${prefix}퇴근`);
  if (from === to) throw new Error(`${prefix}출근과 퇴근 시각이 같습니다.`);
  if (to < from) to += DAY;
  if (!Number.isInteger(rest) || rest < 0) throw new Error(`${prefix}휴게시간은 0 이상의 분 단위 정수로 입력해 주세요.`);
  if (rest >= to - from) throw new Error(`${prefix}휴게시간은 출근부터 퇴근까지의 시간보다 짧아야 합니다.`);
  return { from, to, stay: to - from, work: to - from - rest };
}

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));

function text(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m}분`;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}

function checkBreak(work, rest) {
  if (work < 240) return ['없음 (4시간 미만)', '법으로 정한 휴게시간이 없는 근무'];
  const need = work < DAY_LIMIT ? 30 : 60;
  const label = `${text(need)} 이상`;
  if (rest < need) {
    if (work === 240) return [label, `${need - rest}분 부족 (본인이 쉬지 않겠다고 요청한 경우는 예외)`];
    return [label, `${need - rest}분 부족`];
  }
  if (work >= 720) return [label, '1시간 기준은 충족 (12시간 이상 근무는 추가 휴게 확인 필요)'];
  return [label, '기준 충족'];
}

export function workHours({ start, end, rest, days, start2, end2, rest2, days2 }) {
  if (![days, days2].every(d => Number.isInteger(d) && d >= 0)) throw new Error('근무 일수는 0 이상의 정수로 입력해 주세요.');
  if (days < 1) throw new Error('1주 근무 일수는 1일 이상이어야 합니다.');
  if (days + days2 > 7) throw new Error('1주 근무 일수의 합계는 7일을 넘을 수 없습니다.');

  const a = shift(start, end, rest, '');
  const b = days2 > 0 ? shift(start2, end2, rest2, '다른 날 ') : { work: 0 };

  const week = a.work * days + b.work * days2;
  const overDaily = Math.max(0, a.work - DAY_LIMIT) * days + Math.max(0, b.work - DAY_LIMIT) * days2;
  // 하루 8시간을 넘은 시간을 먼저 세고, 나머지가 1주 40시간을 넘으면 더한다(같은 시간을 두 번 세지 않는다)
  const overtime = overDaily + Math.max(0, week - overDaily - WEEK_LIMIT);
  const night = overlap(a.from, a.to, 0, 360) + overlap(a.from, a.to, 1320, 1800);
  const [breakNeed, breakCheck] = checkBreak(a.work, rest);

  return {
    dayText: text(a.work),
    dayHours: a.work / 60,
    stayText: text(a.stay),
    weekText: text(week),
    overtimeText: text(overtime),
    limitText: week > WEEK_MAX ? `${text(week - WEEK_MAX)} 초과` : '52시간 이내',
    monthHours: (week / 60) * 365 / 7 / 12,
    breakNeed,
    breakCheck,
    nightText: text(night),
  };
}
