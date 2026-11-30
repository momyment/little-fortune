# little-fortune — 별자리 운세 페이지 소스 재구성

`momyment/little-fortune` 저장소에는 빌드 결과물만 있고 소스가 없어,
배포된 페이지(https://momyment.github.io/little-fortune/horoscope/)를
역공학해 Next.js 소스를 재구성한 프로젝트다.
디자인·기능은 일절 바꾸지 않았다. 대상은 별자리 운세 페이지와
공유 레이아웃/스타일이며, 메인 인덱스 페이지는 범위 밖이다.

## 스택

- Next.js 15.5.29 (App Router, `output: "export"`, `basePath: "/little-fortune"`, `trailingSlash: true`)
- React 19.3.0, TypeScript
- 빌드 결과물: `out/horoscope/index.html` 등 정적 파일

## 날짜 콘텐츠가 페이지에 들어가는 방식 (중요)

페이지가 날짜별 운세를 얻는 경로는 두 가지이며, 이 소스는 둘 다 원본 그대로 유지한다.

1. **빌드 시점에 정적 HTML에 박힌다 (주 경로).**
   `app/horoscope/page.tsx`(서버 컴포넌트)가 빌드할 때
   `horoscope-editions.json` 전체를 가져와 `HoroscopeReader`에 props로 넘긴다.
   초기 날짜, 7일 버튼, TODAY 배지, 순위 목록이 모두 빌드 시점 데이터로
   서버 렌더링된다. 그래서 데이터 커밋만으로는 배포된 페이지가 안 바뀌고
   **새 빌드 + 배포가 있어야** 새 날짜가 반영된다.
   빌드 시 데이터 URL은 `HOROSCOPE_DATA_URL` 환경 변수로 지정한다.
   기본값은 운영 사이트의 `https://momyment.github.io/little-fortune/horoscope-editions.json`.
   데이터 파일 자체는 이 소스 프로젝트에 두지 않는다.
2. **런타임에는 "↻ 다시 확인" 버튼만 다시 가져온다.**
   `HoroscopeReader`의 새로고침 버튼이 `fetch("/little-fortune/horoscope-editions.json", {cache:"no-store"})`로
   최신 데이터를 받아 state를 교체한다. 마운트 시 자동 fetch는 없다.
   실패 시 "연결이 잠시 끊겼어요. 다시 확인해 주세요."를 보여준다.

주말에는 해당 날짜 데이터가 없으므로
"주말에는 별자리 운세도 잠시 쉬어가요" / "새로운 별자리 운세는 평일에 만나요."가
나오고, 평일인데 데이터가 없으면
"이 날짜에 게시된 한국어 별자리 운세가 없어요"가 나온다.

## 로컬 빌드

```bash
cd site
npm install
npm run build        # out/ 에 정적 파일 생성
npx serve out        # 또는 python3 -m http.server --directory out
```

빌드 시점 데이터는 `HOROSCOPE_DATA_URL`로 바꿀 수 있다.
(검증할 때는 특정 날짜 스냅샷을 로컬 서버로 띄워 놓고 그 URL을 지정했다.)

## 자동 배포 (GitHub Actions)

워크플로 파일: `.github/workflows/deploy.yml`
(저장소 루트에 둔다. 소스 프로젝트는 저장소 루트의 `site/`에 있다고 가정한다.)

- `site/` 또는 배포 워크플로가 바뀐 main 푸시, 그리고 수동 실행(기본값)에서만
  Next.js를 다시 빌드한다. 운세 데이터만 바뀌면 재빌드하지 않는다.
  별자리 페이지는 런타임에 `/api/v1/horoscope/editions.json`을 가져온다.
- Daily fortune이 데이터를 커밋하면 `workflow_call`로 이 워크플로를 호출한다.
  (`GITHUB_TOKEN` 푸시는 다른 워크플로의 push 이벤트를 만들지 않는다.)
- 배포는 `concurrency.cancel-in-progress: false`로 줄 서서 순차 실행하고,
  아티팩트 업로드와 `deploy-pages`는 별도 job이다.
- 배포물 조립(`scripts/assemble-pages.sh`): 새 빌드(`site/out/`)만으로는
  별자리 페이지만 나오므로, 루트의 정적 파일(메인 인덱스 `index.html`,
  `fortunes/`, `api/`, 데이터 JSON, favicon, `.nojekyll`)과 구 빌드의
  `_next/`(인덱스 페이지의 JS/CSS 청크)를 합친다. `horoscope/`는 새
  빌드로 대체한다. 인덱스 페이지 소스가 아직 없어서, 인덱스와 그 청크는
  당분간 루트 빌드 결과물을 그대로 쓴다.

**머지 후 저장소 설정:**
이 워크플로를 한 번 성공시킨 다음, Pages → Build and deployment → Source를
**GitHub Actions**로 바꾼다. 바꾸지 않으면 라이브 주소는 계속 `main` 루트의
브랜치 배포를 보여 줄 수 있다. 워크플로가 이 설정을 스스로 바꾸지는 않는다.

## 프로젝트 구조

```
site/
  package.json / next.config.ts / tsconfig.json
  app/
    layout.tsx          # 루트 레이아웃: 헤더, main, 마무리 문구, 푸터
    globals.css         # 전역 스타일 (원본 CSS 그대로)
    cookie.css          # 포춘쿠키/쪽지 사냥 스타일 (원본 CSS 그대로)
    horoscope/page.tsx  # 서버 컴포넌트: 빌드 시 데이터 fetch + 페이지 조립
    components/
      HoroscopeReader.tsx  # 별자리 리더 (날짜 이동, 생일 필터, 순위, 새로고침)
      FortuneHeader.tsx    # 인트로 + 탭 내비게이션 + 포춘쿠키
      FortuneCookie.tsx    # 포춘쿠키 다이얼로그 (메시지 100개)
      CookieHunt.tsx       # 숨은 쪽지 사냥 (쪽지 3개, 노래 100곡)
      HiddenCookie.tsx     # 숨은 쪽지 조각
      ReaderTop.tsx        # TODAY/ARCHIVE 배지, 새로고침 버튼, 7일 날짜 버튼
    lib/
      basePath.ts dates.ts types.ts
      cookieMessages.ts   # 포춘쿠키 메시지 100개 (원본 그대로)
      songs.ts            # 오늘의 노래 100곡 (원본 그대로)
      signIcons.ts        # 12별자리 아이콘/톤
  public/
    fortune-cookie-open.png  # 루트 파일로의 심볼릭 링크 (원본과 바이트 동일)
    folded-note.png          # 루트 파일로의 심볼릭 링크 (원본과 바이트 동일)
  REPORT.md                  # 원본 페이지와의 검증 결과
```
워크플로 파일은 저장소 루트의 `.github/workflows/deploy.yml`에 둔다
(site/ 안이 아니다).

자세한 검증 결과는 `REPORT.md`를 본다.
