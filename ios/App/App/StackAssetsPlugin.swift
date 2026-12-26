import Capacitor
import Photos
import SwiftUI
import UIKit
import UniformTypeIdentifiers

// Photos stay on the device. Access is requested only after opening the browser.
@objc(StackAssetsPlugin)
public final class StackAssetsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StackAssetsPlugin"
    public let jsName = "StackAssets"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "choosePhotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pasteSticker", returnType: CAPPluginReturnPromise)
    ]
    private var activeCall: CAPPluginCall?

    @objc func pasteSticker(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            // Explicit user action; iOS may show its own paste permission prompt.
            guard let image = UIPasteboard.general.image, let data = image.pngData() else {
                call.reject("복사한 이미지가 없어요. 사진의 피사체를 길게 눌러 복사해 주세요.")
                return
            }
            guard data.count <= 12 * 1024 * 1024 else {call.reject("스티커는 12MB까지 사용할 수 있어요.");return}
            call.resolve(["data": data.base64EncodedString(), "type": "image/png"])
        }
    }

    @objc func choosePhotos(_ call: CAPPluginCall) {
        guard activeCall == nil else {call.reject("사진 선택 화면이 이미 열려 있어요.");return}
        activeCall = call
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { [weak self] status in
            DispatchQueue.main.async {
                guard let self = self else { return }
                guard status == .authorized || status == .limited else {
                    self.activeCall = nil
                    call.reject("사진 접근이 꺼져 있어요. 설정에서 허용하거나 사진 보관함 열기를 사용해 주세요.")
                    return
                }
                let model = StackPhotoBrowserModel(month: call.getString("month") ?? "")
                let view = StackPhotoBrowser(model: model, limited: status == .limited, onCancel: { [weak self] in
                    self?.bridge?.viewController?.dismiss(animated: true)
                    self?.activeCall = nil
                    call.resolve(["photos": []])
                }, onDone: { [weak self] in
                    model.export { result in
                        DispatchQueue.main.async {
                            self?.bridge?.viewController?.dismiss(animated: true)
                            self?.activeCall = nil
                            switch result {
                            case .success(let photos): call.resolve(["photos": photos])
                            case .failure(let error): call.reject(error.localizedDescription)
                            }
                        }
                    }
                })
                let controller = UIHostingController(rootView: view)
                controller.isModalInPresentation = true
                self.bridge?.viewController?.present(controller, animated: true)
            }
        }
    }
}

private final class StackPhotoBrowserModel: ObservableObject {
    @Published var month: Date
    @Published var assets: [PHAsset] = []
    @Published var selected: [PHAsset] = []
    @Published var busy = false
    private let manager = PHCachingImageManager()
    init(month: String) {
        let f = DateFormatter();f.dateFormat="yyyy-MM";f.locale=Locale(identifier:"en_US_POSIX")
        self.month = f.date(from:month) ?? Date()
        load()
    }
    func load() {
        let calendar = Calendar.current
        guard let start = calendar.dateInterval(of:.month,for:month)?.start,
              let end = calendar.date(byAdding:.month,value:1,to:start) else {return}
        let options = PHFetchOptions()
        options.predicate = NSPredicate(format:"mediaType == %d AND creationDate >= %@ AND creationDate < %@",PHAssetMediaType.image.rawValue,start as NSDate,end as NSDate)
        options.sortDescriptors = [NSSortDescriptor(key:"creationDate",ascending:false)]
        let result = PHAsset.fetchAssets(with:options)
        var list:[PHAsset]=[];result.enumerateObjects {a,_,_ in list.append(a)}
        assets=list
    }
    func step(_ delta:Int) {if let date=Calendar.current.date(byAdding:.month,value:delta,to:month){month=date;load()}}
    func toggle(_ asset:PHAsset) {
        if let index=selected.firstIndex(where:{$0.localIdentifier==asset.localIdentifier}) {selected.remove(at:index)}
        else if selected.count<24 {selected.append(asset)}
    }
    func thumbnail(_ asset:PHAsset, completion:@escaping(UIImage?)->Void) -> PHImageRequestID {
        let options=PHImageRequestOptions();options.deliveryMode = .opportunistic;options.isNetworkAccessAllowed=false
        return manager.requestImage(for:asset,targetSize:CGSize(width:240,height:240),contentMode:.aspectFill,options:options){image,_ in DispatchQueue.main.async{completion(image)}}
    }
    func cancel(_ id:PHImageRequestID){manager.cancelImageRequest(id)}
    func export(completion:@escaping(Result<[[String:Any]],Error>)->Void) {
        busy=true
        let chosen=selected
        DispatchQueue.global(qos:.userInitiated).async {
            var photos:[[String:Any]]=[];var total=0
            for asset in chosen {
                let semaphore=DispatchSemaphore(value:0)
                var record:[String:Any]?;var failure:Error?
                let options=PHImageRequestOptions();options.version = .current;options.deliveryMode = .highQualityFormat;options.isNetworkAccessAllowed=true
                self.manager.requestImageDataAndOrientation(for:asset,options:options){data,uti,_,info in
                    defer {semaphore.signal()}
                    if let error=info?[PHImageErrorKey] as? Error {failure=error;return}
                    guard let data=data,let image=UIImage(data:data) else {failure=NSError(domain:"Stack",code:1,userInfo:[NSLocalizedDescriptionKey:"사진을 읽지 못했어요. iCloud 연결을 확인해 주세요."]);return}
                    total+=data.count
                    guard total<=80*1024*1024 else {failure=NSError(domain:"Stack",code:2,userInfo:[NSLocalizedDescriptionKey:"한 번에 80MB까지 가져올 수 있어요. 사진 수를 줄여 주세요."]);return}
                    func resized(_ max:CGFloat)->Data? {
                        let scale=min(1,max/Swift.max(image.size.width,image.size.height));let size=CGSize(width:image.size.width*scale,height:image.size.height*scale)
                        let format=UIGraphicsImageRendererFormat();format.scale=1
                        return UIGraphicsImageRenderer(size:size,format:format).jpegData(withCompressionQuality:0.9){_ in image.draw(in:CGRect(origin:.zero,size:size))}
                    }
                    let formatter=DateFormatter();formatter.dateFormat="yyyy-MM-dd";formatter.locale=Locale(identifier:"en_US_POSIX")
                    record=["data":data.base64EncodedString(),"type":uti.flatMap{UTType($0)?.preferredMIMEType} ?? "application/octet-stream","preview":resized(360)?.base64EncodedString() ?? "","display":resized(2400)?.base64EncodedString() ?? "","width":asset.pixelWidth,"height":asset.pixelHeight,"name":"사진","date":asset.creationDate.map{formatter.string(from:$0)} ?? ""]
                }
                semaphore.wait()
                if let error=failure {completion(.failure(error));return}
                if let record=record {photos.append(record)}
            }
            completion(.success(photos))
        }
    }
}
private struct StackPhotoThumbnail: View {
    let asset:PHAsset
    @ObservedObject var model:StackPhotoBrowserModel
    @State private var image:UIImage?
    @State private var request:PHImageRequestID?
    var body:some View {
        ZStack(alignment:.topTrailing) {
            Rectangle().fill(Color(white:0.2)).aspectRatio(1,contentMode:.fit).overlay {
                GeometryReader { geometry in
                    if let image=image {Image(uiImage:image).resizable().scaledToFill().frame(width:geometry.size.width,height:geometry.size.height).clipped()}
                }
            }
            if let n=model.selected.firstIndex(where:{$0.localIdentifier==asset.localIdentifier}) {Text("\(n+1)").font(.caption.bold()).padding(8).background(Color.blue).clipShape(Circle()).padding(5)}
        }.clipped().contentShape(Rectangle()).onTapGesture{model.toggle(asset)}
            .accessibilityLabel("사진 \(asset.creationDate?.formatted(date:.abbreviated,time:.omitted) ?? "날짜 미확인")")
            .onAppear {request=model.thumbnail(asset){image=$0}}
            .onDisappear {if let request=request {model.cancel(request)}}
    }
}
private struct StackPhotoBrowser:View {
    @ObservedObject var model:StackPhotoBrowserModel
    let limited:Bool
    let onCancel:()->Void
    let onDone:()->Void
    var body:some View {
        NavigationView {
            VStack(spacing:12) {
                HStack {Button("이전 달"){model.step(-1)};Spacer();DatePicker("촬영 월",selection:$model.month,displayedComponents:.date).labelsHidden().onChange(of:model.month){_ in model.load()};Spacer();Button("다음 달"){model.step(1)}}.padding(.horizontal)
                if limited {Text("허용한 사진만 표시돼요. 더 고르려면 사진 보관함 열기를 사용하세요.").font(.caption).foregroundColor(.secondary).padding(.horizontal)}
                if model.assets.isEmpty {Spacer();Text("이 달에는 표시할 사진이 없어요.");Spacer()}
                ScrollView {LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:3),count:3),spacing:3){ForEach(model.assets,id:\.localIdentifier){a in StackPhotoThumbnail(asset:a,model:model)}}}
                Text("선택 순서대로 꾸미기에 추가돼요 · 최대 24장").font(.caption).foregroundColor(.secondary)
                Button(action:onDone){Text(model.busy ? "원본을 가져오고 있어요…" : "\(model.selected.count)장 가져오기").frame(maxWidth:.infinity,minHeight:48)}.buttonStyle(.borderedProminent).disabled(model.selected.isEmpty || model.busy).padding(.horizontal)
            }.navigationTitle("날짜별 사진").navigationBarTitleDisplayMode(.inline)
                .toolbar {ToolbarItem(placement:.cancellationAction){Button("취소",action:onCancel).disabled(model.busy)}}
                .disabled(model.busy)
        }.preferredColorScheme(.dark)
    }
}
