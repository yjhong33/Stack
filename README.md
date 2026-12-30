# Stack

사진을 고르면, 즉석사진 감성의 영상이 완성되는 모바일 우선 앱입니다. 캘리포니아 LA의 밤을 닮은 화면에 실제 사진 편집·PNG/MP4 출력·기기 내부 보관·PWA 오프라인 기능을 연결했습니다. 회원가입·광고·추적·사진 서버 전송이 없습니다.

- [1.2 디자인과 사용 흐름](docs/DESIGN_V3.md)
- [리디자인 1.1 설계](docs/REDESIGN_V2.md)
- [1.0 구현 범위와 구조](docs/APP_V1.md)
- [검증 기록](docs/VERIFICATION.md)
- [iPhone에서 빌드하기](docs/IOS_APP.md)

## Mac에서 Xcode로 열기

리디자인한 앱(1.2)은 [`claude/stack-redesign-v2` 브랜치](https://github.com/yjhong33/Stack/tree/claude/stack-redesign-v2)에 있습니다. 리디자인 전 앱은 `feat/stack-app-v1`에 그대로 있습니다. 브랜치 페이지에서 **Code → Download ZIP**으로 받거나, 아래 명령으로 해당 브랜치를 복제합니다. Private 저장소이므로 GitHub 로그인과 접근 권한이 필요합니다.

```sh
git clone --branch claude/stack-redesign-v2 https://github.com/yjhong33/Stack.git
cd Stack
npm ci
npm run ios
```

ZIP을 푼 폴더의 **Open Stack in Xcode.command**를 실행하면 폴더 위치를 자동으로 맞춰 설치·빌드·동기화·Xcode 열기까지 진행합니다.

명령은 한 줄씩 실행합니다. `npm ci`가 실패하면 다음 명령을 실행하지 말고 오류를 확인합니다. ZIP으로 받은 경우에는 `package.json`이 있는 폴더에서 터미널을 열어 `npm ci`, `npm run ios`를 실행합니다. Node.js 24 이상과 Mac의 Xcode가 필요합니다. 시뮬레이터를 선택해 먼저 실행하거나, 실제 아이폰을 연결하고 Xcode의 Team 서명을 설정해 실행합니다.

`main`은 최초 디자인 기준이며 실제 앱 변경은 PR로 제출합니다. 앱을 받아 실행할 때 위 브랜치를 선택하세요.

## 앱 실행

`Stack-app.html`은 사진·글꼴·코드를 포함한 단일 체험 파일입니다. 내려받아 브라우저에서 열 수 있습니다. 파일 직접 열기는 브라우저의 저장소·공유 정책에 영향을 받으므로 정식 사용은 HTTPS 웹 앱을 권장합니다. 단일 파일은 PWA 설치를 지원하지 않습니다.

개발에는 Node.js 24 이상과 Python 3이 필요합니다.

```sh
npm ci
npm run dev
```

개발 서버는 3001번에서 `dist/`를 제공합니다. Cloud의 localhost는 Cloud 내부 주소이므로 사용자 브라우저용 공개 링크가 아닙니다. 이 환경에는 HTTP Preview가 설정되어 있지 않습니다. 재시작 후에는 `npm run dev`로 다시 켭니다.

## 빌드와 배포

```sh
npm run build
npm run package
```

- `dist/`: HTTPS 정적 호스팅에 올릴 웹/PWA 배포본. 서버 API나 사진 업로드 엔드포인트가 필요 없습니다.
- `Stack-app.html`: 단일 파일 체험판.
- `Stack-web.zip`: 이번 전달에 포함한 정적 배포본.
- `Stack-app-source.zip`: 소스와 Capacitor iOS 프로젝트. npm 의존성은 `npm ci`로 복원합니다.

`dist/_headers`는 Cloudflare Pages용 보안·캐시 헤더입니다. 다른 호스팅에서는 해당 서비스에 맞게 적용합니다. 앱 배포 주소가 바뀌면 기기 저장소도 달라지므로 기존 작업을 백업·복원해 옮겨야 합니다. 빌드 내용에 따른 서비스 워커 버전을 사용하며 새 캐시는 다음 앱 실행에서 활성화됩니다.

소스 저장소는 `yjhong33/Stack`이며 `feat/stack-app-v1`에서 앱 작업을 관리합니다. 공개 웹 배포와 실제 iPhone 빌드·서명은 별도 단계입니다. GitHub Actions에는 단위 검사와 빌드 워크플로가 있으며, 실행 여부와 결과는 해당 PR의 Checks에서 확인합니다.

## 소개 영상 파일 만들기

```sh
node scripts/intro-video.mjs stack-intro.mp4
```

앱을 처음 열 때 나오는 소개 영상을 같은 코드로 1080×1920 MP4로 저장합니다. Playwright와 ffmpeg가 필요합니다. 소리는 없습니다.

## 검증

```sh
npm run check
npm test
npm run test:browser
```

브라우저 검사는 3001번 앱 서버와 Playwright/Chromium, 실제 출력 검증에는 ffmpeg/ffprobe가 필요합니다. Chromium이 없는 개발 환경에서는 `npx playwright install chromium`을 실행합니다. 다른 Chrome 설치를 쓸 때는 `CHROMIUM_PATH`를 지정할 수 있습니다. 단일 파일 전달 검사는 루트 폴더를 3000번으로 제공하고 `npm run test:portable`을 실행합니다.

## iOS

```sh
npm run ios
```

Mac/Xcode가 필요합니다. 웹/PWA의 Chromium 검증과 iPhone 실기 검증은 다릅니다. 현재 iOS는 프로젝트 생성·웹 동기화·공유 플러그인 연결까지 준비했으며, Xcode 빌드·서명·실제 iPhone 실행·App Store 심사는 미검증입니다.

## 기술과 자산

HTML/CSS/JavaScript + Canvas + IndexedDB, esbuild, exifr, mp4-muxer, Capacitor 9를 사용합니다. 시제품 파일은 `prototype/`에 보존했습니다. 현재 앱 진입점은 `src/index.html`, 상태·동작은 `src/app.js`, 화면은 `src/screens.js`, 캔버스와 손동작은 `src/stage.js`, 템플릿 고르기는 `src/home.js`, 사진 고르기는 `src/picker.js`, 스프링 움직임은 `src/motion.js`, 소개 영상은 `src/story.js`입니다.

UI UX Pro Max의 터치·움직임·접근성 가이드를 참고하고 사용자 레퍼런스에 맞춰 조정했습니다. [스킬 출처](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill). 첫 소개 이야기와 사용법의 그림 12장(`assets/story-sheet.webp`)은 사진을 쓰지 않고 `scripts/art/cartoon.js` 코드로 그렸습니다. 선과 색의 결은 운영자의 다른 앱 Still의 카툰을 따랐고, `node scripts/cartoon-sheet.mjs`로 다시 만들 수 있습니다. 템플릿 미리보기의 예시 사진 12장(커플 4, 혼자 8)은 AI로 만든 인물 이미지이며 실존 인물이 아닙니다. 커플 4장과 단추 스웨터 4장은 원본 파일의 생성 표시로 확인했고, 지퍼 스웨터 4장은 원본에 표시가 없어 운영자가 AI로 만든 이미지임을 확인했습니다(2026-12-30). 커플 사진의 의류 로고는 지웠습니다. 글꼴 15종은 `src/fonts.js`에 목록이 있으며, Yellowtail만 Apache License 2.0이고 나머지는 SIL OFL입니다. 글꼴과 출력 라이브러리 라이선스를 배포본에 포함했습니다. 글꼴 파일과 귀여운 스티커 그림(`src/decorArt.js`)은 소유자의 허락을 받아 Lookback에서 가져왔고, 그 밖의 코드·브랜드·사용자 데이터는 가져오지 않았습니다.
