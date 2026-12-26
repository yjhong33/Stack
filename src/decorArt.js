/* Stickers drawn for Lookback, reused here with the owner's permission.
   Each one draws itself centred in a box of width `s`. */
function heart(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 1.05, -s * 0.35, -s * 0.45, -s * 1.05, 0, -s * 0.42);
  ctx.bezierCurveTo(s * 0.45, -s * 1.05, s * 1.05, -s * 0.35, 0, s * 0.35);
  ctx.fill();
  ctx.restore();
}
function sparkle(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0);
  ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
  ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0);
  ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s);
  ctx.fill();
  ctx.restore();
}
function star5(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5,
      q = k % 2 ? r * 0.48 : r;
    k
      ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
      : ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fill();
}
function flower(ctx, x, y, s, petal, center = "#ffd23f") {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = petal;
  for (let k = 0; k < 5; k++) {
    ctx.save();
    ctx.rotate((k * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.55, s * 0.36, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function washi(ctx, cx, cy, w, h, rot, [a, b], kind = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  const z = h * 0.18;
  ctx.moveTo(-w / 2, -h / 2);
  for (let k = 0; k <= 4; k++)
    ctx.lineTo(-w / 2 + (k % 2 ? z : 0), -h / 2 + (h * k) / 4);
  ctx.lineTo(w / 2, h / 2);
  for (let k = 4; k >= 0; k--)
    ctx.lineTo(w / 2 - (k % 2 ? z : 0), -h / 2 + (h * k) / 4);
  ctx.closePath();
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = a;
  ctx.fill();
  ctx.clip();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = b;
  if (kind % 3 === 0)
    for (let x = -w / 2; x < w / 2; x += h * 0.5)
      ctx.fillRect(x, -h / 2, h * 0.22, h);
  else if (kind % 3 === 1) {
    for (let x = -w / 2 + h * 0.25; x < w / 2; x += h * 0.45)
      for (let y = -h / 2 + h * 0.25; y < h / 2; y += h * 0.45) {
        ctx.beginPath();
        ctx.arc(x, y, h * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
  } else {
    ctx.fillRect(-w / 2, -h * 0.12, w, h * 0.24);
  }
  ctx.restore();
}
const INK = "#1d1a26";
function outline(ctx, s) {
  ctx.lineWidth = s * 0.035;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}
function heartPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.34);
  ctx.bezierCurveTo(-s * 0.62, -s * 0.05, -s * 0.42, -s * 0.52, 0, -s * 0.2);
  ctx.bezierCurveTo(s * 0.42, -s * 0.52, s * 0.62, -s * 0.05, 0, s * 0.34);
  ctx.closePath();
}
function starPath(ctx, r, inner = 0.48, n = 5) {
  ctx.beginPath();
  for (let k = 0; k < n * 2; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / n,
      q = k % 2 ? r * inner : r;
    k
      ? ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q)
      : ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.closePath();
}
function label(
  ctx,
  text,
  size,
  color,
  font = "StackPop,StackUI,sans-serif",
  weight = 400,
) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(text, 0, size * 0.06);
}
function fit(ctx, text, maxW, size, font) {
  ctx.font = `400 ${size}px ${font}`;
  const w = ctx.measureText(text).width;
  return w > maxW ? (size * maxW) / w : size;
}
export const DECOR = {
  heart: {
    name: "하트",
    h: 1,
    draw(ctx, s) {
      heartPath(ctx, s * 1.25);
      ctx.fillStyle = "#ff4d6d";
      ctx.fill();
      outline(ctx, s);
      ctx.fillStyle = "#ffffffcc";
      ctx.beginPath();
      ctx.ellipse(
        -s * 0.2,
        -s * 0.12,
        s * 0.07,
        s * 0.04,
        -0.6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    },
  },
  hearts: {
    name: "하트 셋",
    h: 1,
    draw(ctx, s) {
      [
        [-0.22, 0.1, 0.62, "#ff8fb7"],
        [0.2, -0.12, 0.5, "#ff4d6d"],
        [0.24, 0.28, 0.32, "#ffc2db"],
      ].forEach(([x, y, k, c]) => {
        ctx.save();
        ctx.translate(x * s, y * s);
        heartPath(ctx, s * k);
        ctx.fillStyle = c;
        ctx.fill();
        outline(ctx, s * 0.8);
        ctx.restore();
      });
    },
  },
  star: {
    name: "별",
    h: 1,
    draw(ctx, s) {
      starPath(ctx, s * 0.48);
      ctx.fillStyle = "#ffd23f";
      ctx.fill();
      outline(ctx, s);
      ctx.fillStyle = "#ffffffaa";
      ctx.beginPath();
      ctx.ellipse(
        -s * 0.08,
        -s * 0.12,
        s * 0.05,
        s * 0.03,
        -0.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    },
  },
  sparkles: {
    name: "반짝",
    h: 1,
    draw(ctx, s) {
      sparkle(ctx, -s * 0.1, s * 0.05, s * 0.36, "#ffd23f");
      sparkle(ctx, s * 0.28, -s * 0.25, s * 0.18, "#ff8fb7");
      sparkle(ctx, s * 0.3, s * 0.3, s * 0.13, "#7aa8ff");
    },
  },
  flower: {
    name: "꽃",
    h: 1,
    draw(ctx, s) {
      ctx.save();
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.24, s * 0.14, s * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        outline(ctx, s * 0.8);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd23f";
      ctx.fill();
      outline(ctx, s * 0.8);
      ctx.restore();
    },
  },
  smile: {
    name: "스마일",
    h: 1,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd23f";
      ctx.fill();
      outline(ctx, s);
      ctx.fillStyle = INK;
      [-1, 1].forEach((k) => {
        ctx.beginPath();
        ctx.ellipse(
          k * s * 0.14,
          -s * 0.1,
          s * 0.045,
          s * 0.08,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      });
      ctx.beginPath();
      ctx.arc(0, s * 0.04, s * 0.22, 0.2, Math.PI - 0.2);
      outline(ctx, s);
      ctx.fillStyle = "#ff8fb780";
      [-1, 1].forEach((k) => {
        ctx.beginPath();
        ctx.ellipse(
          k * s * 0.27,
          s * 0.1,
          s * 0.07,
          s * 0.04,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      });
    },
  },
  cloud: {
    name: "구름",
    h: 0.7,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.18);
      ctx.arc(-s * 0.28, s * 0.04, s * 0.15, Math.PI * 0.6, Math.PI * 1.5);
      ctx.arc(-s * 0.05, -s * 0.08, s * 0.2, Math.PI * 1.1, Math.PI * 1.85);
      ctx.arc(s * 0.22, -s * 0.02, s * 0.16, Math.PI * 1.3, Math.PI * 0.15);
      ctx.arc(s * 0.3, s * 0.12, s * 0.1, Math.PI * 1.6, Math.PI * 0.55);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      outline(ctx, s);
      ctx.fillStyle = "#bcd3ff";
      ctx.beginPath();
      ctx.ellipse(-s * 0.05, s * 0.1, s * 0.22, s * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  sun: {
    name: "해",
    h: 1,
    draw(ctx, s) {
      ctx.save();
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = s * 0.05;
      ctx.lineCap = "round";
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32);
        ctx.lineTo(Math.cos(a) * s * 0.46, Math.sin(a) * s * 0.46);
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd23f";
      ctx.fill();
      outline(ctx, s);
      ctx.fillStyle = INK;
      [-1, 1].forEach((k) => {
        ctx.beginPath();
        ctx.arc(k * s * 0.08, -s * 0.03, s * 0.025, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.beginPath();
      ctx.arc(0, s * 0.04, s * 0.09, 0.3, Math.PI - 0.3);
      outline(ctx, s * 0.7);
    },
  },
  rainbow: {
    name: "무지개",
    h: 0.62,
    draw(ctx, s) {
      const cols = ["#ff5f6d", "#ff9f1c", "#ffd23f", "#2ec98a", "#3d6bff"];
      ctx.save();
      ctx.translate(0, s * 0.2);
      cols.forEach((c, k) => {
        ctx.beginPath();
        ctx.arc(0, 0, s * (0.44 - k * 0.06), Math.PI, 0);
        ctx.strokeStyle = c;
        ctx.lineWidth = s * 0.065;
        ctx.stroke();
      });
      [-1, 1].forEach((k) => {
        ctx.save();
        ctx.translate(k * s * 0.32, s * 0.02);
        ctx.beginPath();
        ctx.arc(-s * 0.07, 0, s * 0.07, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(0, -s * 0.05, s * 0.08, Math.PI, 0);
        ctx.arc(s * 0.08, 0, s * 0.07, Math.PI * 1.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fillStyle = "#fff";
        ctx.fill();
        outline(ctx, s * 0.7);
        ctx.restore();
      });
      ctx.restore();
    },
  },
  crown: {
    name: "왕관",
    h: 0.75,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.25);
      ctx.lineTo(-s * 0.44, -s * 0.2);
      ctx.lineTo(-s * 0.2, s * 0.02);
      ctx.lineTo(0, -s * 0.3);
      ctx.lineTo(s * 0.2, s * 0.02);
      ctx.lineTo(s * 0.44, -s * 0.2);
      ctx.lineTo(s * 0.4, s * 0.25);
      ctx.closePath();
      ctx.fillStyle = "#ffc93c";
      ctx.fill();
      outline(ctx, s);
      [
        [-0.44, -0.22],
        [0, -0.32],
        [0.44, -0.22],
      ].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x * s, y * s, s * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = "#ff5fa2";
        ctx.fill();
        outline(ctx, s * 0.6);
      });
      ctx.fillStyle = "#3d6bff";
      ctx.beginPath();
      ctx.arc(0, s * 0.1, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  cherry: {
    name: "체리",
    h: 1,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.16, s * 0.12);
      ctx.quadraticCurveTo(-s * 0.05, -s * 0.2, s * 0.08, -s * 0.38);
      ctx.moveTo(s * 0.17, s * 0.06);
      ctx.quadraticCurveTo(s * 0.12, -s * 0.2, s * 0.08, -s * 0.38);
      ctx.strokeStyle = "#3c7a3c";
      ctx.lineWidth = s * 0.035;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(s * 0.2, -s * 0.36, s * 0.12, s * 0.05, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = "#4caf50";
      ctx.fill();
      outline(ctx, s * 0.6);
      [
        [-0.18, 0.24, 0.17],
        [0.18, 0.18, 0.16],
      ].forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
        ctx.fillStyle = "#e8203c";
        ctx.fill();
        outline(ctx, s);
        ctx.fillStyle = "#ffffffb0";
        ctx.beginPath();
        ctx.ellipse(
          x * s - r * s * 0.35,
          y * s - r * s * 0.35,
          r * s * 0.2,
          r * s * 0.12,
          -0.6,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      });
    },
  },
  bow: {
    name: "리본",
    h: 0.7,
    draw(ctx, s) {
      const loop = (k) => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
          k * s * 0.15,
          -s * 0.32,
          k * s * 0.5,
          -s * 0.24,
          k * s * 0.42,
          0,
        );
        ctx.bezierCurveTo(k * s * 0.5, s * 0.22, k * s * 0.15, s * 0.2, 0, 0);
        ctx.fillStyle = "#ff8fb7";
        ctx.fill();
        outline(ctx, s);
      };
      [-1, 1].forEach((k) => {
        ctx.beginPath();
        ctx.moveTo(k * s * 0.04, s * 0.04);
        ctx.lineTo(k * s * 0.2, s * 0.32);
        ctx.lineTo(k * s * 0.1, s * 0.3);
        ctx.lineTo(k * s * 0.02, s * 0.36);
        ctx.closePath();
        ctx.fillStyle = "#ff6fa3";
        ctx.fill();
        outline(ctx, s * 0.8);
      });
      loop(-1);
      loop(1);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.07, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#ff5f95";
      ctx.fill();
      outline(ctx, s);
    },
  },
  bolt: {
    name: "번개",
    h: 1,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(s * 0.08, -s * 0.46);
      ctx.lineTo(-s * 0.26, s * 0.06);
      ctx.lineTo(-s * 0.02, s * 0.06);
      ctx.lineTo(-s * 0.12, s * 0.46);
      ctx.lineTo(s * 0.26, -s * 0.08);
      ctx.lineTo(s * 0.02, -s * 0.08);
      ctx.closePath();
      ctx.fillStyle = "#ffe14d";
      ctx.fill();
      outline(ctx, s);
    },
  },
  wow: {
    name: "WOW",
    font: "400 20px StackPop",
    h: 1,
    draw(ctx, s) {
      starPath(ctx, s * 0.48, 0.78, 12);
      ctx.fillStyle = "#ff4d6d";
      ctx.fill();
      outline(ctx, s);
      ctx.save();
      ctx.rotate(-0.12);
      ctx.lineWidth = s * 0.05;
      ctx.strokeStyle = INK;
      ctx.font = `400 ${s * 0.25}px StackPop,StackUI,sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText("WOW!", 0, s * 0.02);
      label(ctx, "WOW!", s * 0.25, "#ffe14d");
      ctx.restore();
    },
  },
  best: {
    name: "BEST DAY",
    font: "400 20px StackPop",
    h: 0.36,
    draw(ctx, s) {
      ctx.save();
      ctx.rotate(-0.04);
      ctx.beginPath();
      ctx.roundRect(-s * 0.46, -s * 0.14, s * 0.92, s * 0.28, s * 0.14);
      ctx.fillStyle = "#3d6bff";
      ctx.fill();
      outline(ctx, s);
      label(ctx, "BEST DAY", s * 0.14, "#ffffff");
      ctx.restore();
      sparkle(ctx, s * 0.44, -s * 0.14, s * 0.07, "#ffd23f");
    },
  },
  love: {
    name: "LOVE",
    font: "400 20px StackPop",
    h: 0.8,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.roundRect(-s * 0.42, -s * 0.3, s * 0.84, s * 0.44, s * 0.16);
      ctx.moveTo(-s * 0.18, s * 0.13);
      ctx.lineTo(-s * 0.26, s * 0.34);
      ctx.lineTo(-s * 0.02, s * 0.14);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      outline(ctx, s);
      label(ctx, "LOVE", s * 0.2, "#ff4d6d");
      heart(ctx, s * 0.33, -s * 0.27, s * 0.09, "#ff4d6d");
    },
  },
  tape: {
    name: "테이프",
    h: 0.3,
    draw(ctx, s) {
      washi(ctx, 0, 0, s * 0.96, s * 0.26, 0, ["#f6c8d4", "#ffffff"], 0);
    },
  },
  tape2: {
    name: "테이프 2",
    h: 0.3,
    draw(ctx, s) {
      washi(ctx, 0, 0, s * 0.96, s * 0.26, 0, ["#bfe0d8", "#ffffff"], 1);
    },
  },
  arrow: {
    name: "화살표",
    h: 0.7,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, s * 0.2);
      ctx.bezierCurveTo(
        -s * 0.2,
        -s * 0.3,
        s * 0.12,
        -s * 0.3,
        s * 0.36,
        -s * 0.05,
      );
      ctx.strokeStyle = "#ff5fa2";
      ctx.lineWidth = s * 0.045;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.2, -s * 0.12);
      ctx.lineTo(s * 0.38, -s * 0.04);
      ctx.lineTo(s * 0.32, s * 0.14);
      ctx.stroke();
    },
  },
  ring: {
    name: "반지",
    h: 1,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.ellipse(0, s * 0.12, s * 0.3, s * 0.27, 0, 0, Math.PI * 2);
      ctx.ellipse(0, s * 0.12, s * 0.21, s * 0.18, 0, 0, Math.PI * 2, true);
      ctx.fillStyle = "#ffd77a";
      ctx.fill("evenodd");
      outline(ctx, s);
      ctx.beginPath();
      ctx.moveTo(-s * 0.15, -s * 0.2);
      ctx.lineTo(-s * 0.08, -s * 0.3);
      ctx.lineTo(s * 0.08, -s * 0.3);
      ctx.lineTo(s * 0.15, -s * 0.2);
      ctx.lineTo(0, -s * 0.06);
      ctx.closePath();
      ctx.fillStyle = "#d9f2ff";
      ctx.fill();
      outline(ctx, s * 0.8);
      ctx.beginPath();
      ctx.moveTo(-s * 0.15, -s * 0.2);
      ctx.lineTo(s * 0.15, -s * 0.2);
      outline(ctx, s * 0.6);
      sparkle(ctx, s * 0.3, -s * 0.34, s * 0.09, "#ffd23f");
      sparkle(ctx, -s * 0.32, -s * 0.22, s * 0.06, "#ff8fb7");
    },
  },
  balloons: {
    name: "풍선",
    h: 1,
    draw(ctx, s) {
      [
        [-0.16, -0.12, "#ff8fb7", -0.18],
        [0.16, -0.18, "#8fc7ff", 0.16],
        [0, -0.02, "#ffd23f", 0],
      ].forEach(([x, y, c, a]) => {
        ctx.beginPath();
        ctx.moveTo(x * s, y * s + s * 0.17);
        ctx.quadraticCurveTo(x * s * 0.4 + s * 0.04, s * 0.3, 0, s * 0.46);
        ctx.strokeStyle = INK;
        ctx.lineWidth = s * 0.02;
        ctx.stroke();
        ctx.save();
        ctx.translate(x * s, y * s);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.15, s * 0.18, 0, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
        outline(ctx, s * 0.8);
        ctx.fillStyle = "#ffffffb0";
        ctx.beginPath();
        ctx.ellipse(
          -s * 0.05,
          -s * 0.07,
          s * 0.035,
          s * 0.055,
          -0.5,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();
      });
    },
  },
  cake: {
    name: "케이크",
    h: 1,
    draw(ctx, s) {
      ctx.beginPath();
      ctx.roundRect(-s * 0.36, -s * 0.02, s * 0.72, s * 0.36, s * 0.05);
      ctx.fillStyle = "#fff4e6";
      ctx.fill();
      outline(ctx, s);
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, s * 0.06);
      for (let k = 0; k <= 6; k++) {
        const x = -s * 0.36 + k * s * 0.12;
        ctx.quadraticCurveTo(x - s * 0.06, s * 0.16, x, s * 0.06);
      }
      ctx.strokeStyle = "#ff8fb7";
      ctx.lineWidth = s * 0.05;
      ctx.stroke();
      [-0.14, 0.14].forEach((x, i) => {
        ctx.beginPath();
        ctx.arc(x * s, -s * 0.06, s * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = "#e8203c";
        ctx.fill();
        outline(ctx, s * 0.5);
      });
      ctx.beginPath();
      ctx.roundRect(-s * 0.025, -s * 0.3, s * 0.05, s * 0.24, s * 0.02);
      ctx.fillStyle = "#8fc7ff";
      ctx.fill();
      outline(ctx, s * 0.6);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.07, -s * 0.37, 0, -s * 0.32);
      ctx.quadraticCurveTo(-s * 0.07, -s * 0.37, 0, -s * 0.46);
      ctx.fillStyle = "#ffb020";
      ctx.fill();
      outline(ctx, s * 0.5);
    },
  },
  feet: {
    name: "발자국",
    h: 1,
    draw(ctx, s) {
      [
        [-0.14, 0.08, -0.15],
        [0.15, -0.1, 0.15],
      ].forEach(([x, y, a]) => {
        ctx.save();
        ctx.translate(x * s, y * s);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, s * 0.06, s * 0.1, s * 0.16, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#ffb3c7";
        ctx.fill();
        outline(ctx, s * 0.7);
        [
          [-0.07, -0.15, 0.035],
          [-0.025, -0.19, 0.03],
          [0.02, -0.2, 0.028],
          [0.06, -0.18, 0.025],
          [0.09, -0.14, 0.022],
        ].forEach(([tx, ty, r]) => {
          ctx.beginPath();
          ctx.arc(tx * s, ty * s, r * s, 0, Math.PI * 2);
          ctx.fillStyle = "#ffb3c7";
          ctx.fill();
          outline(ctx, s * 0.5);
        });
        ctx.restore();
      });
    },
  },
  tree: {
    name: "트리",
    h: 1,
    draw(ctx, s) {
      [
        [-0.1, 0.36, 0.28],
        [-0.3, 0.16, 0.22],
        [-0.46, -0.04, 0.15],
      ].forEach(([y0, y1, w]) => {
        ctx.beginPath();
        ctx.moveTo(0, y0 * s - s * 0.06);
        ctx.lineTo(w * s * 1.25, y1 * s);
        ctx.lineTo(-w * s * 1.25, y1 * s);
        ctx.closePath();
        ctx.fillStyle = "#2ea866";
        ctx.fill();
        outline(ctx, s * 0.8);
      });
      ctx.beginPath();
      ctx.rect(-s * 0.05, s * 0.36, s * 0.1, s * 0.1);
      ctx.fillStyle = "#a0663a";
      ctx.fill();
      outline(ctx, s * 0.6);
      [
        [-0.12, 0.26, "#e8203c"],
        [0.14, 0.3, "#ffd23f"],
        [0.06, 0.08, "#e8203c"],
        [-0.08, 0.02, "#8fc7ff"],
        [0.0, -0.16, "#ff8fb7"],
      ].forEach(([x, y, c]) => {
        ctx.beginPath();
        ctx.arc(x * s, y * s, s * 0.035, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
      });
      star5(ctx, 0, -s * 0.46, s * 0.08, "#ffd23f");
    },
  },
  married: {
    name: "Just Married",
    h: 0.42,
    font: "400 20px StackVibes",
    draw(ctx, s) {
      ctx.beginPath();
      ctx.roundRect(-s * 0.47, -s * 0.17, s * 0.94, s * 0.34, s * 0.17);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      outline(ctx, s * 0.7);
      label(
        ctx,
        "Just Married",
        fit(ctx, "Just Married", s * 0.8, s * 0.27, "StackVibes,serif"),
        "#c2456b",
        "StackVibes,serif",
      );
      heart(ctx, s * 0.43, -s * 0.15, s * 0.06, "#ff4d6d");
    },
  },
  xmas: {
    name: "Merry Christmas",
    h: 0.42,
    font: "400 20px StackVibes",
    draw(ctx, s) {
      ctx.save();
      ctx.rotate(-0.05);
      ctx.lineWidth = s * 0.035;
      ctx.strokeStyle = "#ffffff";
      ctx.lineJoin = "round";
      const fs = fit(
        ctx,
        "Merry Christmas",
        s * 0.94,
        s * 0.34,
        "StackVibes,serif",
      );
      ctx.font = `400 ${fs}px StackVibes,serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText("Merry Christmas", 0, s * 0.01);
      label(ctx, "Merry Christmas", fs, "#c8102e", "StackVibes,serif");
      ctx.restore();
      sparkle(ctx, s * 0.44, -s * 0.12, s * 0.06, "#ffd23f");
    },
  },
  first: {
    name: "HAPPY 1st",
    h: 0.5,
    font: "400 20px StackPop",
    draw(ctx, s) {
      ctx.save();
      ctx.rotate(-0.06);
      ctx.beginPath();
      ctx.roundRect(-s * 0.44, -s * 0.18, s * 0.88, s * 0.36, s * 0.08);
      ctx.fillStyle = "#ffe14d";
      ctx.fill();
      outline(ctx, s);
      label(
        ctx,
        "HAPPY 1st",
        fit(ctx, "HAPPY 1st", s * 0.74, s * 0.2, "StackPop,StackUI,sans-serif"),
        INK,
      );
      ctx.restore();
      star5(ctx, -s * 0.42, -s * 0.2, s * 0.07, "#ff8fb7");
    },
  },
  daisy: {
    name: "데이지",
    h: 1,
    draw(ctx, s) {
      flower(ctx, 0, 0, s * 0.36, "#ffb3c7", "#ffd23f");
      star5(ctx, s * 0.32, -s * 0.3, s * 0.08, "#ffd23f");
    },
  },
};
