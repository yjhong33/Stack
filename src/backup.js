import { clone, safeProject, assetIds } from "./core.js";
import { decode } from "./media.js";
import { listProjects, getAsset, restoreProjects } from "./storage.js";
const encode = (b) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
/** `built` finds the example photos, which are part of the app, not stored. */
export async function backupAll(built = () => null) {
  const projects = await listProjects(),
    ids = new Set(projects.flatMap((p) => assetIds(p))),
    assets = [];
  let total = 0;
  for (const id of ids) {
    const a = (await getAsset(id)) || built(id);
    if (!a?.blob) throw Error("원본이 없는 작업이 있어요.");
    total += a.blob.size + (a.preview?.size || 0) + (a.displayBlob?.size || 0);
    if (total > 80 * 1024 * 1024)
      throw Error("한 번에 백업할 수 있는 사진은 80MB까지예요.");
    assets.push({
      ...a,
      sample: undefined,
      blob: await encode(a.blob),
      displayBlob: a.displayBlob ? await encode(a.displayBlob) : undefined,
      preview: await encode(a.preview),
    });
  }
  return new Blob(
    [
      JSON.stringify({
        format: "stack-backup",
        version: 1,
        projects: projects.map((p) => {
          const c = clone(p);
          delete c.thumbnail;
          return c;
        }),
        assets,
      }),
    ],
    { type: "application/json" },
  );
}
function readData(v) {
  if (
    typeof v !== "string" ||
    !/^data:(?:image\/[a-zA-Z0-9.+-]+|application\/octet-stream);base64,[A-Za-z0-9+/=]+$/.test(
      v,
    )
  )
    throw Error("백업 사진 형식이 올바르지 않아요.");
  const [head, data] = v.split(","),
    bytes = Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
  return new Blob([bytes], { type: head.slice(5, head.indexOf(";")) });
}
export async function restoreBackup(file) {
  if (file.size > 120 * 1024 * 1024)
    throw Error("백업 파일은 120MB까지 열 수 있어요.");
  const data = JSON.parse(await file.text());
  if (
    data.format !== "stack-backup" ||
    data.version !== 1 ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.assets) ||
    data.projects.length > 100 ||
    data.assets.length > 2400
  )
    throw Error("지원하지 않는 백업 파일이에요.");
  const map = new Map(),
    assets = [];
  for (const a of data.assets) {
    if (typeof a.id !== "string" || map.has(a.id))
      throw Error("백업에 중복 사진 정보가 있어요.");
    const id = crypto.randomUUID();
    map.set(a.id, id);
    assets.push({
      ...a,
      id,
      blob: readData(a.blob),
      displayBlob: a.displayBlob ? readData(a.displayBlob) : undefined,
      preview: readData(a.preview),
    });
  }
  for (const a of assets) {
    const img = await decode(a.displayBlob || a.blob, 64);
    img.close?.();
    const preview = await decode(a.preview, 64);
    preview.close?.();
  }
  const projects = data.projects.map((p) => {
    safeProject(p);
    if (assetIds(p).some((id) => !map.has(id)))
      throw Error("백업에 필요한 사진이 빠져 있어요.");
    return {
      ...p,
      ...(p.back ? { back: map.get(p.back) } : {}),
      id: crypto.randomUUID(),
      title: p.title + " (복원)",
      stickers: (p.stickers || []).map((s) => ({
        ...s,
        id: crypto.randomUUID(),
        assetId: s.assetId ? map.get(s.assetId) : undefined,
      })),
      items: p.items.map((i) => ({
        ...i,
        id: crypto.randomUUID(),
        assetId: map.get(i.assetId),
        stickers: (i.stickers || []).map((s) => ({
          ...s,
          id: crypto.randomUUID(),
          assetId: s.assetId ? map.get(s.assetId) : undefined,
        })),
      })),
      updatedAt: Date.now(),
    };
  });
  await restoreProjects(projects, assets);
  return projects.length;
}
