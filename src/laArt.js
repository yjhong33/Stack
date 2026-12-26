/* A night in Los Angeles as die-cut stickers, in the same form as euroArt:
   flat layers on a 100 × 100 board, [path, fill] or [path, null, stroke, width]. */
const oval = (x, y, rx, ry = rx) =>
  `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`;
const spin = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const at = (r, a, x = 50, y = 50) =>
  `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
const star = (r1, r0, x = 50, y = 50, n = 5) =>
  "M" +
  Array.from({ length: n * 2 }, (_, i) =>
    at(i % 2 ? r0 : r1, (i * Math.PI) / n - Math.PI / 2, x, y),
  ).join("L") +
  "Z";
const INK = "#17112b",
  PINK = "#ff5d8f",
  AMBER = "#ffb454",
  TEAL = "#45d3cb",
  CREAM = "#fff4e4",
  PLUM = "#4a2a78",
  RED = "#e8354f";
const leaf = (d) => `M50 36C${d}Z`;
export const LA = {
  "l-palm": {
    name: "야자수",
    layers: [
      ["M46 96C50 74 50 56 47 38H54C58 58 58 76 57 96Z", "#a9643c"],
      ["M49 84l8-2M50 72l7-2M50 60l6-2M49 49l6-2", null, "#7c4326", 2.6],
      [
        leaf("38 18 18 16 6 34 22 30 36 32 50 36") +
          leaf("62 18 82 16 94 34 78 30 64 32 50 36") +
          leaf("32 32 16 42 12 60 24 50 38 44 50 36") +
          leaf("68 32 84 42 88 60 76 50 62 44 50 36") +
          leaf("40 24 34 10 40 3 50 12 53 24 50 36") +
          leaf("58 22 66 8 74 6 72 18 62 28 50 36"),
        "#1f9d86",
      ],
      [
        "M50 36Q32 22 16 29M50 36Q68 22 84 29M50 36Q32 38 20 52M50 36Q68 38 80 52",
        null,
        "#0f6f66",
        2,
      ],
    ],
  },
  "l-car": {
    name: "오픈카",
    layers: [
      [
        "M4 62C4 52 14 50 28 49L40 34H46L38 49H70C86 49 96 53 96 64V70C96 74 94 75 90 75H10C6 75 4 74 4 70Z",
        PINK,
      ],
      ["M40 34L30 49H39L46 34Z", "#bdeff0"],
      ["M50 49C50 42 60 42 60 49M64 49C64 42 74 42 74 49Z", CREAM],
      ["M5 64H95", null, CREAM, 3],
      [oval(25, 74, 11) + oval(76, 74, 11), INK],
      [oval(25, 74, 5) + oval(76, 74, 5), CREAM],
      [oval(9, 59, 3.6), AMBER],
      ["M91 56h5v5h-5Z", RED],
    ],
  },
  "l-motel": {
    name: "모텔 간판",
    layers: [
      ["M44 60H56V97H44Z", "#5d5670"],
      ["M8 24H92V62H8Z", TEAL],
      ["M8 62H70V74H8Z", INK],
      [star(18, 8, 76, 18, 8), AMBER],
      ["M13 29H87V57H13Z", null, CREAM, 1.8],
    ],
    text: ["MOTEL", "StackPop", 400, 22, 50, 44, INK],
  },
  "l-cassette": {
    name: "카세트",
    layers: [
      [
        "M10 20H90Q95 20 95 25V77Q95 82 90 82H10Q5 82 5 77V25Q5 20 10 20Z",
        PLUM,
      ],
      ["M13 27H87V62H13Z", CREAM],
      ["M13 40H87V46H13Z", PINK],
      ["M13 46H87V52H13Z", AMBER],
      ["M28 42H72Q78 42 78 50T72 58H28Q22 58 22 50T28 42Z", INK],
      [oval(33, 50, 6) + oval(67, 50, 6), CREAM],
      ["M26 82L31 68H69L74 82Z", "#6d4aa3"],
    ],
  },
  "l-shades": {
    name: "선글라스",
    layers: [
      [
        "M4 34C20 28 38 30 46 36H54C62 30 80 28 96 34L93 44C92 62 84 70 73 70C60 70 55 60 54 46H46C45 60 40 70 27 70C16 70 8 62 7 44Z",
        INK,
      ],
      ["M12 40C22 35 34 37 41 41C41 54 37 64 27 64C18 64 13 56 12 40Z", PINK],
      ["M88 40C78 35 66 37 59 41C59 54 63 64 73 64C82 64 87 56 88 40Z", PINK],
      ["M12.500 47H41L39 54H14.500ZM87.500 47H59L61 54H85.500Z", AMBER],
      ["M19 44l6 0M66 44l6 0", null, CREAM, 3],
    ],
  },
  "l-shake": {
    name: "밀크셰이크",
    layers: [
      ["M60 4L52 36", null, TEAL, 5],
      ["M26 40H74L67 86H33Z", "#ffb7cb"],
      ["M34 86H66L72 95H28Z", "#cfe6ec"],
      ["M36 48L40 78M50 48V78M64 48L60 78", null, "#ff8fae", 3],
      ["M20 40C16 30 28 26 32 28C34 16 54 14 58 24C70 20 84 30 79 40Z", CREAM],
      [oval(42, 15, 8), RED],
      ["M42 9Q46 2 53 3", null, "#1f9d86", 2.5],
    ],
  },
  "l-burger": {
    name: "버거",
    layers: [
      ["M8 46C8 22 28 12 50 12S92 22 92 46Z", "#e79a45"],
      ["M6 50Q14 60 24 52T44 52 64 52 84 52 94 50V46H6Z", "#5fbf62"],
      ["M8 56H92V68H8Z", "#6f3524"],
      ["M10 56H88L74 68 62 57Z", "#ffc83d"],
      ["M8 70H92C92 84 84 88 76 88H24C16 88 8 84 8 70Z", "#e79a45"],
      ["M30 26l5-2M48 20h5M66 27l5 2M42 33l5-1M60 36l5 1", null, CREAM, 3.6],
    ],
  },
  "l-donut": {
    name: "도넛",
    layers: [
      [oval(50, 50, 44), "#e2a25a"],
      [
        "M50 10C74 8 92 26 90 50C92 60 84 62 82 70C76 78 70 74 64 84C54 90 46 84 38 88C28 88 26 78 18 72C8 66 12 56 10 48C10 26 28 10 50 10Z",
        PINK,
      ],
      [oval(50, 50, 15), "#e2a25a"],
      [oval(50, 51, 12), INK],
      [
        "M28 34l6 4M48 20l7 1M70 30l4 6M76 54l-1 7M60 74l-6 3M30 66l-4-5",
        null,
        CREAM,
        4,
      ],
      ["M24 48l3 6M38 24l-5 4M62 24l6 3M70 66l5-4M44 78l-7-2", null, TEAL, 4],
    ],
  },
  "l-surf": {
    name: "서프보드",
    layers: [
      ["M76 4C90 22 80 62 34 94C24 98 18 92 20 82C26 40 54 6 76 4Z", CREAM],
      ["M73 12C82 28 72 60 33 87C27 90 25 88 27 81C33 46 56 14 73 12Z", TEAL],
      ["M66 17L70 48M52 32L58 63M39 52L45 77", null, PINK, 6],
      ["M74 8C70 40 52 70 24 93", null, INK, 1.8],
    ],
  },
  "l-wheel": {
    name: "대관람차",
    layers: [
      ["M50 48L28 96H36L50 62L64 96H72Z", CREAM],
      [oval(50, 46, 38), null, PINK, 5],
      [oval(50, 46, 26), null, AMBER, 2.6],
      [
        spin(8, (i) => `M50 46L${at(38, (i * Math.PI) / 4, 50, 46)}`),
        null,
        TEAL,
        2.6,
      ],
      [
        spin(8, (i) => {
          const [x, y] = at(39, (i * Math.PI) / 4 + 0.39, 50, 46)
            .split(" ")
            .map(Number);
          return oval(x, y, 5.6);
        }),
        AMBER,
      ],
      [oval(50, 46, 6), RED],
    ],
  },
  "l-disco": {
    name: "미러볼",
    layers: [
      ["M50 2V16", null, "#8f86ad", 3],
      [oval(50, 54, 39), "#7d6bd0"],
      [
        "M15 38H36V52H11.500ZM52 22H66V37H52ZM52 54H70V69H52ZM30 70H50V85H36Z",
        "#b9adf5",
      ],
      ["M36 38H51V52H36ZM68 38H84L88 52H69Z", PINK],
      ["M12 55H30V68H15ZM52 71H72L64 86H52Z", TEAL],
      ["M34 22L50 17V36H31Z", CREAM],
      [
        "M11 53H89M16 37H84M16 70H84M30 22H70M32 86H68M50 15V93M34 18Q22 54 34 90M66 18Q78 54 66 90",
        null,
        PLUM,
        1.6,
      ],
    ],
  },
  "l-board": {
    name: "스케이트보드",
    layers: [
      [
        "M5 34C14 34 16 44 26 46H74C84 44 86 34 95 34L96 42C90 44 88 56 76 57H24C12 56 10 44 4 42Z",
        PINK,
      ],
      ["M20 49H80", null, AMBER, 3],
      ["M24 57H36V63H24ZM64 57H76V63H64Z", "#8f86ad"],
      [oval(30, 69, 8) + oval(70, 69, 8), TEAL],
      [oval(30, 69, 3) + oval(70, 69, 3), CREAM],
    ],
  },
  "l-moon": {
    name: "달과 별",
    layers: [
      ["M62 8A43 43 0 1 0 92 72C54 78 34 40 62 8Z", AMBER],
      [star(14, 5.6, 76, 34), CREAM],
      ["M22 52Q24 70 38 80", null, "#ffdca0", 5],
    ],
  },
  "l-star": {
    name: "거리의 별",
    layers: [
      ["M4 4H96V96H4Z", "#2a2340"],
      [star(41, 17), "#ffcf86"],
      [star(35, 14.5), PINK],
      [oval(50, 53, 7), null, "#ffcf86", 2.6],
    ],
  },
  "l-cactus": {
    name: "선인장",
    layers: [
      [
        "M40 90V24C40 8 62 8 62 24V48H70V36C70 26 84 26 84 36V52C84 60 78 62 74 62H62V90ZM40 70H26C20 70 16 66 16 60V46C16 36 30 36 30 46V56H40Z",
        "#1f9d86",
      ],
      ["M51 22V84M23 46V60M77 36V52", null, "#0f6f66", 2.6],
      ["M22 88H80V97H22Z", AMBER],
      [oval(58, 11, 6), PINK],
    ],
  },
  "l-lips": {
    name: "립스틱 자국",
    layers: [
      [
        "M4 46C18 30 32 18 42 22C46 23 48 27 50 28C52 27 54 23 58 22C68 18 82 30 96 46C84 70 66 82 50 82S16 70 4 46Z",
        RED,
      ],
      [
        "M12 46C28 40 40 42 50 45C60 42 72 40 88 46C72 56 60 57 50 56S28 56 12 46Z",
        "#8d1238",
      ],
      ["M30 68Q40 74 50 74", null, "#ff9aad", 4],
    ],
  },
  "l-la": {
    name: "L.A.",
    layers: [
      [star(49, 38, 50, 50, 12), PINK],
      [oval(50, 50, 33), INK],
    ],
    text: ["L.A.", "StackTail", 400, 34, 50, 51, "#ffcf86"],
  },
  "l-open": {
    name: "OPEN 네온",
    layers: [
      ["M8 26H92Q98 26 98 32V68Q98 74 92 74H8Q2 74 2 68V32Q2 26 8 26Z", INK],
      [
        "M12 32H88Q92 32 92 36V64Q92 68 88 68H12Q8 68 8 64V36Q8 32 12 32Z",
        null,
        "#1d6a74",
        6,
      ],
      [
        "M12 32H88Q92 32 92 36V64Q92 68 88 68H12Q8 68 8 64V36Q8 32 12 32Z",
        null,
        "#8ff5ef",
        2,
      ],
    ],
    text: ["OPEN", "StackNeon", 400, 21, 50, 51, "#ff7ba4"],
  },
  "l-night": {
    name: "good night",
    layers: [["M6 34H94Q98 50 94 66H6Q2 50 6 34Z", PLUM]],
    text: ["good night", "StackTail", 400, 20, 50, 50, "#ffcf86"],
  },
  "l-west": {
    name: "west coast",
    layers: [["M4 34H96L89 50L96 66H4L11 50Z", TEAL]],
    text: ["west coast", "StackTail", 400, 18.5, 50, 50, INK],
  },
  "l-vacancy": {
    name: "vacancy",
    layers: [
      ["M4 36H78L97 50L78 64H4Z", RED],
      ["M9 41H76L88 50L76 59H9Z", null, CREAM, 1.8],
    ],
    text: ["VACANCY", "StackPop", 400, 14.5, 43, 51, CREAM],
  },
};
