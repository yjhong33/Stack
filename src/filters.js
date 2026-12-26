// CSS filter functions evaluated on pixels. ctx.filter is missing in some
// WebKit versions, where themes would silently lose their colour.
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const mul = (a, b) => {
  // a after b; each is a 3x4 colour matrix with offsets in 0..1.
  const o = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      o.push(
        a[r * 4] * b[c] +
          a[r * 4 + 1] * b[4 + c] +
          a[r * 4 + 2] * b[8 + c] +
          (c === 3 ? a[r * 4 + 3] : 0),
      );
  return o;
};
const lerp = (full, k) => I.map((v, i) => v + (full[i] - v) * k);
const GRAY = [0.2126, 0.7152, 0.0722, 0];
const FN = {
  grayscale: (v) => lerp([...GRAY, ...GRAY, ...GRAY], v),
  saturate: (v) => lerp([...GRAY, ...GRAY, ...GRAY], 1 - v),
  sepia: (v) =>
    lerp(
      [0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0],
      v,
    ),
  brightness: (v) => [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0],
  contrast: (v) => {
    const o = 0.5 - v / 2;
    return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o];
  },
};
export function filterMatrix(text) {
  let m = I;
  for (const [, name, value] of (text || "").matchAll(/([a-z]+)\(([\d.]+)\)/g))
    m = mul(FN[name](Number(value)), m);
  return m;
}
export function applyFilter(canvas, text) {
  if (!text) return canvas;
  const c = canvas.getContext("2d", { willReadFrequently: true }),
    image = c.getImageData(0, 0, canvas.width, canvas.height),
    d = image.data,
    m = filterMatrix(text);
  const [a, b, e, p, f, g, h, q, i, j, k, s] = m,
    P = p * 255,
    Q = q * 255,
    S = s * 255;
  for (let n = 0; n < d.length; n += 4) {
    const x = d[n],
      y = d[n + 1],
      z = d[n + 2];
    d[n] = a * x + b * y + e * z + P;
    d[n + 1] = f * x + g * y + h * z + Q;
    d[n + 2] = i * x + j * y + k * z + S;
  }
  c.putImageData(image, 0, 0);
  return canvas;
}
