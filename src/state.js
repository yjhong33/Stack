/* Shared screen state. `app` holds the functions modules call on each other. */
export const S = {
  route: "home",
  sheet: "",
  p: null,
  undo: [],
  redo: [],
  editKey: "",
  focus: -1, // opened card, or -1 for the whole piece
  sel: null, // selected sticker id
  scene: 0,
  playing: false,
  photo: 0, // photo marked in the order sheet
  stickerPage: 0,
  projects: [],
  work: 0,
  libPage: 0,
  menu: null,
  assets: new Map(),
  adding: false,
  pick: null,
  peek: null,
  busy: null, // { kind, progress, note }
  out: null, // { kind, files, all, error }
  quality: "1080",
  dirty: false,
  saveFailed: false,
  coach: false,
  introDone: false,
  installable: false,
  access: "", // iOS photo access
  sample: null,
  size: { w: 390, h: 844, land: false, kb: 0 },
};
export const app = {};
export const MODAL = ["src", "menu", "out", "wait"];
