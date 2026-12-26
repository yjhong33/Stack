#!/bin/bash
# Run from the source folder even when opened from Finder.
set -e
cd "$(dirname "$0")"
trap 'result=$?; if [ "$result" -ne 0 ]; then printf "\n준비 중 오류가 발생했습니다. 위 오류 메시지를 확인해 주세요.\n"; read -r -p "Enter를 누르면 닫습니다. " answer; fi' EXIT
if ! command -v node >/dev/null 2>&1; then
  printf 'Node.js 24 이상을 https://nodejs.org 에서 설치한 뒤 다시 실행해 주세요.\n'
  exit 1
fi
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)'; then
  printf 'Node.js 24 이상이 필요합니다. 현재 버전: '
  node --version
  exit 1
fi
if ! xcodebuild -version; then
  printf '\nXcode를 설치하고 한 번 실행해 초기 설정을 완료해 주세요.\n'
  exit 1
fi
if [ ! -f package.json ] || [ ! -f package-lock.json ]; then
  printf '소스가 완전히 압축 해제되지 않았습니다. 원본 ZIP을 다시 풀어 주세요.\n'
  exit 1
fi
npm ci
npm run ios
printf '\nXcode에서 App → Signing & Capabilities → Team을 선택하세요.\n실행 기기를 선택한 뒤 ▶를 누르면 됩니다.\n'
