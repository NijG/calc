import { fitSize, sizeText, squeeze } from '../lib/image-fit.js';
import { lcd } from '../lcd.js';

const form = document.getElementById('tool-form');
const screen = document.getElementById('tool-lcd');
const result = document.getElementById('tool-result');
let files = [], turn = 0;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const show = (label, value) => { screen.innerHTML = `<p>${esc(label)}</p>${lcd(value)}`; };

async function shrink(file, maxSide, maxBytes, type) {
  const bitmap = await createImageBitmap(file);
  const [w, h] = fitSize(bitmap.width, bitmap.height, maxSide);
  const canvas = document.createElement('canvas');
  const encode = (quality, scale) => new Promise((done, fail) => {
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff'; // JPG에는 투명한 부분이 없어서 흰색으로 채운다
    if (type === 'image/jpeg') g.fillRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const size = `${canvas.width}×${canvas.height}`;
    canvas.toBlob((blob) => (blob ? done({ blob, size: blob.size, pixels: size }) : fail(new Error('이 브라우저에서는 바꿀 수 없는 사진입니다.'))), type, quality);
  });
  try { return await squeeze(encode, maxBytes); } finally { bitmap.close(); }
}

async function run() {
  const mine = ++turn; // 옵션을 바꾸면 앞의 작업 결과는 버린다
  for (const a of result.querySelectorAll('a')) URL.revokeObjectURL(a.href);
  result.innerHTML = '';
  if (!files.length) return show('줄인 뒤 용량', '0KB');
  const [maxSide, maxBytes, type] = [Number(form.elements.side.value), Number(form.elements.bytes.value) * 1024, form.elements.type.value];
  let before = 0, after = 0;
  for (const [i, file] of files.entries()) {
    show(`줄이는 중 (${i + 1}/${files.length})`, '0KB');
    let row;
    try {
      const r = await shrink(file, maxSide, maxBytes, type);
      if (mine !== turn) return;
      before += file.size; after += r.size;
      const ext = r.blob.type === 'image/webp' ? 'webp' : r.blob.type === 'image/png' ? 'png' : 'jpg';
      const name = `${file.name.replace(/\.[^.]+$/, '')}-small.${ext}`;
      const note = r.size >= file.size ? ' 원본이 이미 더 작습니다.' : maxBytes && r.size > maxBytes ? ' 목표 용량까지 줄이지 못했습니다.' : '';
      row = `<div class="row"><span>${esc(file.name)}<br><small>${sizeText(file.size)} → <b>${sizeText(r.size)}</b>, ${r.pixels}${note}</small></span><a class="button" href="${URL.createObjectURL(r.blob)}" download="${esc(name)}">저장</a></div>`;
    } catch {
      if (mine !== turn) return;
      row = `<div class="row"><span>${esc(file.name)}<br><small>열 수 없는 파일입니다. JPG, PNG, WebP 사진을 골라 주세요.</small></span></div>`;
    }
    result.insertAdjacentHTML('beforeend', row);
  }
  if (!before) return show('줄이지 못했습니다', '0KB');
  show(`줄이기 전 ${sizeText(before)}, 줄인 뒤`, sizeText(after));
}

form.elements.files.addEventListener('change', () => { files = [...form.elements.files.files]; run(); });
for (const k of ['side', 'bytes', 'type']) form.elements[k].addEventListener('change', run);
form.addEventListener('submit', (e) => e.preventDefault());
const drop = document.getElementById('drop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); });
drop.addEventListener('drop', (e) => { e.preventDefault(); files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/')); run(); });
