import { clone, safeProject } from "./core.js";
import { decode } from "./media.js";
import { listProjects, getAsset, restoreProjects } from "./storage.js";
const encode = (b) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
export async function backupAll() {
  const projects = await listProjects(),
    ids = new Set(projects.flatMap((p) => p.items.map((i) => i.assetId))),
    assets = [];
  let total = 0;
  for (const id of ids) {
    const a = await getAsset(id);
    if (!a) throw Error("원본이 없는 작업이 있어요.");
    total += a.blob.size;
    if (total > 80 * 1024 * 1024)
      throw Error("한 번에 백업할 수 있는 사진은 80MB까지예요.");
    assets.push({
      ...a,
      blob: await encode(a.blob),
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
      preview: readData(a.preview),
    });
  }
  for (const a of assets) {
    const img = await decode(a.blob, 64);
    img.close?.();
    const preview = await decode(a.preview, 64);
    preview.close?.();
  }
  const projects = data.projects.map((p) => {
    safeProject(p);
    if (p.items.some((i) => !map.has(i.assetId)))
      throw Error("백업에 필요한 사진이 빠져 있어요.");
    return {
      ...p,
      id: crypto.randomUUID(),
      title: p.title + " (복원)",
      items: p.items.map((i) => ({
        ...i,
        id: crypto.randomUUID(),
        assetId: map.get(i.assetId),
      })),
      updatedAt: Date.now(),
    };
  });
  await restoreProjects(projects, assets);
  return projects.length;
}
