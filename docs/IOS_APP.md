# Stack iOS 앱 실행

현재 웹 앱은 브라우저에서 검증했고, iOS는 Capacitor 9 프로젝트 생성·동기화까지 확인했다. Xcode 빌드·서명·실제 iPhone 설치·OS 공유 검증은 아직 실행하지 않았다.

Mac과 Xcode, Node.js 24 이상이 필요하다.

```sh
npm ci
npm run ios
```

Xcode에서 `App` target의 Signing & Capabilities → Team을 본인 계정으로 설정하고, 실제 iPhone을 선택해 Run한다. 번들 식별자는 `app.stack.photos`이다. 충돌하거나 다른 식별자를 쓰려면 `capacitor.config.json`과 Xcode의 Bundle Identifier를 함께 바꾼다. 이 이름·식별자의 상표/스토어 등록 가능성은 확인하지 않았다.

웹 코드는 `dist/`, iOS 셸은 `ios/`다. 웹을 수정한 뒤 반드시 `npm run ios:sync`를 실행한다. 공유에는 Capacitor Filesystem 9와 Share 9를 사용한다. 임시 파일을 앱 캐시에 만든 뒤 OS 공유 시트를 연다. 사진첩에 직접 기록하거나 전체 사진첩을 스캔하는 PhotoKit 플러그인은 포함하지 않았다. 기본 파일 선택기로 사용자가 고른 사진을 가져와 날짜 메타데이터를 읽는다.

`PrivacyInfo.xcprivacy`에는 Filesystem 플러그인 문서가 요구하는 File Timestamp / C617.1 사용 사유를 넣고 Xcode 리소스에 연결했다. 실제 빌드 산출물에 들어가는지 확인하는 것은 Xcode 검증 단계다. 아이콘·실행 화면은 Stack으로 변경했다.

## 실기 확인 목록

- 첫 소개·건너뛰기·재실행과 안전 영역.
- JPG/PNG/HEIC 다중 선택, 촬영일 누락, iCloud 원본 다운로드 취소.
- 사진 이동·두 손가락 확대·취소/적용, 키보드 대안.
- MP4 지원 확인, 인코딩 취소·백그라운드 전환·메모리 압박.
- Filesystem 파일 생성, OS 공유 시트, 파일 앱·사진 앱에서 출력 확인.
- 앱 종료·재실행 후 보관함, 백업 공유·복원, 앱 삭제 전 백업 안내.
- VoiceOver·큰 글자·모션 줄이기.

App Store 공개 전 Apple Developer 계정, 서명, 실기 테스트, 운영자 연락처·지원/개인정보 URL, 스토어 이름 확인, 배포용 스크린샷과 심사가 별도로 필요하다. 지금 파일은 설치 완료된 IPA가 아니다.
