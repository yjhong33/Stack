# Stack을 Xcode에서 실행하기

리디자인한 소스는 `claude/stack-redesign-v2` 브랜치에 있다. `feat/stack-app-v1`은 리디자인 전, `main`은 시제품이다.

## ZIP으로 받은 경우

1. [Stack 앱 브랜치](https://github.com/yjhong33/Stack/tree/claude/stack-redesign-v2)에서 **Code → Download ZIP**. Private 저장소이므로 GitHub 로그인이 필요하다.
2. 압축을 풀고 `package.json`, `package-lock.json`, `ios`가 같이 있는 폴더를 연다. 바깥의 `Stack` 폴더나 `ios` 폴더에서 npm을 실행하지 않는다.
3. **Open Stack in Xcode.command**를 실행한다. macOS가 실행을 막으면 터미널에 `bash `를 입력하고 이 파일을 끌어다 놓은 뒤 Enter를 누른다. 이 명령은 의존성 설치, 웹 빌드, iOS 동기화, 올바른 Xcode 프로젝트 열기를 순서대로 실행한다.
4. Xcode 왼쪽의 파란 **App** 프로젝트 → **TARGETS의 App** → **Signing & Capabilities** → **Team**을 자신의 Apple 계정으로 선택한다. 계정이 없으면 Xcode Settings → Accounts에서 추가한다.
5. 상단 실행 기기를 iPhone 시뮬레이터 또는 연결된 iPhone으로 선택하고 **▶** (`⌘R`)를 누른다. 실제 iPhone은 개발자 모드와 기기 신뢰가 필요할 수 있다.

Node.js **24 이상**, Mac과 Xcode가 필요하다. 이 소스는 설치 완료된 IPA가 아니다. 다른 앱을 바꾸지 않도록 Xcode 프로젝트 경로가 **Stack 소스/ios/App/App.xcodeproj**인지 확인한다. Stack의 패키지 의존성은 Filesystem/Share이며 LookbackPhotos는 사용하지 않는다.

## 터미널로 준비하기

처음 Git으로 받는 경우:

```sh
git clone --branch claude/stack-redesign-v2 https://github.com/yjhong33/Stack.git
cd Stack
npm ci
npm run ios
```

이미 Git으로 받은 Stack 소스이고 자신의 변경 사항을 저장한 경우:

```sh
git switch claude/stack-redesign-v2
git pull --ff-only
npm ci
npm run ios
```

ZIP 다운로드에는 `.git`이 없으므로 `git pull` 대신 새 ZIP을 받는다. 기존 소스 폴더는 남겨 두고 새 폴더에서 준비할 수 있다. 앱 Bundle ID는 `app.stack.photos`이다. 같은 Bundle ID로 재설치하면 기존 기기 저장소를 유지할 수 있지만, 앱 삭제 시 작업도 삭제되므로 먼저 백업한다.

## 웹 수정 후

```sh
npm run ios:sync
```

이후 Xcode에서 다시 Run한다. `src`만 수정하고 동기화하지 않으면 이전 화면이 보인다. `npm run ios`는 동기화 후 Xcode를 연다.

## 이번 네이티브 연결

- `StackAssetsPlugin.swift`: 사진 권한 상태, 앨범 목록, 앨범별·월별 사진 목록(날짜·시각), 작은 이미지, 고른 사진의 원본 읽기만 맡는다. 고르는 화면은 웹과 같은 화면이다. 권한은 **날짜별로 보기**를 누를 때만 요청하고, 일부만 허용하면 그 사진만 보여 준다. 기본 사진 선택기는 권한 없이 계속 쓸 수 있다. **1.3에서 추가한 앨범 코드는 아직 Xcode에서 컴파일하지 않았다.**
- `capacitor.config.json`의 `contentInset`은 `never`다. 안전 영역은 CSS가 맡는다. `automatic`으로 되돌리면 위아래 여백이 두 번 들어간다.
- 원본은 보존하고 HEIC 등에 대한 JPEG 표시 사본과 작은 썸네일을 기기 안에서 만든다. iCloud 사진은 선택 시 원본 다운로드가 필요할 수 있다. 서버로 사진을 업로드하지 않는다.
- 스티커: 사진 앱에서 피사체를 길게 눌러 **복사** → Stack의 **스티커 → 붙여넣기 버튼**. 투명 PNG 파일도 추가할 수 있다. 시스템 스티커 서랍 전체나 모든 키보드 스티커를 탐색하는 API는 제공하지 않는다. iOS가 붙여넣기 허용을 물으면 허용한다.
- 스티커 위치·크기·회전과 사진별 부착 상태를 이미지·영상·백업에 포함한다.
- `CapacitorView.swift`의 브리지에 플러그인을 등록했고, Swift 파일을 Xcode Sources에 연결했다. Photos 접근 문구를 Info.plist에 넣었다.
- Filesystem/Share를 통해 파일을 앱 캐시에 만들고 iOS 공유 시트를 연다. 사진첩에 자동 저장하지는 않는다. 공유 메뉴에서 기기가 제공하는 저장 동작을 선택한다.

## 출시

첫 버전은 iPhone 전용이다(`TARGETED_DEVICE_FAMILY = 1`). 공유 메뉴의 이미지 저장에 필요한 사진 추가 문구도 Info.plist에 있다. 스토어 문구, 스크린샷, 웹페이지는 `store/`에 있다.

## 검증 범위

Cloud/Linux에서 웹 빌드·테스트와 `cap sync ios`를 실행한다. Xcode 컴파일, 코드 서명, 실제 iPhone의 PhotoKit 권한·HEIC·iCloud·클립보드·공유·영상 코덱·메모리는 Mac/iPhone에서 확인해야 한다. Cloud의 동기화 성공을 Xcode 빌드 성공으로 표시하지 않는다.

App Store 출시는 Apple Developer 계정, 실기 검증, 지원/개인정보 URL, 스토어 자료와 심사가 별도로 필요하다.
