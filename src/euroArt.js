/* Die-cut stickers for Stack: flat shapes on a 100 × 100 board with a white
   edge. A layer is [path, fill] or [path, null, stroke, width]. */
const oval = (x, y, rx, ry = rx) =>
  `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`;
const spin = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const ray = (a, r0, r1, half) => {
  const p = (r, t) =>
    `${(50 + Math.cos(t) * r).toFixed(1)} ${(50 + Math.sin(t) * r).toFixed(1)}`;
  return `M${p(r0, a - half)}L${p(r1, a)}L${p(r0, a + half)}Z`;
};
const burst = (n, r0, r1) => {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2,
      r = i % 2 ? r0 : r1;
    d += `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  }
  return d + "Z";
};
const petal = (a, r, l, w) => {
  const c = Math.cos(a),
    s = Math.sin(a),
    p = (x, y) =>
      `${(50 + x * c - y * s).toFixed(1)} ${(50 + x * s + y * c).toFixed(1)}`;
  return `M${p(r, 0)}C${p(r + l * 0.2, w)} ${p(r + l, w)} ${p(r + l, 0)}C${p(r + l, -w)} ${p(r + l * 0.2, -w)} ${p(r, 0)}Z`;
};
const INK = "#2b2420",
  RED = "#d8442f",
  CREAM = "#fff6e4",
  BLUE = "#2c55b3",
  GREEN = "#5d7a3a",
  BUTTER = "#f6c945";

export const EURO = {
  "e-espresso": {
    name: "에스프레소",
    layers: [
      [oval(47, 80, 40, 9), "#e9dcc6"],
      ["M70 48C94 44 94 72 66 70", null, RED, 7],
      ["M18 42H74C74 66 66 78 46 78S18 66 18 42Z", RED],
      [oval(46, 42, 28, 7), CREAM],
      [oval(46, 43, 22, 4.6), "#5b3420"],
      ["M38 30C30 22 46 18 38 8M54 30C46 22 62 18 54 8", null, "#c9b8a4", 4],
    ],
  },
  "e-croissant": {
    name: "크루아상",
    layers: [
      [
        "M6 66C6 34 30 16 52 18C78 18 96 40 94 68C92 78 82 76 78 68C72 56 62 52 50 52C38 52 30 58 24 68C18 78 8 78 6 66Z",
        "#e0a04a",
      ],
      [
        "M34 24C30 34 32 46 38 54M62 20C68 32 66 44 60 53M18 40C18 50 22 60 27 63M84 38C84 50 80 58 74 62",
        null,
        "#a8682a",
        4,
      ],
      ["M42 26Q50 23 57 26M20 52Q18 58 17 63", null, "#f7d391", 4],
    ],
  },
  "e-lemon": {
    name: "레몬",
    layers: [
      ["M52 24C56 4 80 2 92 12C84 28 66 32 52 24Z", GREEN],
      [
        "M10 74C6 50 28 24 54 24C64 24 68 30 78 28C82 32 78 40 80 48C82 74 58 92 36 88C26 86 22 90 14 90C8 86 12 80 10 74Z",
        BUTTER,
      ],
      ["M28 48Q34 36 48 34", null, "#fdeaa0", 6],
      ["M54 22Q70 12 86 13", null, "#86a35c", 2.5],
    ],
  },
  "e-orange": {
    name: "오렌지",
    layers: [
      [oval(50, 50, 43), "#ef8a2c"],
      [oval(50, 50, 36), "#ffe3b8"],
      [spin(8, (i) => petal((i * Math.PI) / 4, 5, 28, 9.5)), "#f6a03c"],
    ],
  },
  "e-tomato": {
    name: "토마토",
    layers: [
      [
        "M50 28C78 16 96 36 92 60C88 84 68 92 50 90C32 92 12 84 8 60C4 36 22 16 50 28Z",
        RED,
      ],
      [
        "M50 30L34 22 42 34 28 42 46 40 50 54 55 40 72 42 59 33 67 21 53 28 54 10 47 10Z",
        GREEN,
      ],
      ["M22 52Q22 42 30 38", null, "#f6907c", 5],
    ],
  },
  "e-olive": {
    name: "올리브",
    layers: [
      ["M14 88C36 70 58 46 82 12", null, "#6f7f45", 4],
      [
        "M34 70C14 70 8 56 8 48C24 48 34 56 34 70ZM52 50C34 48 30 34 32 24C46 28 54 38 52 50ZM68 32C56 26 56 14 60 6C70 12 74 22 68 32ZM48 56C54 40 70 40 80 44C74 58 60 64 48 56Z",
        "#8a9a5b",
      ],
      [oval(44, 80, 11, 13) + oval(70, 66, 10, 12), "#4e5a2c"],
      [oval(40, 76, 2.6, 3.4) + oval(66, 62, 2.4, 3.2), "#c4cf9a"],
    ],
  },
  "e-gelato": {
    name: "젤라토",
    layers: [
      ["M28 50H72L50 96Z", "#dba45e"],
      [
        "M36 52L58 80M46 52L64 70M64 52L42 80M54 52L36 68",
        null,
        "#b57a38",
        2.4,
      ],
      [oval(35, 36, 19), "#f3a6b4"],
      [oval(65, 36, 19), "#bcd49a"],
      [oval(50, 22, 18), CREAM],
      ["M20 46Q27 58 36 50T54 52 70 50 80 44L78 38H22Z", "#f3a6b4"],
      ["M50 46Q58 56 66 50T80 44L78 36H54Z", "#bcd49a"],
      [oval(50, 5, 5), RED],
    ],
  },
  "e-spritz": {
    name: "스프리츠",
    layers: [
      ["M74 6L54 44", null, RED, 4],
      ["M50 62V88M34 92H66", null, "#b8c6cc", 6],
      ["M22 22H78C80 50 66 64 50 64S20 50 22 22Z", "#dfe9ec"],
      ["M25 32H75C74 50 64 60 50 60S26 50 25 32Z", "#f07a35"],
      ["M30 36h13v12h-13ZM50 40h12v11h-12Z", "#f9b483"],
      [oval(76, 24, 14), "#f6a03c"],
      [oval(76, 24, 9), "#ffe3b8"],
    ],
  },
  "e-baguette": {
    name: "바게트",
    layers: [
      [
        "M10 90C0 80 6 68 18 56L58 16C70 4 84 2 92 10C98 18 96 30 84 42L44 82C32 94 18 98 10 90Z",
        "#d99a4e",
      ],
      [
        "M22 60Q34 62 38 74M36 46Q48 48 52 60M50 32Q62 34 66 46M64 18Q76 20 80 32",
        null,
        "#fbe2b0",
        5,
      ],
    ],
  },
  "e-sardine": {
    name: "정어리",
    layers: [
      [
        "M4 50C20 26 52 24 74 44L94 30C90 44 90 56 94 70L74 56C52 76 20 74 4 50Z",
        BLUE,
      ],
      ["M10 52C26 66 52 68 72 54C52 58 28 58 10 52Z", "#a9c2ea"],
      [
        "M34 36Q40 50 34 64M46 36Q52 49 46 62M58 40Q62 49 58 58",
        null,
        "#86a6e2",
        3,
      ],
      [oval(20, 46, 4.4), CREAM],
      [oval(20, 46, 1.8), INK],
    ],
  },
  "e-shell": {
    name: "조개",
    layers: [
      [
        "M50 92L36 82H64ZM50 88C18 78 4 52 10 34C16 14 34 8 50 8S84 14 90 34C96 52 82 78 50 88Z",
        "#f3b6a4",
      ],
      [
        "M50 84V16M46 82L28 20M54 82L72 20M42 78L14 38M58 78L86 38",
        null,
        "#d98370",
        3.4,
      ],
    ],
  },
  "e-sun": {
    name: "태양",
    layers: [
      [spin(12, (i) => ray((i * Math.PI) / 6, 30, 48, 0.2)), "#f0a02e"],
      [oval(50, 50, 28), BUTTER],
      [
        "M38 46Q42 42 46 46M54 46Q58 42 62 46M40 57Q50 66 60 57",
        null,
        "#a8641c",
        3,
      ],
      [oval(35, 55, 3.4, 2.6) + oval(65, 55, 3.4, 2.6), "#f0855c"],
    ],
  },
  "e-tulip": {
    name: "튤립",
    layers: [
      ["M50 50V96", null, GREEN, 5],
      [
        "M50 92C30 90 22 72 22 58C40 62 50 74 50 92ZM50 92C70 90 78 74 78 64C62 66 50 76 50 92Z",
        "#7b9a50",
      ],
      [
        "M26 14C34 14 40 20 42 24C44 14 48 8 50 6C52 8 56 14 58 24C60 20 66 14 74 14C80 38 70 56 50 56S20 38 26 14Z",
        "#ec7f8f",
      ],
      [
        "M42 24C40 36 44 48 50 54M58 24C60 36 56 48 50 54",
        null,
        "#c9566a",
        2.6,
      ],
    ],
  },
  "e-daisy": {
    name: "데이지",
    layers: [
      [spin(11, (i) => petal((i * Math.PI * 2) / 11, 8, 37, 9)), CREAM],
      [spin(11, (i) => petal((i * Math.PI * 2) / 11, 12, 18, 1.4)), "#e6d3b4"],
      [oval(50, 50, 13), BUTTER],
    ],
  },
  "e-bow": {
    name: "새틴 리본",
    layers: [
      [
        "M46 52L26 94L38 88L46 96L52 56ZM54 52L74 94L62 88L54 96L48 56Z",
        "#b52b3a",
      ],
      [
        "M46 48C34 22 10 16 6 26C2 40 4 58 10 66C20 72 36 62 46 54ZM54 48C66 22 90 16 94 26C98 40 96 58 90 66C80 72 64 62 54 54Z",
        "#d43f4d",
      ],
      ["M42 48C32 40 20 38 14 40M58 48C68 40 80 38 86 40", null, "#8f1d2b", 3],
      ["M41 40H59V62H41Z", "#8f1d2b"],
    ],
  },
  "e-letter": {
    name: "편지",
    layers: [
      ["M6 22H94V80H6Z", CREAM],
      [
        "M6 22h12l-8 8H6ZM30 22h12l-6 6H24ZM54 22h12l-6 6H48ZM78 22h12l-6 6H72ZM10 80l6-6h12l-6 6ZM34 80l6-6h12l-6 6ZM58 80l6-6h12l-6 6ZM82 80l6-6h6v6Z",
        RED,
      ],
      [
        "M18 22h12l-6 6H12ZM42 22h12l-6 6H36ZM66 22h12l-6 6H60ZM22 80l6-6h12l-6 6ZM46 80l6-6h12l-6 6ZM70 80l6-6h12l-6 6Z",
        BLUE,
      ],
      ["M10 30L50 58L90 30", null, "#cdb894", 3],
      ["M50 66C38 56 40 46 50 52C60 46 62 56 50 66Z", RED],
    ],
  },
  "e-stamp": {
    name: "우표",
    layers: [
      [
        "M14 8" +
          spin(6, () => "a6 6 0 0 0 12 0") +
          "V8" +
          "V92" +
          spin(6, () => "a6 6 0 0 0 -12 0") +
          "Z",
        CREAM,
      ],
      ["M21 20H79V80H21Z", "#7fb2d6"],
      [oval(58, 42, 13), "#f6a03c"],
      ["M21 60Q30 54 40 60T60 60 79 59V80H21Z", BLUE],
      ["M44 58L58 34V58ZM40 62H66L60 69H45Z", CREAM],
    ],
  },
  "e-camera": {
    name: "카메라",
    layers: [
      [
        "M34 22L39 12H61L66 22H88C92 22 94 24 94 28V78C94 82 92 84 88 84H12C8 84 6 82 6 78V28C6 24 8 22 12 22Z",
        "#3a332e",
      ],
      ["M6 34H94V44H6Z", "#d9c7a8"],
      [oval(50, 54, 24), "#e9dfcc"],
      [oval(50, 54, 17), "#24303a"],
      [oval(45, 49, 5), "#9fc3d8"],
      [oval(82, 28, 3), RED],
    ],
  },
  "e-check": {
    name: "체크 하트",
    layers: [
      ["M50 92C-14 48 14 2 50 30C86 2 114 48 50 92Z", RED],
      [
        "M20 20h10v10h-10ZM40 26l10 4v-0v10h-10ZM60 22h10v10h-10ZM80 20h8v12h-8ZM10 30h10v10h-10ZM30 30h10v10h-10ZM50 32h10v8h-10ZM70 30h10v10h-10ZM20 40h10v10h-10ZM40 40h10v10h-10ZM60 40h10v10h-10ZM80 40h10v10h-10ZM30 50h10v10h-10ZM50 50h10v10h-10ZM70 50h10v10h-10ZM40 60h10v10h-10ZM60 60h10v10h-10ZM30 70h2v0h8v8ZM50 70h10v10h-10Z",
        CREAM,
      ],
    ],
  },
  "e-star": {
    name: "금빛 별",
    layers: [
      [burst(8, 19, 47), "#d9a441"],
      [burst(8, 9, 32), "#f7d98c"],
    ],
  },
  "e-swirl": {
    name: "물결 꽃",
    layers: [
      [spin(8, (i) => petal((i * Math.PI) / 4, 4, 42, 15)), "#e4623f"],
      [spin(8, (i) => petal((i * Math.PI) / 4, 6, 22, 7)), "#f7b7a2"],
      [oval(50, 50, 8), BUTTER],
    ],
  },
  "e-postmark": {
    name: "소인",
    bare: true,
    layers: [
      [oval(34, 50, 28), null, INK, 2.6],
      [oval(34, 50, 19), null, INK, 1.8],
      [
        "M62 34q8-7 16 0t16 0M64 45q7-7 15 0t15 0M64 56q7-7 15 0t15 0M62 67q8-7 16 0t16 0",
        null,
        INK,
        2.6,
      ],
      ["M34 40l3 7h7l-6 4 3 8-7-5-7 5 3-8-6-4h7Z", INK],
    ],
  },
  "e-ciao": {
    name: "CIAO",
    layers: [
      [
        "M10 30H90Q98 30 98 38V62Q98 70 90 70H10Q2 70 2 62V38Q2 30 10 30Z",
        GREEN,
      ],
    ],
    text: ["CIAO!", "StackPop", 400, 27, 50, 52, CREAM],
  },
  "e-merci": {
    name: "merci",
    layers: [[oval(50, 50, 48, 24), "#f3b6c0"]],
    text: ["merci", "StackPacifico", 400, 26, 50, 49, "#8f1d2b"],
  },
  "e-oui": {
    name: "OUI",
    layers: [[burst(14, 40, 48), BLUE]],
    text: ["OUI", "StackItalic", 600, 32, 50, 51, CREAM],
  },
  "e-bon": {
    name: "bon voyage",
    layers: [["M4 34H96L88 50L96 66H4L12 50Z", RED]],
    text: ["bon voyage", "StackDancing", 700, 17, 50, 50.5, CREAM],
  },
  "e-dolce": {
    name: "la dolce vita",
    layers: [["M8 32H92C98 40 98 60 92 68H8C2 60 2 40 8 32Z", BUTTER]],
    text: ["la dolce vita", "StackVibes", 400, 21, 50, 50, INK],
  },
};
const cache = new WeakMap();
const pathOf = (layer) => {
  let p = cache.get(layer);
  if (!p) cache.set(layer, (p = new Path2D(layer[0])));
  return p;
};
/** Draws on a 100 × 100 board whose origin is the current one. */
export function drawEuro(ctx, art) {
  ctx.lineJoin = ctx.lineCap = "round";
  if (!art.bare) {
    // The white edge follows every shape together, like a cut sticker.
    ctx.strokeStyle = "#fff";
    for (const l of art.layers) {
      ctx.lineWidth = (l[3] || 0) + 8;
      ctx.stroke(pathOf(l));
    }
  }
  for (const l of art.layers) {
    if (l[1]) {
      ctx.fillStyle = l[1];
      ctx.fill(pathOf(l));
    } else {
      ctx.strokeStyle = l[2];
      ctx.lineWidth = l[3];
      ctx.stroke(pathOf(l));
    }
  }
  if (art.text) {
    const [text, family, weight, size, x, y, color] = art.text;
    ctx.font = `${weight} ${size}px ${family},StackUI,sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }
}
