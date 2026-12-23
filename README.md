# Stack

사진을 고르면, 즉석사진 감성의 영상이 완성되는 모바일 우선 앱입니다. 승인한 차콜 UI에 실제 사진 편집·PNG/MP4 출력·기기 내부 보관·PWA 오프라인 기능을 연결했습니다. 회원가입·광고·추적·사진 서버 전송이 없습니다.

- [구현 범위와 구조](docs/APP_V1.md)
- [검증 기록](docs/VERIFICATION.md)
- [iPhone에서 빌드하기](docs/IOS_APP.md)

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

원격 저장소와 배포 도메인은 지정되지 않아 GitHub 푸시·PR·공개 배포는 실행하지 않았습니다. 로컬 브랜치 `feat/stack-app-v1`에서 작업했습니다. GitHub Actions에는 단위 검사와 빌드 워크플로를 준비했으며 원격 실행 결과를 통과로 주장하지 않습니다.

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

HTML/CSS/JavaScript + Canvas + IndexedDB, esbuild, exifr, mp4-muxer, Capacitor 9를 사용합니다. 시제품 파일은 `prototype/`에 보존했습니다. 현재 앱 진입점은 `src/index.html`, UI는 `src/app.js`입니다.

UI UX Pro Max의 다크 톤·터치·접근성 가이드를 참고하고 사용자 레퍼런스에 맞춰 조정했습니다. [스킬 출처](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill). 예시 사진은 생성 이미지이며, 한글·영문 손글씨는 SIL OFL의 Nanum Pen Script를 사용합니다. 글꼴과 출력 라이브러리 라이선스를 배포본에 포함했습니다. 참고 앱 Lookback의 파일·브랜드·사용자 데이터를 복사하지 않았습니다.
