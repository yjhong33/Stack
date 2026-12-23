# Stack

차콜 톤의 사진→즉석사진 영상 앱 디자인 시제품. 독립 앱으로 제작했으며 Lookback 참고 저장소는 수정하지 않았다.

## 보기

- `Stack-prototype.html`을 다운로드한 뒤 Chrome·Edge·Safari 등 브라우저에서 연다. 모든 디자인·사진·코드를 포함한 단일 파일이다.
- 첫 화면은 전체 14개 화면 구성도다. **직접 사용하기**로 전환하거나 각 화면의 **이 화면 사용하기**를 누른다.
- 와이어프레임 버튼은 사진과 질감을 걷어내 정보 구조를 보여준다.
- 개인 사진은 로컬에서만 읽는다. file://에서는 브라우저별 저장소·공유 동작이 다를 수 있다.

## 개발

정적 HTML / CSS / JavaScript + Canvas + IndexedDB. 시제품의 수정·전달을 간단하게 하기 위해 런타임 의존성을 두지 않았다. 향후 동일 렌더러·도메인 로직을 Capacitor 셸에 연결할 수 있다.

```
npm run dev
npm run check
npm test
```

테스트는 Playwright 및 Chromium이 설치된 개발 환경을 사용한다. 서버는 3000번에서 실행한다. `#overview`는 전체 화면 구성도, `#home`은 클릭형 앱이다. 브라우저 모듈 방식의 웹 버전과 단일 HTML 배포판이 같은 소스로 생성된다.

## 전달 파일

- `review/stack-full-flow.png`: 전체 화면 구성도
- `review/stack-interactive-desktop.png`: 클릭형 앱의 실제 캡처
- `review/stack-editor-390.png`: 모바일 편집 화면
- `docs/DESIGN.md`: 정보 구조·디자인 토큰·스킬 적용·기능 경계
- `docs/VERIFICATION.md`: 실행한 검증과 미검증

[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)를 워크스페이스에 내려받아 적용했다. 네이밍 Stack은 잠정 제품명이다. 예시 사진은 이번 작업에서 생성했으며 다운로드된 사용자 사진이나 기존 Lookback 자산을 포함하지 않는다.
