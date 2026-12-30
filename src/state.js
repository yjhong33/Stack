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
  photo: 0, // photo marked in the order sheet
  shelf: "euro",
  shape: "many", // how the result is built, asked on the first screen
  tpl: 0, // template shown on the first screen
  draft: null, // the template being filled
  lifting: false, // a photo is held in the air
  binning: false, // and hovers over the bin
  tones: false, // quick colours after tapping the background
  tour: null, // { id, step }
  style: "layout", // the tab last used under 모양과 비율
  kit: "theme", // the row of tools that is open
  tinting: false, // paper colours in place of the papers
  lesson: 0, // page of the guide
  lessonDone: false, // its scene has played
  projects: [],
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
  // With reduced motion the story opens on its last picture.
  introDone:
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
    false,
  introScene: 0,
  opener: false, // only the first scene, on later launches
  installable: false,
  access: "", // iOS photo access
  sample: null,
  size: { w: 390, h: 844, land: false, kb: 0 },
};
export const app = {};
export const MODAL = ["menu", "albums", "out", "wait"];
