import { assetIds } from "./core.js";
let db;
export async function openStore() {
  db = await new Promise((resolve, reject) => {
    const r = indexedDB.open("stack-app", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("projects", { keyPath: "id" });
      r.result.createObjectStore("assets", { keyPath: "id" });
      r.result.createObjectStore("settings");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  db.onversionchange = () => db.close();
  return db;
}
function tx(names, mode, run) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(names, mode);
    let r;
    try {
      r = run(t);
    } catch (e) {
      t.abort();
      reject(e);
      return;
    }
    t.oncomplete = () => resolve(r?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || Error("기기 저장을 취소했어요."));
  });
}
export const getAsset = (id) =>
  tx(["assets"], "readonly", (t) => t.objectStore("assets").get(id));
export const getProject = (id) =>
  tx(["projects"], "readonly", (t) => t.objectStore("projects").get(id));
export const listProjects = () =>
  tx(["projects"], "readonly", (t) => t.objectStore("projects").getAll());
export const getSetting = (k) =>
  tx(["settings"], "readonly", (t) => t.objectStore("settings").get(k));
export const setSetting = (k, v) =>
  tx(["settings"], "readwrite", (t) => t.objectStore("settings").put(v, k));
export const saveProject = (p, assets = []) =>
  tx(["projects", "assets"], "readwrite", (t) => {
    for (const a of assets) t.objectStore("assets").put(a);
    t.objectStore("projects").put(p);
  });
export const restoreProjects = (projects, assets) =>
  tx(["projects", "assets"], "readwrite", (t) => {
    for (const a of assets) t.objectStore("assets").put(a);
    for (const p of projects) t.objectStore("projects").put(p);
  });
export async function deleteProject(id) {
  return tx(["projects", "assets"], "readwrite", (t) => {
    const ps = t.objectStore("projects"),
      as = t.objectStore("assets");
    ps.delete(id);
    const r = ps.getAll();
    r.onsuccess = () => {
      const used = new Set(r.result.flatMap((p) => assetIds(p)));
      const q = as.openCursor();
      q.onsuccess = () => {
        const c = q.result;
        if (c) {
          if (!used.has(c.key)) c.delete();
          c.continue();
        }
      };
    };
  });
}
export async function readLegacy() {
  return new Promise((resolve) => {
    const r = indexedDB.open("stack-prototype");
    let isNew = false;
    r.onupgradeneeded = () => {
      isNew = true;
      r.transaction.abort();
    };
    r.onerror = () => resolve(null);
    r.onsuccess = () => {
      const d = r.result;
      if (isNew || !d.objectStoreNames.contains("state")) {
        d.close();
        resolve(null);
        return;
      }
      const t = d.transaction("state"),
        q = t.objectStore("state").get("draft");
      q.onsuccess = () => {
        resolve(q.result || null);
        d.close();
      };
      q.onerror = () => {
        d.close();
        resolve(null);
      };
    };
  });
}
export const listAssets = () =>
  tx(["assets"], "readonly", (t) => t.objectStore("assets").getAll());
