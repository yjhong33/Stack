import { Capacitor, registerPlugin } from "@capacitor/core";
const bridge = registerPlugin("StackAssets");
function dataBlob(data, type = "image/png") {
  return new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
    type,
  });
}
export async function pasteSticker() {
  if (Capacitor.isNativePlatform()) {
    const result = await bridge.pasteSticker();
    return dataBlob(result.data, result.type);
  }
  if (!navigator.clipboard?.read)
    throw Error(
      "이미지 스티커를 업로드하거나, 복사한 이미지를 이 화면에서 붙여 넣어 주세요.",
    );
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith("image/"));
      if (type) return item.getType(type);
    }
  } catch {
    throw Error(
      "사진에서 피사체를 복사한 뒤 다시 시도하거나 이미지 스티커를 추가해 주세요.",
    );
  }
  throw Error(
    "복사한 이미지가 없어요. 사진에서 피사체나 이미지를 먼저 복사해 주세요.",
  );
}
/* Photo library access (iOS only). Nothing here runs before the person
   chooses "날짜별로 찾기", and only chosen originals are read. */
export const photoAccess = async () => (await bridge.photoStatus()).status;
export const requestPhotoAccess = async () =>
  (await bridge.requestPhotos()).status;
export const managePhotoAccess = () => bridge.managePhotos();
export const openSettings = () => bridge.openSettings();
export const listMonth = (month, album) =>
  bridge.listPhotos({ month, album: album || "" });
/** Favourites, own albums and shared albums, each with a count and a cover. */
export const listAlbums = async () => (await bridge.listAlbums()).albums;
export async function photoThumbnail(id, size) {
  const { data } = await bridge.photoThumbnail({ id, size });
  return data ? dataBlob(data, "image/jpeg") : null;
}
export async function loadPhoto(id) {
  const p = await bridge.loadPhoto({ id }),
    blob = dataBlob(p.data, p.type);
  return {
    id: crypto.randomUUID(),
    name: p.name || "사진",
    blob,
    preview: p.preview ? dataBlob(p.preview, "image/jpeg") : blob,
    displayBlob: p.display ? dataBlob(p.display, "image/jpeg") : undefined,
    width: p.width,
    height: p.height,
    date: p.date || null,
    time: p.time || null,
    importedAt: Date.now(),
  };
}
