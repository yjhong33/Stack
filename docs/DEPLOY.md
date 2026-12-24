# 웹 앱 배포 안내

`Stack-web.zip`을 풀면 나오는 `index.html`과 `app.js`, `app.css`, `assets/`, `sw.js`, `manifest.webmanifest`를 같은 위치에 유지해 HTTPS 정적 호스팅으로 제공합니다. Cloudflare Pages는 `npm ci && npm run build`, 출력 디렉터리 `dist`를 사용합니다. 별도 사진 API·데이터베이스·서버 키는 필요하지 않습니다.

`_headers`는 Cloudflare Pages용 설정입니다. 다른 서비스에서는 보안/CSP·캐시 설정을 동일한 의미로 적용합니다. 서비스 워커는 같은 출처의 앱 파일만 캐시합니다. 사용자 사진은 IndexedDB에 별도로 저장됩니다. 앱 코드·스타일·사진/글꼴·아이콘 변경이 캐시 버전에 반영됩니다.

같은 주소에서 앱을 업데이트하면 기존 사진 저장소를 유지합니다. 주소를 바꾸면 다른 저장소가 되므로 먼저 JSON 백업 파일을 내려받고 새 주소에서 복원해야 합니다. 새 서비스 워커는 기존 창을 모두 닫고 다시 열 때 활성화됩니다. 앱 업데이트 후에도 새 버전이 보이지 않으면 모든 Stack 창을 닫았다 다시 엽니다. 사용자 데이터 삭제를 업데이트 방법으로 안내하지 않습니다.

현재 환경에는 개인 HTTP Preview 포트가 없습니다. 사용자용 미리보기 링크가 필요하면 Cloud 환경의 Edit Environment → HTTP Previews에 3001번을 추가하고 Apply to this chat을 선택합니다. 설정 후 실제 서비스 응답을 확인하고 도구가 제공하는 정확한 주소를 사용해야 합니다. Cloud 내부 localhost를 외부 링크로 안내하지 않습니다.

GitHub 저장소는 `yjhong33/Stack`이며 현재 앱 소스는 `feat/stack-app-v1` 브랜치입니다. 공개 웹 배포는 아직 실행하지 않았습니다. 배포 서비스가 정해지면 `dist/`를 사용합니다. App Store 제출은 별도 iOS 빌드·실기 검증 후 진행합니다.
