/* The drawings of the opening story, made only by this code: no photo, no
   other person's picture, nobody real. The hand (wavering ink line, colour
   printed a little off, round cheeks) is that of the owner's app Still. */
const INK = "#26201d",
  W = 560,
  H = 700;
let g,
  pose = 0,
  id = 0;
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function trace(pts, open, sharp) {
  const n = pts.length,
    at = (i) =>
      open ? pts[Math.min(n - 1, Math.max(0, i))] : pts[(i + n) % n];
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 0; i < (open ? n - 1 : n); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (sharp) g.lineTo(...c);
    else
      g.bezierCurveTo(
        b[0] + (c[0] - a[0]) / 6,
        b[1] + (c[1] - a[1]) / 6,
        c[0] - (d[0] - b[0]) / 6,
        c[1] - (d[1] - b[1]) / 6,
        ...c,
      );
  }
  if (!open) g.closePath();
}
/** Points joined softly, filled, then inked by an unsteady hand. */
function shape(
  pts,
  { fill, line = INK, w = 7, open = false, sharp = false, shake = 1.5 } = {},
) {
  id++;
  const p = pts.map(([x, y], i) => [
    x + (hash(id * 31 + i * 7 + pose * 13) - 0.5) * shake * 2,
    y + (hash(id * 17 + i * 11 + pose * 19) - 0.5) * shake * 2,
  ]);
  if (fill) {
    g.save();
    g.translate(4, 3);
    trace(p, open, sharp);
    g.fillStyle = fill;
    g.fill();
    g.restore();
  }
  if (line) {
    trace(p, open, sharp);
    g.strokeStyle = line;
    g.lineWidth = w;
    g.lineJoin = g.lineCap = "round";
    g.stroke();
  }
}
/** An arm or a finger: one thick stroke with ink on both sides. */
function limb(pts, color, w) {
  for (const [c, k] of [
    [INK, w + 13],
    [color, w],
  ]) {
    trace(pts, true);
    g.strokeStyle = c;
    g.lineWidth = k;
    g.lineJoin = g.lineCap = "round";
    g.stroke();
  }
}
const oval = (x, y, rx, ry, o) =>
    shape(
      Array.from({ length: 10 }, (_, i) => [
        x + rx * Math.cos((i * Math.PI) / 5),
        y + ry * Math.sin((i * Math.PI) / 5),
      ]),
      o,
    ),
  at = (x, y, r, s, f) => {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.scale(s, s);
    f();
    g.restore();
  },
  flat = (color, f) => {
    g.fillStyle = color;
    g.beginPath();
    f();
    g.fill();
  },
  line = (pts, w = 7, color = INK) =>
    shape(pts, { open: true, w, line: color }),
  flip = (pts) => pts.map(([x, y]) => [-x, y]);

/* ---- faces: the middle of the face is 0, 0 ---- */
const EYES = {
  dot: (x) => flat(INK, () => g.ellipse(x, 6, 10, 14, 0, 0, 7)),
  shut: (x) => line([[x - 19, 14], [x, 0], [x + 19, 14]]), // prettier-ignore
  side: (x) => {
    oval(x, 4, 22, 24, { fill: "#fffaf0", w: 6, shake: 1 });
    flat(INK, () => g.ellipse(x + 9, 2, 9, 11, 0, 0, 7));
  },
};
const MOUTHS = {
  smile: () => line([[-32, 98], [2, 116], [36, 96]]), // prettier-ignore
  grin: () => {
    shape([[-42, 88], [2, 98], [44, 86], [34, 132], [2, 148], [-30, 134]], { fill: "#8d2f2a", w: 6 }); // prettier-ignore
    flat("#ef8a80", () => g.ellipse(4, 134, 19, 9, 0, 0, 7));
  },
  kiss: () => {
    shape([[-17, 100], [-6, 90], [2, 95], [10, 90], [20, 100], [2, 118]], { fill: "#d6492f", w: 5 }); // prettier-ignore
    line([[-20, 101], [2, 104], [22, 101]], 4); // prettier-ignore
  },
  none: () => {},
};
function face(o) {
  const skin = o.skin || "#f6c6a1";
  for (const x of [-138, 138]) oval(x, 16, 24, 32, { fill: skin });
  o.behindFace?.();
  shape([[-128, -80], [-122, 60], [-70, 142], [0, 168], [72, 142], [124, 60], [130, -80], [80, -160], [0, -180], [-80, -160]], { fill: skin }); // prettier-ignore
  flat(o.cheek || "#ec8f78", () => {
    g.ellipse(-82, 66, 29, 18, 0, 0, 7);
    g.ellipse(86, 66, 29, 18, 0, 0, 7);
  });
  const [l, r] = o.eyes || ["dot", "dot"];
  EYES[l](-54);
  EYES[r](58);
  const up = o.brow || 0,
    ink = o.browInk || INK;
  line([[-80, -42 - up], [-54, -53 - up], [-30, -45 - up]], 8, ink); // prettier-ignore
  line([[34, -45 - up], [58, -53 - up], [84, -42 - up]], 8, ink); // prettier-ignore
  line([[2, 18], [13, 46], [-4, 52]], 6); // prettier-ignore
  MOUTHS[o.mouth || "smile"]();
}
/* ---- clothes ---- */
function body(o) {
  shape([[-52, 130], [-56, 290], [60, 290], [54, 130]], { fill: o.shade || "#eeb48e" }); // prettier-ignore
  shape([[-300, 800], [-262, 470], [-190, 332], [-66, 260], [2, 300], [70, 260], [196, 332], [268, 470], [306, 800]], { fill: o.top }); // prettier-ignore
  o.trim?.();
  line([[-68, 262], [2, 310], [74, 262]], 15); // prettier-ignore
}
const cable = () => {
  for (const x of [-150, -75, 78, 152])
    line(
      Array.from({ length: 9 }, (_, i) => [
        x + (i % 2 ? 9 : -9),
        (Math.abs(x) > 100 ? 385 : 335) + i * 44,
      ]),
      5,
      "#d3bf9b",
    );
};
const stripes = (color) => () => {
  for (const y of [390, 465, 540])
    line([[-236 - (y - 390) * 0.2, y], [2, y + 26], [240 + (y - 390) * 0.2, y]], 19, color); // prettier-ignore
};
/* ---- the couple and their friends ---- */
const HER = "#4a3230",
  HIM = "#2e2827",
  CREAM = "#f6ead2",
  NAVY = "#34527a",
  SKIN = "#f6c6a1";
function her(o = {}) {
  shape([[-150, -40], [-138, -160], [-70, -222], [0, -236], [72, -222], [140, -160], [152, -40], [178, 130], [216, 330], [196, 480], [120, 520], [-120, 520], [-196, 480], [-214, 330], [-176, 130]], { fill: HER }); // prettier-ignore
  body({ top: CREAM, trim: cable });
  // Hair falls over the shoulders.
  const lock = [[-140, 70], [-196, 200], [-212, 370], [-176, 500], [-120, 470], [-128, 330], [-112, 200]]; // prettier-ignore
  shape(lock, { fill: HER });
  shape(flip(lock), { fill: HER });
  face({ ...o, browInk: HER });
  const fringe = [[-146, 40], [-146, -90], [-96, -176], [4, -214], [-14, -140], [-62, -84], [-112, -36], [-124, 30]]; // prettier-ignore
  shape(fringe, { fill: HER });
  shape(flip(fringe), { fill: HER });
  line([[-18, -132], [-26, -92], [-20, -66]], 5, HER); // prettier-ignore
  line([[14, -130], [18, -92], [10, -70]], 5, HER); // prettier-ignore
}
function him(o = {}) {
  body({
    top: NAVY,
    trim: () => line([[-52, 254], [2, 292], [58, 254]], 14, "#fffaf0"), // prettier-ignore
  });
  shape([[-148, 30], [-166, -90], [-120, -200], [-20, -240], [90, -226], [156, -150], [166, -50], [150, 30]], { fill: HIM }); // prettier-ignore
  face({ ...o, browInk: HIM });
  shape([[-140, 0], [-156, -110], [-90, -200], [20, -224], [124, -180], [154, -80], [140, 0], [118, -66], [84, -30], [56, -84], [10, -30], [-26, -86], [-72, -34], [-100, -74]], { fill: HIM }); // prettier-ignore
}
/* ---- hands ---- */
/** Two raised fingers, from the wrist at 0, 0. */
function peace(sleeve, skin = SKIN) {
  limb([[0, 0], [10, 90], [4, 260], [-10, 520]], sleeve, 84); // prettier-ignore
  limb([[-12, -70], [-34, -178]], skin, 25); // prettier-ignore
  limb([[14, -70], [44, -172]], skin, 25); // prettier-ignore
  oval(0, -50, 45, 42, { fill: skin });
  line([[-24, -58], [2, -44], [28, -60]], 5); // prettier-ignore
  line([[-42, 4], [0, 14], [44, 2]], 6); // prettier-ignore
}
/** Half of a heart; the other hand is its mirror. */
function half(sleeve, skin = SKIN) {
  limb([[-104, 34], [-190, 110], [-250, 250]], sleeve, 78); // prettier-ignore
  limb([[-86, 24], [-52, 66], [-4, 96]], skin, 26); // prettier-ignore
  limb([[-88, 10], [-66, -46], [-28, -56], [-4, -18]], skin, 32); // prettier-ignore
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(-86, 14, 18, 24, -0.5, 0, 7);
  g.fill();
}
const heart = (a, b) => {
  half(a);
  g.save();
  g.scale(-1, 1);
  half(b);
  g.restore();
};
/** An open hand laid on a cheek, coming from below. */
function palm(sleeve, skin = SKIN) {
  limb([[6, 74], [34, 180], [90, 380], [190, 660]], sleeve, 88); // prettier-ignore
  shape([[-34, 62], [-46, 10], [-40, -60], [-18, -84], [6, -88], [30, -74], [44, -20], [42, 62]], { fill: skin }); // prettier-ignore
  line([[-14, -76], [-12, -34]], 5); // prettier-ignore
  line([[12, -78], [12, -34]], 5); // prettier-ignore
}
/* ---- walls ---- */
const wall = (color, more) => () => {
  flat(color, () => g.rect(0, 0, W, H));
  more?.();
};
const flowers = (petal, heart) => () => {
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 6; c++) {
      const x = c * 132 + (r % 2) * 66 - 30,
        y = r * 116 + 34;
      flat(petal, () => {
        for (let k = 0; k < 5; k++) {
          const a = k * Math.PI * 0.4,
            px = x + 14 * Math.cos(a),
            py = y + 14 * Math.sin(a);
          g.moveTo(px, py);
          g.ellipse(px, py, 11, 11, 0, 0, 7);
        }
      });
      flat(heart, () => g.ellipse(x, y, 7, 7, 0, 0, 7));
    }
};
const dots = (color) => () => {
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 8; c++)
      flat(color, () =>
        g.ellipse(c * 84 + (r % 2) * 42 - 10, r * 78 + 20, 10, 10, 0, 0, 7),
      );
};
const bars = (color) => () => {
  for (let i = 0; i < 6; i++) flat(color, () => g.rect(i * 112, 0, 54, H));
};
const clouds = (color) => () => {
  for (const [
    x,
    y,
    k,
  ] of [[70, 90, 1], [480, 60, 0.8], [530, 330, 1], [20, 400, 0.8]]) // prettier-ignore
    flat(color, () => {
      g.ellipse(x, y, 84 * k, 25 * k, 0, 0, 7);
      g.ellipse(x + 26 * k, y - 20 * k, 48 * k, 30 * k, 0, 0, 7);
    });
};
const sea = () => {
  clouds("#fff3d9")();
  flat("#4f9aa0", () => g.rect(0, 400, W, 300));
  flat("#66adb0", () => g.rect(0, 400, W, 26));
  for (const [x, y] of [[20, 460], [60, 540], [440, 470], [486, 560], [10, 620]]) // prettier-ignore
    line([[x, y], [x + 17, y - 7], [x + 34, y], [x + 51, y - 7]], 4, "#d9efe6"); // prettier-ignore
};
/* ---- the twelve pictures ---- */
const S = 0.66, // the couple
  L = 0.86; // someone alone
const PICTURES = [
  [
    wall("#f3bfb5", dots("#f8d2c9")),
    () => {
      at(178, 262, 0.06, S, () => him({ eyes: ["dot", "shut"] }));
      at(388, 318, -0.12, S, () => her({ eyes: ["shut", "shut"] }));
      at(472, 372, -0.1, 0.62, () => palm(CREAM));
    },
  ],
  [
    wall("#f1cf73", bars("#f5da8d")),
    () => {
      at(172, 252, 0.05, S, () => him());
      at(388, 288, -0.05, S, () => her({ mouth: "kiss", brow: 8 }));
      at(280, 520, 0, 0.92, () => heart(NAVY, CREAM));
    },
  ],
  [
    wall("#8fc1a9", flowers("#a9d3bd", "#f2d58a")),
    () => {
      at(180, 300, 0.13, S, () => him({ eyes: ["shut", "shut"] }));
      at(372, 256, -0.17, S, () => her({ eyes: ["shut", "shut"] }));
      limb([[640, 760], [500, 640], [360, 575], [190, 565], [88, 520]], CREAM, 78); // prettier-ignore
      oval(66, 506, 34, 30, { fill: SKIN });
      line([[42, 498], [62, 504]], 5); // prettier-ignore
      line([[44, 516], [64, 518]], 5); // prettier-ignore
    },
  ],
  [
    wall("#8fbcd0", clouds("#b9d7e2")),
    () => {
      at(196, 268, 0.07, S, () => him({ mouth: "grin", brow: 10 }));
      at(384, 306, -0.09, S, () =>
        her({ mouth: "grin", eyes: ["dot", "shut"], brow: 6 }),
      );
      at(60, 524, -0.12, 0.72, () => peace(NAVY));
      at(506, 520, 0.16, 0.7, () => peace(CREAM));
    },
  ],
  [
    wall("#e9a48d", dots("#f0b7a3")),
    () => {
      at(268, 312, 0.09, L, () => her());
      at(382, 398, -0.14, 0.86, () => palm(CREAM));
    },
  ],
  [
    wall("#8fc1a9", flowers("#a9d3bd", "#f2d58a")),
    () => {
      at(258, 312, -0.05, L, () => her({ eyes: ["dot", "shut"], brow: 6 }));
      at(474, 414, 0.14, 0.94, () => peace(CREAM));
    },
  ],
  [
    wall("#f1cf73", clouds("#f8e3a4")),
    () => {
      at(280, 296, 0.04, L, () =>
        her({ mouth: "kiss", eyes: ["side", "side"], brow: 12 }),
      );
      at(280, 556, 0, 1, () => heart(CREAM, CREAM));
    },
  ],
  [
    wall("#b5a6cf", bars("#c1b4d8")),
    () => {
      at(284, 312, -0.08, L, () =>
        her({ mouth: "grin", eyes: ["shut", "shut"] }),
      );
      at(316, 436, -0.62, 0.8, () => palm(CREAM));
    },
  ],
  [
    wall("#f6dfb4", sea),
    () =>
      at(270, 330, 0, L * 0.94, () => {
        shape([[-138, -100], [-150, 20], [-128, 150], [-40, 210], [90, 200], [196, 196], [280, 150], [200, 122], [290, 66], [198, 40], [256, -26], [150, -80]], { fill: "#3a2a2a" }); // prettier-ignore
        body({ top: "#d6492f", trim: stripes("#fff0d6") });
        face({ eyes: ["dot", "dot"] });
        shape([[-136, -30], [-134, -130], [0, -150], [134, -130], [136, -30], [104, -84], [70, -58], [40, -94], [4, -54], [-34, -94], [-72, -56], [-100, -84]], { fill: "#3a2a2a" }); // prettier-ignore
        at(-6, -112, -0.05, 1, () => {
          shape([[-104, 6], [-94, -84], [-34, -126], [42, -124], [98, -80], [106, 6]], { fill: "#f0c765" }); // prettier-ignore
          shape([[-106, 4], [-100, -30], [0, -20], [102, -30], [108, 4], [0, 18]], { fill: "#d6492f", w: 6 }); // prettier-ignore
          shape([[-215, 16], [-120, -4], [0, 14], [120, -4], [215, 14], [136, 44], [0, 54], [-136, 46]], { fill: "#f0c765" }); // prettier-ignore
          shape([[94, -14], [146, -36], [204, -24], [196, 4], [144, -6], [98, 6]], { fill: "#d6492f", w: 6 }); // prettier-ignore
        });
      }),
  ],
  [
    wall("#e8b9c4", flowers("#f3d0d8", "#f2d58a")),
    () =>
      at(280, 330, 0, L * 0.94, () => {
        const grey = "#d9d4d6",
          skin = "#f4c3a0";
        body({
          top: "#6b4e8e",
          shade: "#e3a985",
          trim: () => {
            shape([[-98, 278], [2, 540], [104, 278], [74, 262], [2, 304], [-70, 262]], { fill: "#fffaf0" }); // prettier-ignore
            line([[2, 540], [2, 800]]); // prettier-ignore
          },
        });
        for (let k = 0; k < 9; k++) {
          const a = Math.PI * (0.12 + k * 0.095);
          oval(2 + 98 * Math.cos(a), 246 + 74 * Math.sin(a), 14, 14, { fill: "#fffaf0", w: 5, shake: 1 }); // prettier-ignore
        }
        oval(0, -262, 80, 66, { fill: grey });
        line([[-46, -262], [-10, -294], [38, -276], [20, -238], [-14, -248]], 5); // prettier-ignore
        shape([[-162, 10], [-174, -110], [-120, -200], [0, -234], [120, -200], [176, -110], [164, 10]], { fill: grey }); // prettier-ignore
        face({
          skin,
          cheek: "#ee9a86",
          browInk: "#8d8589",
          mouth: "none",
          behindFace: () => {
            for (const x of [-152, 154]) oval(x, 72, 16, 21, { fill: "#d6492f", w: 5 }); // prettier-ignore
          },
        });
        const part = [[-154, -36], [-144, -150], [-60, -206], [-6, -214], [-30, -150], [-92, -104], [-134, -70]]; // prettier-ignore
        shape(part, { fill: grey });
        shape(flip(part), { fill: grey });
        oval(4, 152, 88, 85, { fill: "#f48fb1" });
        line([[-52, 140], [-40, 108], [-12, 90]], 10, "#fffaf0"); // prettier-ignore
        flat("#fffaf0", () => g.ellipse(-50, 166, 5, 5, 0, 0, 7));
      }),
  ],
  [
    wall("#8fbcd0", dots("#a9cddd")),
    () => {
      at(262, 330, 0.05, L * 0.94, () => {
        const curl = "#2e211e",
          skin = "#a86c49";
        body({ top: "#f2c94c", shade: "#8f5b3d" });
        for (const [x, y, r] of [[-130, -90, 62], [-150, -10, 48], [-100, -168, 66], [-20, -208, 72], [72, -196, 66], [130, -124, 60], [150, -36, 46]]) oval(x, y, r, r, { fill: curl }); // prettier-ignore
        face({ skin, cheek: "#c9704f", mouth: "grin", brow: 14 });
        for (const [x, y, r] of [[-78, -140, 46], [0, -164, 54], [80, -140, 46]]) flat(curl, () => g.ellipse(x, y, r, r * 0.74, 0, 0, 7)); // prettier-ignore
        for (const x of [-54, 58]) oval(x, 6, 45, 43);
        line([[-9, 2], [2, -4], [13, 2]]); // prettier-ignore
      });
      at(470, 470, 0.1, 0.94, () => {
        limb([[10, 110], [20, 260]], "#f2c94c", 88); // prettier-ignore
        shape([[-46, -40], [46, -40], [4, 110]], { fill: "#e2a35c", sharp: true }); // prettier-ignore
        for (const k of [-20, 8]) line([[k, -38], [k * 0.4 + 12, 44]], 4, "#a8652f"); // prettier-ignore
        shape([[-60, -40], [-62, -92], [-28, -134], [28, -134], [62, -92], [62, -40], [36, -22], [10, -38], [-14, -20], [-36, -38]], { fill: "#f7d9e0" }); // prettier-ignore
        oval(4, -148, 17, 17, { fill: "#d6492f", w: 6 });
        shape([[-46, 60], [-42, 24], [0, 14], [46, 24], [50, 66], [40, 104], [-36, 104]], { fill: "#a86c49" }); // prettier-ignore
        for (const y of [44, 68]) line([[-44, y], [-10, y - 4], [14, y + 2]], 5); // prettier-ignore
      });
    },
  ],
  [
    wall("#f1cf73", bars("#f5da8d")),
    () =>
      at(280, 330, -0.03, L * 0.94, () => {
        // Their cat, dressed for the picture.
        const fur = "#fffaf0",
          ginger = "#e59a55";
        shape([[-220, 800], [-200, 430], [-130, 230], [0, 150], [130, 230], [200, 430], [220, 800]], { fill: fur }); // prettier-ignore
        for (const m of [-1, 1]) {
          shape([[m * 60, -150], [m * 116, -262], [m * 166, -90]], { fill: m < 0 ? ginger : fur, sharp: true }); // prettier-ignore
          shape([[m * 92, -156], [m * 116, -210], [m * 140, -122]], { fill: "#f3bfb5", sharp: true, w: 5 }); // prettier-ignore
        }
        shape([[-176, 10], [-160, -110], [-76, -170], [0, -178], [76, -170], [160, -110], [176, 10], [150, 118], [70, 176], [0, 186], [-70, 176], [-150, 118]], { fill: fur }); // prettier-ignore
        shape([[-166, -40], [-150, -122], [-76, -170], [-22, -177], [-30, -96], [-86, -34]], { fill: ginger }); // prettier-ignore
        flat("#f3a795", () => {
          g.ellipse(-104, 72, 29, 18, 0, 0, 7);
          g.ellipse(104, 72, 29, 18, 0, 0, 7);
        });
        flat(INK, () => {
          g.ellipse(-66, 14, 12, 17, 0, 0, 7);
          g.ellipse(66, 14, 12, 17, 0, 0, 7);
        });
        shape([[-15, 50], [15, 50], [0, 68]], { fill: "#d6492f", w: 5 }); // prettier-ignore
        line([[-36, 84], [-18, 98], [0, 72], [18, 98], [36, 84]], 6); // prettier-ignore
        for (const m of [-1, 1]) for (const y of [48, 76]) line([[m * 140, y], [m * 216, y + (y - 62) * 0.7]], 4); // prettier-ignore
        shape([[-130, 178], [0, 222], [130, 178], [142, 232], [0, 284], [-142, 232]], { fill: "#d6492f" }); // prettier-ignore
        shape([[40, 262], [104, 250], [122, 400], [62, 412]], { fill: "#d6492f" }); // prettier-ignore
        line([[60, 380], [114, 368]], 12, "#fff0d6"); // prettier-ignore
      }),
  ],
];
/** Draws all twelve side by side, four to a row. */
function sheet(c, k = 1) {
  g = c;
  PICTURES.forEach(([back, who], i) => {
    pose = i * 7 + 1;
    id = 0;
    g.save();
    g.scale(k, k);
    g.translate((i % 4) * W, Math.floor(i / 4) * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    back();
    who();
    g.restore();
  });
}
