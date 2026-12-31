#!/usr/bin/env bash
# GitHub Pages에 올릴 정적 파일만 dest 디렉터리로 모은다.
#
# 사용법:
#   scripts/assemble-pages.sh <dest-dir> [--with-site-out] [--root <repo-root>]
#
# --with-site-out 이 있으면 site/out(별자리 페이지 새 빌드)을 먼저 넣고,
# 루트의 메인 인덱스·데이터·옛 _next 청크를 합친다. (인덱스 페이지 소스는
# 아직 site/에 없어서 루트 빌드 결과물을 그대로 쓴다.)
# 없으면 이미 커밋된 루트 결과물만 복사한다. 매일 데이터 갱신 배포가 이 경로다.
#
# site/, scripts/, .github/, .git 은 배포물에 넣지 않는다.

set -euo pipefail

usage() {
  echo "Usage: $0 <dest-dir> [--with-site-out] [--root <repo-root>]" >&2
  exit 2
}

DEST=""
WITH_OUT=false
ROOT=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --with-site-out)
      WITH_OUT=true
      shift
      ;;
    --root)
      [[ $# -ge 2 ]] || usage
      ROOT="$2"
      shift 2
      ;;
    --help|-h)
      usage
      ;;
    *)
      if [[ -z "$DEST" ]]; then
        DEST="$1"
        shift
      else
        usage
      fi
      ;;
  esac
done

[[ -n "$DEST" ]] || usage

if [[ -z "$ROOT" ]]; then
  ROOT="$(cd "$(dirname "$0")/.." && pwd)"
else
  ROOT="$(cd "$ROOT" && pwd)"
fi

if [[ "$DEST" != /* ]]; then
  DEST="$(pwd)/$DEST"
fi

rm -rf "$DEST"
mkdir -p "$DEST"

copy_file() {
  local rel="$1"
  if [[ -e "$ROOT/$rel" ]]; then
    local dir
    dir="$(dirname "$rel")"
    mkdir -p "$DEST/$dir"
    cp -a "$ROOT/$rel" "$DEST/$rel"
  fi
}

copy_dir() {
  local rel="$1"
  if [[ -d "$ROOT/$rel" ]]; then
    mkdir -p "$DEST/$rel"
    cp -a "$ROOT/$rel"/. "$DEST/$rel"/
  fi
}

if $WITH_OUT; then
  if [[ ! -d "$ROOT/site/out/horoscope" ]]; then
    echo "error: $ROOT/site/out/horoscope 가 없습니다. 먼저 site 에서 npm run build 하세요." >&2
    exit 1
  fi
  cp -a "$ROOT/site/out"/. "$DEST"/
fi

# 루트 인덱스·데이터·이미지는 site/out 위에 덮어 써서, Next 기본 404/빈 인덱스가
# 메인 띠별 운세 페이지를 지우지 않게 한다. horoscope/ 는 새 빌드를 유지한다.
for f in index.html 404.html favicon.svg .nojekyll \
         folded-note.png fortune-cookie-open.png \
         fortune-index.json horoscope-editions.json \
         pins.js pins.css; do
  copy_file "$f"
done

for d in fortunes api 404 _not-found pins tarot-cards; do
  copy_dir "$d"
done

# 인덱스 페이지 JS/CSS는 루트 _next 청크에 있다. 새 별자리 청크와 해시가
# 달라서 같은 폴더에 합쳐도 겹치지 않는다.
copy_dir "_next"

if ! $WITH_OUT; then
  copy_dir "horoscope"
  copy_dir "tarot"
fi

missing=0
for need in index.html .nojekyll fortune-index.json horoscope-editions.json \
            api/v1/horoscope/editions.json horoscope/index.html tarot/index.html _next fortunes \
            pins.js pins.css pins/pin001.png tarot-cards; do
  if [[ ! -e "$DEST/$need" ]]; then
    echo "error: 배포물에 $need 가 없습니다." >&2
    missing=1
  fi
done

if [[ $missing -ne 0 ]]; then
  exit 1
fi

# 소스가 섞여 들어가면 안 된다.
for banned in site scripts .github .git; do
  if [[ -e "$DEST/$banned" ]]; then
    echo "error: 배포물에 $banned 가 포함되면 안 됩니다." >&2
    exit 1
  fi
done

echo "Assembled Pages artifact at $DEST"
