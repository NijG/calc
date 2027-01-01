// 사진 줄이기에서 쓰는 계산: 긴 변에 맞춘 크기, 용량 표시, 목표 용량에 맞는 화질 찾기.
export function fitSize(w, h, maxSide) {
  const k = maxSide > 0 ? Math.min(1, maxSide / Math.max(w, h)) : 1;
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

export const sizeText = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`);

// encode(화질 0~1, 배율) → { size }. 목표보다 작으면서 화질이 가장 좋은 결과를 고른다. 화질을 낮춰도 크면 크기를 줄인다.
export async function squeeze(encode, maxBytes) {
  const first = await encode(0.85, 1);
  if (!(maxBytes > 0) || first.size <= maxBytes) return first;
  let smallest = first;
  for (let scale = 1; scale > 0.15; scale *= 0.75) {
    let [lo, hi, best] = [0.4, 0.85, null];
    for (let i = 0; i < 5; i++) {
      const q = (lo + hi) / 2;
      const r = await encode(q, scale);
      if (r.size < smallest.size) smallest = r;
      if (r.size <= maxBytes) { best = r; lo = q; } else hi = q;
    }
    if (best) return best;
  }
  return smallest;
}
