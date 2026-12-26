/* Los Angeles after dark, drawn by hand in code: papers for the pieces and the
   room the app itself stands in. Everything is a share of the width, so a
   thumbnail and a saved file look the same. */
const rnd = (n) => {
  const v = Math.sin(n * 91.7 + 7.7) * 43758.5453;
  return v - Math.floor(v);
};
const INK = "#0a0716";
/** A tall fan palm as they line the streets: bare trunk, round spiky head. */
export function palm(c, x, y, h, lean = 0, seed = 1, color = INK) {
  const tx = x + lean * h,
    ty = y - h,
    r = h * 0.13,
    w = h * 0.0075;
  c.fillStyle = c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x - w * 1.5, y);
  c.quadraticCurveTo(x - w + lean * h * 0.2, y - h * 0.55, tx - w * 0.6, ty);
  c.lineTo(tx + w * 0.6, ty);
  c.quadraticCurveTo(x + w + lean * h * 0.2, y - h * 0.55, x + w * 1.5, y);
  c.fill();
  // the skirt of old leaves under the head
  c.beginPath();
  c.moveTo(tx - r * 0.12, ty);
  c.lineTo(tx - r * 0.16, ty + r * 0.5);
  c.lineTo(tx + r * 0.15, ty + r * 0.46);
  c.lineTo(tx + r * 0.12, ty);
  c.fill();
  c.beginPath(); // the heart of the crown, uneven like the leaves around it
  c.ellipse(tx, ty - r * 0.12, r * 0.58, r * 0.5, 0, 0, 7);
  c.fill();
  const n = 13;
  c.lineWidth = Math.max(0.4, h * 0.0012);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.8 + (1.4 * i) / (n - 1)) + (rnd(seed + i) - 0.5) / 5,
      s = r * (0.2 + rnd(seed + i * 3) * 0.42),
      fx = tx + Math.cos(a) * s,
      fy = ty + Math.sin(a) * s;
    c.moveTo(tx, ty);
    c.lineTo(fx, fy);
    for (let k = -5; k <= 5; k++) {
      const b = a + k * 0.21,
        l = r * (0.74 - Math.abs(k) * 0.05),
        ex = fx + Math.cos(b) * l,
        ey = fy + Math.sin(b) * l + l * 0.16,
        q = l * 0.045;
      c.moveTo(fx, fy);
      c.lineTo(
        (fx + ex) / 2 - Math.sin(b) * q,
        (fy + ey) / 2 + Math.cos(b) * q,
      );
      c.lineTo(ex, ey);
      c.lineTo(
        (fx + ex) / 2 + Math.sin(b) * q,
        (fy + ey) / 2 - Math.cos(b) * q,
      );
      c.closePath();
    }
  }
  c.fill();
  c.stroke();
}
export function stars(c, W, H, n, size = 1, seed = 0) {
  c.fillStyle = "#fff4e4";
  for (let i = 0; i < n; i++) {
    const r = W * 0.0012 * size * (0.5 + rnd(i + seed + 40) * 1.5);
    c.globalAlpha = 0.25 + rnd(i + seed + 80) * 0.65;
    c.beginPath();
    c.arc(rnd(i + seed) * W, Math.pow(rnd(i + seed + 20), 1.2) * H, r, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}
const wash = (c, W, H, y0, y1, stops) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, y0, W, H - y0);
};
/** Downtown: towers on `y`, windows lit. */
export function towers(c, W, y, tall, color = INK, lit = 0.42) {
  const set = [
    0.16, 0.22, 0.15, 0.3, 0.24, 0.42, 0.34, 0.62, 0.5, 0.86, 0.7, 1, 0.78,
    0.56, 0.74, 0.44, 0.52, 0.3, 0.36, 0.2, 0.26, 0.15, 0.19,
  ];
  const q = W / set.length;
  set.forEach((v, i) => {
    const h = tall * v,
      w = q * (0.86 + rnd(i) * 0.3),
      x = i * q;
    c.fillStyle = color;
    c.fillRect(x, y - h, w, h + 1);
    if (i === 11) {
      c.beginPath(); // the crown of the tallest one
      c.arc(x + w / 2, y - h, w / 2, Math.PI, 0);
      c.fill();
      c.fillRect(x + w / 2 - w * 0.03, y - h - w * 1.05, w * 0.06, w);
    }
    const s = q * 0.13;
    for (let a = 0; a < 5; a++)
      for (let b = 0; b * s * 1.9 < h - s * 2; b++) {
        const k = rnd(i * 31 + a * 7 + b * 13);
        if (k > lit) continue;
        c.fillStyle = k < 0.05 ? "#ff8fb0" : k < 0.12 ? "#a9e6e4" : "#ffcf86";
        c.globalAlpha = 0.45 + rnd(i + a + b * 3) * 0.55;
        c.fillRect(
          x + w * 0.1 + a * w * 0.17,
          y - h + s * 1.2 + b * s * 1.9,
          s * 0.72,
          s,
        );
      }
    c.globalAlpha = 1;
  });
}
/** The grid of streets as it lies below the hills. */
export function streets(c, W, y, H) {
  const deep = H - y,
    dot = (x, v, r, color, a) => {
      c.globalAlpha = a;
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, v, r, 0, 7);
      c.fill();
    };
  wash(c, W, H, y, H, [
    [0, "#b85a3c"],
    [0.16, "#5c2b40"],
    [0.5, "#26142f"],
    [1, "#0c0818"],
  ]);
  c.save();
  c.beginPath();
  c.rect(0, y, W, deep);
  c.clip();
  const X = W * 0.53;
  for (let k = -16; k <= 16; k++)
    for (let i = 1; i < 46; i++) {
      const t = Math.pow(i / 46, 2.1),
        main = k % 4 === 0,
        n = k * 60 + i;
      if (!main && rnd(n) < 0.35) continue;
      dot(
        X + k * W * (0.018 + t * 0.3),
        y + t * deep * 1.05,
        W * (0.0014 + t * 0.0052) * (main ? 1.5 : 1),
        rnd(n + 5) < 0.1
          ? "#ff7d8f"
          : rnd(n + 9) < 0.14
            ? "#bfe9ee"
            : "#ffb95e",
        (main ? 0.95 : 0.6) * (1 - t * 0.35),
      );
    }
  for (let j = 1; j < 15; j++) {
    const t = Math.pow(j / 15, 2.1);
    for (let i = 0; i < 96; i++)
      if (rnd(j * 80 + i) > 0.3)
        dot(
          (i / 96) * W + rnd(i + j) * W * 0.008,
          y + t * deep,
          W * (0.0013 + t * 0.0036),
          "#ffc777",
          0.85 * (1 - t * 0.35),
        );
  }
  c.restore();
  c.globalAlpha = 1;
}
export const NIGHT = {
  palms(c, W, H) {
    wash(c, W, H, 0, H, [
      [0, "rgba(10,7,30,.38)"],
      [0.34, "rgba(120,30,110,.18)"],
      [0.62, "rgba(255,77,125,.62)"],
      [0.84, "rgba(255,148,84,.9)"],
      [1, "rgba(255,196,120,.96)"],
    ]);
    stars(c, W, H * 0.4, 46);
    const y = H * 1.01;
    palm(c, W * 0.09, y, H * 0.62, 0.03, 1);
    palm(c, W * 0.22, y, H * 0.42, -0.04, 5);
    palm(c, W * 0.9, y, H * 0.72, -0.03, 9);
    palm(c, W * 0.77, y, H * 0.48, 0.03, 13);
    palm(c, W * 0.98, y, H * 0.38, 0.02, 17);
    palm(c, W * 0.42, y, H * 0.27, 0.02, 21);
    palm(c, W * 0.6, y, H * 0.23, -0.02, 25);
    c.fillStyle = INK;
    c.fillRect(0, H * 0.985, W, H * 0.02);
  },
  city(c, W, H) {
    const y = H * 0.4;
    wash(c, W, H, 0, y, [
      [0, "rgba(8,6,26,.5)"],
      [0.55, "rgba(90,40,120,.25)"],
      [1, "rgba(255,120,96,.6)"],
    ]);
    stars(c, W, y * 0.7, 60);
    towers(c, W, y + 1, Math.min(H * 0.2, W * 0.34));
    streets(c, W, y, H);
  },
  road(c, W, H) {
    wash(c, W, H, 0, H, [
      [0, "rgba(255,95,110,.32)"],
      [0.22, "rgba(20,12,44,.35)"],
      [1, "rgba(6,4,16,.75)"],
    ]);
    const X = W * 0.62,
      Y = H * 0.1;
    c.lineCap = "round";
    // Tail lights leave on the right, head lights come down on the left.
    for (let i = 0; i < 26; i++) {
      const right = i % 2,
        k = (Math.floor(i / 2) + 0.4 + rnd(i) * 0.5) / 13,
        ex = right ? W * (0.62 + k * 0.85) : W * (0.42 - k * 1.05);
      for (const [w, a] of [
        [0.016, 0.12],
        [0.0055, 0.4],
        [0.0018, 1],
      ]) {
        c.strokeStyle = right
          ? i % 3
            ? "#ff3f5e"
            : "#ff8a4c"
          : i % 3
            ? "#ffe9c4"
            : "#ffc46b";
        c.globalAlpha = a * (0.5 + rnd(i + 9) * 0.5);
        c.lineWidth = W * w * (0.7 + k);
        c.beginPath();
        c.moveTo(X + (right ? 1 : -1) * W * 0.012 * (k + 0.2), Y);
        c.bezierCurveTo(
          X + (right ? 0.02 : -0.06) * W,
          H * 0.34,
          ex + (right ? -0.12 : 0.2) * W,
          H * 0.62,
          ex,
          H * 1.04,
        );
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  },
  brick(c, W, H) {
    const w = W / 8,
      h = w * 0.36;
    for (let r = 0; r * h < H; r++)
      for (let i = -1; i < 9; i++) {
        const v = rnd(r * 17 + i);
        c.fillStyle =
          v > 0.5
            ? `rgba(255,170,150,${(v - 0.5) * 0.24})`
            : `rgba(0,0,10,${(0.5 - v) * 0.5})`;
        c.beginPath();
        c.roundRect(
          (i + (r % 2) / 2) * w + w * 0.02,
          r * h + w * 0.02,
          w * 0.96,
          h - w * 0.04,
          w * 0.03,
        );
        c.fill();
      }
    c.strokeStyle = "rgba(5,2,14,.5)";
    c.lineWidth = w * 0.045;
    c.beginPath();
    for (let r = 0; r * h < H; r++) {
      c.moveTo(0, r * h);
      c.lineTo(W, r * h);
      for (let i = 0; i < 9; i++) {
        c.moveTo((i + (r % 2) / 2) * w, r * h);
        c.lineTo((i + (r % 2) / 2) * w, r * h + h);
      }
    }
    c.stroke();
    // light of the signs on the wall
    for (const [x, y, color, r] of [
      [0.5, 0.04, "rgba(255,70,130,.62)", 0.75],
      [0.02, 0.96, "rgba(60,210,205,.4)", 0.7],
      [1, 0.8, "rgba(255,130,80,.32)", 0.6],
    ]) {
      const g = c.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
  },
  stars(c, W, H) {
    wash(c, W, H, 0, H, [
      [0, "rgba(6,4,24,.45)"],
      [0.6, "rgba(120,50,150,.12)"],
      [1, "rgba(255,100,130,.4)"],
    ]);
    stars(c, W, H, 190, 1.25);
  },
};
/** The room behind every screen. Kept dark enough to read on. */
export function drawNight(c, W, H) {
  const u = Math.min(W, H * 0.6);
  wash(c, W, H, 0, H, [
    [0, "#080818"],
    [0.45, "#120e2c"],
    [0.74, "#27123c"],
    [0.92, "#5a2148"],
    [1, "#2a1230"],
  ]);
  stars(c, W, H * 0.6, 90, (u / W) * 1.5);
  c.save();
  const wide = Math.min(W, H * 0.8);
  c.translate((W - wide) / 2, 0);
  towers(c, wide, H * 0.965, u * 0.155, "#0f0820", 0.3);
  c.restore();
  c.fillStyle = "#0a0716";
  c.fillRect(0, H * 0.965, W, H * 0.035 + 1);
  for (let i = 0; i < 80; i++) {
    c.globalAlpha = 0.25 + rnd(i + 4) * 0.55;
    c.fillStyle = i % 7 ? "#ffb95e" : "#ff7d9c";
    c.beginPath();
    c.arc(rnd(i) * W, H * (0.968 + rnd(i + 60) * 0.03), u * 0.0032, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  palm(c, W * 0.045, H, H * 0.66, 0.012, 3);
  palm(c, W * 0.15, H, H * 0.4, -0.02, 8);
  palm(c, W * 0.955, H, H * 0.55, -0.014, 12);
  palm(c, W * 0.86, H, H * 0.33, 0.02, 19);
}
