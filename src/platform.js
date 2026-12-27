import { Capacitor } from "@capacitor/core";
import { Haptics } from "@capacitor/haptics";
export const isNative = () => Capacitor.isNativePlatform();
let ready = null,
  last = 0;
/** A small tap in the hand, on iPhone only. "" is the tick of a turning wheel;
    "light" and "medium" are things landing or being picked up. */
export function buzz(kind = "") {
  const now = performance.now();
  if (!isNative() || now - last < 28) return;
  last = now;
  if (kind)
    return void Haptics.impact({ style: kind.toUpperCase() }).catch(() => {});
  ready ||= Haptics.selectionStart().catch(() => {});
  ready.then(() => Haptics.selectionChanged()).catch(() => {});
}
const base64 = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
/** Opens the system share sheet. Returns false when sharing is unavailable. */
export async function shareFiles(files) {
  if (isNative()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);
    const uris = [];
    for (const { blob, name } of files)
      uris.push(
        (
          await Filesystem.writeFile({
            path: name,
            data: await base64(blob),
            directory: Directory.Cache,
          })
        ).uri,
      );
    await Share.share({ title: "Stack", files: uris });
    return true;
  }
  const list = files.map(
    ({ blob, name }) => new File([blob], name, { type: blob.type }),
  );
  if (!navigator.canShare?.({ files: list })) return false;
  await navigator.share({ files: list, title: "Stack" });
  return true;
}
