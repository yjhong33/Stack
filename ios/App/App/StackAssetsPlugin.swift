import Capacitor
import Photos
import PhotosUI
import UIKit
import UniformTypeIdentifiers

// Photos stay on the device. The library is read only after the person chooses
// to browse by date, and originals are read only for the photos they pick.
@objc(StackAssetsPlugin)
public final class StackAssetsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StackAssetsPlugin"
    public let jsName = "StackAssets"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "photoStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "managePhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listPhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listAlbums", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "photoThumbnail", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loadPhoto", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pasteSticker", returnType: CAPPluginReturnPromise)
    ]
    private let images = PHImageManager.default()
    private let work = DispatchQueue(label: "app.stack.photos.assets", qos: .userInitiated)

    // MARK: Access

    private func name(_ status: PHAuthorizationStatus) -> String {
        switch status {
        case .authorized: return "granted"
        case .limited: return "limited"
        case .notDetermined: return "prompt"
        default: return "denied"
        }
    }

    @objc func photoStatus(_ call: CAPPluginCall) {
        call.resolve(["status": name(PHPhotoLibrary.authorizationStatus(for: .readWrite))])
    }

    @objc func requestPhotos(_ call: CAPPluginCall) {
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { [weak self] status in
            call.resolve(["status": self?.name(status) ?? "denied"])
        }
    }

    @objc func managePhotos(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let controller = self?.bridge?.viewController else {
                call.reject("사진 선택 화면을 열지 못했어요.")
                return
            }
            PHPhotoLibrary.shared().presentLimitedLibraryPicker(from: controller) { _ in
                call.resolve()
            }
        }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else {
                call.reject("설정을 열지 못했어요.")
                return
            }
            UIApplication.shared.open(url) { _ in call.resolve() }
        }
    }

    // MARK: Browsing

    private func formatter(_ format: String) -> DateFormatter {
        let value = DateFormatter()
        value.locale = Locale(identifier: "en_US_POSIX")
        value.dateFormat = format
        return value
    }

    private func readable() -> Bool {
        let status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        return status == .authorized || status == .limited
    }

    /// Favourites, the person's own albums and shared albums that hold photos.
    @objc func listAlbums(_ call: CAPPluginCall) {
        guard readable() else {
            call.reject("사진 접근이 꺼져 있어요.")
            return
        }
        work.async {
            let options = PHFetchOptions()
            options.predicate = NSPredicate(format: "mediaType == %d", PHAssetMediaType.image.rawValue)
            options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
            let kinds: [(PHAssetCollectionType, PHAssetCollectionSubtype)] = [
                (.smartAlbum, .smartAlbumFavorites), (.album, .albumRegular), (.album, .albumCloudShared)
            ]
            var albums: [[String: Any]] = []
            for (type, subtype) in kinds {
                PHAssetCollection.fetchAssetCollections(with: type, subtype: subtype, options: nil)
                    .enumerateObjects { album, _, _ in
                        let photos = PHAsset.fetchAssets(in: album, options: options)
                        guard let cover = photos.firstObject else { return }
                        albums.append([
                            "id": album.localIdentifier,
                            "title": album.localizedTitle ?? "앨범",
                            "count": photos.count,
                            "cover": cover.localIdentifier
                        ])
                    }
            }
            call.resolve(["albums": albums])
        }
    }

    /// Photos taken in "yyyy-MM", oldest first, plus photos without a capture date.
    /// With `album`, only the photos of that album.
    @objc func listPhotos(_ call: CAPPluginCall) {
        guard readable() else {
            call.reject("사진 접근이 꺼져 있어요.")
            return
        }
        work.async { [weak self] in
            guard let self = self,
                  let start = self.formatter("yyyy-MM").date(from: call.getString("month") ?? ""),
                  let end = Calendar.current.date(byAdding: .month, value: 1, to: start) else {
                call.reject("날짜를 읽지 못했어요.")
                return
            }
            var album: PHAssetCollection?
            if let id = call.getString("album"), !id.isEmpty {
                album = PHAssetCollection.fetchAssetCollections(
                    withLocalIdentifiers: [id], options: nil).firstObject
                if album == nil {
                    call.resolve(["photos": [[String: Any]](), "missing": true])
                    return
                }
            }
            func fetch(_ options: PHFetchOptions) -> PHFetchResult<PHAsset> {
                if let album = album { return PHAsset.fetchAssets(in: album, options: options) }
                return PHAsset.fetchAssets(with: options)
            }
            let day = self.formatter("yyyy-MM-dd"), time = self.formatter("HH:mm")
            let options = PHFetchOptions()
            options.predicate = NSPredicate(
                format: "mediaType == %d AND creationDate >= %@ AND creationDate < %@",
                PHAssetMediaType.image.rawValue, start as NSDate, end as NSDate)
            options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: true)]
            var photos: [[String: Any]] = []
            fetch(options).enumerateObjects { asset, _, _ in
                guard let date = asset.creationDate else { return }
                photos.append([
                    "id": asset.localIdentifier,
                    "date": day.string(from: date),
                    "time": time.string(from: date)
                ])
            }
            let undatedOptions = PHFetchOptions()
            undatedOptions.predicate = NSPredicate(
                format: "mediaType == %d AND creationDate == nil", PHAssetMediaType.image.rawValue)
            undatedOptions.fetchLimit = 200
            fetch(undatedOptions).enumerateObjects { asset, _, _ in
                photos.append(["id": asset.localIdentifier])
            }
            // Nearest months that have photos, so an empty month can offer a way out.
            let month = self.formatter("yyyy-MM")
            func nearest(_ format: String, _ date: Date, ascending: Bool) -> String {
                let options = PHFetchOptions()
                options.predicate = NSPredicate(
                    format: "mediaType == %d AND " + format, PHAssetMediaType.image.rawValue, date as NSDate)
                options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: ascending)]
                options.fetchLimit = 1
                return fetch(options).firstObject?.creationDate.map { month.string(from: $0) } ?? ""
            }
            call.resolve([
                "photos": photos,
                "older": nearest("creationDate < %@", start, ascending: false),
                "newer": nearest("creationDate >= %@", end, ascending: true)
            ])
        }
    }

    private func asset(_ call: CAPPluginCall) -> PHAsset? {
        guard readable(), let id = call.getString("id") else { return nil }
        return PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject
    }

    @objc func photoThumbnail(_ call: CAPPluginCall) {
        work.async { [weak self] in
            guard let self = self, let asset = self.asset(call) else {
                call.reject("사진을 찾을 수 없어요.")
                return
            }
            let side = CGFloat(min(1200, max(80, call.getInt("size") ?? 320)))
            let options = PHImageRequestOptions()
            options.deliveryMode = .highQualityFormat
            options.resizeMode = .fast
            options.isNetworkAccessAllowed = true
            options.isSynchronous = true
            self.images.requestImage(
                for: asset, targetSize: CGSize(width: side, height: side),
                contentMode: .aspectFill, options: options) { image, _ in
                    call.resolve(["data": image?.jpegData(compressionQuality: 0.8)?.base64EncodedString() ?? ""])
                }
        }
    }

    /// Reads one original. JavaScript asks for photos one at a time to limit memory.
    @objc func loadPhoto(_ call: CAPPluginCall) {
        work.async { [weak self] in
            guard let self = self, let asset = self.asset(call) else {
                call.reject("사진을 찾을 수 없어요.")
                return
            }
            let options = PHImageRequestOptions()
            options.version = .current
            options.deliveryMode = .highQualityFormat
            options.isNetworkAccessAllowed = true
            options.isSynchronous = true
            self.images.requestImageDataAndOrientation(for: asset, options: options) { data, uti, _, _ in
                autoreleasepool {
                    guard let data = data, let image = UIImage(data: data) else {
                        call.reject("사진을 읽지 못했어요. iCloud 연결을 확인해 주세요.")
                        return
                    }
                    guard data.count <= 40 * 1024 * 1024 else {
                        call.reject("사진 한 장은 40MB까지 지원해요.")
                        return
                    }
                    var record: [String: Any] = [
                        "data": data.base64EncodedString(),
                        "type": uti.flatMap { UTType($0)?.preferredMIMEType } ?? "application/octet-stream",
                        "preview": self.jpeg(image, 480)?.base64EncodedString() ?? "",
                        "display": self.jpeg(image, 2400)?.base64EncodedString() ?? "",
                        "width": asset.pixelWidth,
                        "height": asset.pixelHeight,
                        "name": "사진"
                    ]
                    if let date = asset.creationDate {
                        record["date"] = self.formatter("yyyy-MM-dd").string(from: date)
                        record["time"] = self.formatter("HH:mm").string(from: date)
                    }
                    call.resolve(record)
                }
            }
        }
    }

    private func jpeg(_ image: UIImage, _ longest: CGFloat) -> Data? {
        let scale = min(1, longest / max(image.size.width, image.size.height))
        let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.9) { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }
    }

    // MARK: Stickers

    @objc func pasteSticker(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            // Explicit user action; iOS may show its own paste permission prompt.
            guard let image = UIPasteboard.general.image, let data = image.pngData() else {
                call.reject("복사한 이미지가 없어요. 사진의 피사체를 길게 눌러 복사해 주세요.")
                return
            }
            guard data.count <= 12 * 1024 * 1024 else {
                call.reject("스티커는 12MB까지 사용할 수 있어요.")
                return
            }
            call.resolve(["data": data.base64EncodedString(), "type": "image/png"])
        }
    }
}
