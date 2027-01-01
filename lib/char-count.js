// 글자 수 세기. 줄바꿈은 글자로 세지 않고 줄 수로 따로 알려 준다.
// 바이트는 두 가지다: UTF-8(한글 3바이트)과, 한글을 2바이트로 세는 방식(EUC-KR, 채용 사이트에서 흔히 씀).
const seg = new Intl.Segmenter('ko', { granularity: 'grapheme' });

export function countChars(text, limit = 0) {
  const s = String(text ?? '').replace(/\r\n?/g, '\n');
  const flat = s.replace(/\n/g, '');
  // 눈에 보이는 한 글자를 1로 센다. 합쳐진 이모지도 한 글자다.
  const chars = [...seg.segment(flat)].map((x) => x.segment);
  const all = chars.length;
  const noSpace = chars.filter((c) => c.trim()).length;
  const max = Number(limit) > 0 ? Math.floor(Number(limit)) : 0;
  return {
    all, noSpace,
    utf8: new TextEncoder().encode(flat).length,
    euckr: [...flat].reduce((n, c) => n + (c.codePointAt(0) < 128 ? 1 : 2), 0),
    words: (s.match(/\S+/g) || []).length,
    lines: s ? s.split('\n').length : 0,
    paper: Math.ceil(all / 200), // 200자 원고지 (글자 수로만 나눈 값)
    left: max ? max - all : null,
  };
}
