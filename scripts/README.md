# 매일 자동 수집

담당자 컴퓨터를 켜지 않아도, GitHub Actions가 매일 아침 운세를 수집해
이 레포에 커밋합니다.

## 어떻게 돌아가는지

| 수집 항목 | 출처 | 방식 |
|---|---|---|
| 띠별 운세 이미지 | 인스타그램 `@sinbi_saju` | 공개 임베드 페이지(`instagram.com/sinbi_saju/embed/`, 로그인 불필요)에서 오늘 날짜 캡션의 포스트를 찾아 `fortunes/YYYY-MM-DD.jpg`로 저장하고, shortcode를 `fortune-index.json`에 기록 |
| 별자리 운세 12개 | 아사히 방송(ABC, `おはよう朝日です`) 공식 JSON (`asahi.co.jp/data/ohaasa2020/horoscope.json`) | 순위·별자리·일본어 원문·행운 아이템을 읽어 한국어로 번역 후 `horoscope-editions.json`에 추가 |

정시 알람은 Cloudflare Worker가 매일 **06:35·08:35 KST**에 이 워크플로를
`workflow_dispatch`로 호출하는 방식입니다. 절차는
[cloudflare-clock.md](cloudflare-clock.md)에 있습니다. GitHub Actions
`schedule`(01:30·06:30·08:30 KST, `.github/workflows/daily-fortune.yml`)은
그 호출이 실패했을 때의 안전망이라 지우지 않습니다. 이 레포의 schedule은
요청보다 약 5시간 늦게 실행이 만들어집니다. 이미 수집된 날짜는
건너뛰므로 중복 커밋이 없습니다.

### 왜 빌드 없이 데이터만 커밋해도 되나요

이 레포에는 빌드된 결과물만 있고 Next.js 소스가 없습니다. 그래도 되는
이유는 두 페이지가 데이터를 빌드 타임이 아니라 **브라우저에서**
읽어오기 때문입니다.

- 띠별 운세 페이지: `fetch("/fortune-index.json", {cache: "no-store"})`
  후 `/fortunes/<날짜>.jpg` 로드. shortcode는 인스타그램 원문 링크에만 사용.
- 별자리 운세 페이지: `fetch("/horoscope-editions.json", {cache: "no-store"})`
  후 날짜로 해당 회차를 찾아 표시.

그래서 `fortune-index.json`, `horoscope-editions.json`,
`fortunes/*.jpg`만 갱신하면 사이트에 바로 반영되고
(`scripts/translate-cache.json`은 사이트에는 안 쓰이고 다음 수집용입니다),
`index.html`의 어제 날짜 같은 정적 HTML은 첫 화면용일 뿐 로드 직후
새 데이터로 바뀝니다. 데이터가 `main`에 커밋되면 GitHub Pages의 브랜치 배포(`main` 루트)가 자동으로 사이트에 올립니다.

## 수동 실행 / 다시 수집

Actions > Daily fortune > Run workflow에서:

- `date`: `YYYY-MM-DD` (KST). 비우면 오늘. 과거 날짜 재수집(백필)도 가능.
- `fortune_shortcode`: 인스타그램 자동 탐색이 막혔을 때 포스트
  shortcode를 직접 지정. `instagram.com/p/<shortcode>/` 주소의
  `<shortcode>` 부분입니다.
- `wait_minutes`: 오늘 운세가 아직 안 올라왔을 때 기다릴 시간(기본 105분).
  이미 올라온 띠별 운세 등은 기다리기 전에 먼저 커밋·반영됩니다.

로컬에서도 바로 실행할 수 있습니다 (Python 3.11+, 의존성 없음).

```bash
python3 scripts/scrape_daily.py --date 2026-11-24 --wait-minutes 0
python3 scripts/scrape_daily.py --date 2026-11-24 --fortune-shortcode DgFpujpjEQE
```

이미 수집된 날짜는 다시 실행해도 아무것도 바꾸지 않습니다.

## 공개 API (api/v1)

별자리 페이지는 빌드에 날짜를 박지 않고, 브라우저에서 아래 JSON을 읽어 그립니다.

- `/api/v1/horoscope/editions.json` — 전체 회차 목록
- `/api/v1/horoscope/YYYY-MM-DD.json` — 하루 회차
- `/api/v1/fortunes/index.json` — 띠별 운세 이미지 인덱스

`scripts/scrape_daily.py`가 수집할 때마다 이 파일들을 다시 씁니다.
이미 있는 `horoscope-editions.json` / `fortune-index.json`에서도
`python3 scripts/write_api.py`로 한꺼번에 만들 수 있습니다.
데이터만 바뀌면 사이트를 다시 빌드할 필요는 없습니다.

## 별자리 번역 방식과 한계

아사히 원문은 일본어이고, 매일 문장이 새로 쓰입니다. 기존 12개 회차를
대조해 보니 문장·행운 아이템이 거의 반복되지 않아(144개 중 문장 중복 0개),
사전만으로는 번역이 안 됩니다. 그래서 지금은 키 없이 쓸 수 있는
Google Translate를 씁니다.

- **요약 문장**: 일어 → 한국어로 바로 번역합니다. 예전에는 영어를 한 번
  거쳐서 요청이 두 배였고, 무료 번역 API가 429로 막히거나 수집이 오래
  걸리는 일이 있었습니다. 직역이 어색할 수 있으니, 그런 날은
  `ja_summary` 원문을 보고 `summary`만 고치면 됩니다.
- **행운 아이템**: `scripts/glossary.json`을 먼저 봅니다. 기존 12개
  회차의 사람 번역을 일본어 원문과 대조해 만든 114개(색상·음식·물건)
  항목입니다. 없는 항목은 일어 → 한국어 직역으로 처리합니다.
- **번역 캐시**: 한 번 번역한 문장·단어는 `scripts/translate-cache.json`에
  남겨 두고, 다음 실행에서 다시 요청하지 않습니다. 같은 날 재실행이나
  반복되는 행운 아이템(예: 白菜)에 특히 도움이 됩니다.
- **429 처리**: Google이 Too Many Requests로 막으면 Retry-After를 존중하고
  지수 백오프(+지터)로 재시도합니다. 그래도 안 되면 키 없이 쓸 수 있는
  MyMemory로 넘어가고, 번역 실패는 프로세스를 바로 종료하지 않고
  대기 루프에서 다시 시도합니다. 호출 사이에는 짧은 간격을 둡니다.
- **원문 보존**: 각 항목에 `ja_summary` / `ja_lucky`로 일본어 원문을
  함께 저장합니다. 번역이 어색하면 원문을 보고 사람이 고칠 수 있고,
  나중에 번역 방식을 바꿀 때도 원본이 남아 있습니다.

번역 품질을 올리고 싶으면 `scripts/scrape_daily.py`의
`translate_summary()` / `google_translate()` 부분만 바꾸면 됩니다
(예: DeepL·파파고 API 키를 레포 시크릿에 넣고 호출하도록 교체).

## 주말·휴방일 처리

- 띠별 운세(인스타그램): 토·일·공휴일에도 올라오므로 매일 수집합니다.
- 별자리 운세(아사히): 월~금 아침 방송(05:00~08:00)만 있어 토·일 및
  연말연시 등 평일 휴방일에는 회차가 없습니다. 09:00 KST 이후(또는
  대기 종료 후)에도 아사히 JSON이 오류 없이 직전 방송일(`<= 10일`)에
  머물러 있으면 휴방일로 간주해 대기·실패 처리하지 않고 종료합니다.
  (단, 이후 백업 실행이 한 번씩은 재확인하므로 늦게 올라와도 수집됩니다.)

## 실패하면

워크플로는 수집이 끝나지 않으면 실패로 표시됩니다(담당자에게 Actions
실패 메일이 갑니다). 로그에서 어느 쪽이 문제인지 확인하세요.

- **인스타그램 임베드 페이지가 막힌 경우**: 인스타그램이 데이터센터 IP를
  막을 수 있습니다. 그날은 수동 실행에서 `fortune_shortcode`를
  지정해 다시 돌리면 됩니다.
- **아사히 JSON이 아직 안 올라온 경우**: 같은 날의 다음 스케줄 실행이
  다시 시도합니다. 그래도 안 되면 수동 실행으로 날짜를 지정해 다시 돌리세요.
- **번역이 429로 막힌 경우**: 같은 날 수동 재실행해도 이미 모은 띠별
  이미지와 번역 캐시는 다시 쓰지 않습니다. 잠시 기다렸다가 다시 돌리면
  별자리만 이어서 채웁니다.
- **부분 수집**: 한쪽만 성공해도 성공한 쪽은 커밋됩니다. 나머지는
  다음 실행이 채웁니다. (일부러 그렇게 두었습니다.)

## 머지 후 체크리스트

1. 레포 Settings > Actions > General > Workflow permissions에서
   **Read and write permissions**가 켜져 있는지 확인하세요.
   (꺼져 있으면 봇이 커밋을 못 합니다. 워크플로 파일의
   `permissions: contents: write`는 이 설정을 넘지 못합니다.)
2. 머지 다음 날 아침, `fortunes/<날짜>.jpg` 커밋이 생겼는지 한 번만
   확인하면 됩니다. 이후로는 컴퓨터를 켜지 않아도 됩니다.
3. 번역이 어색한 날이 있으면 `horoscope-editions.json`에서 해당 날짜의
   `summary`만 직접 고쳐 커밋하면 됩니다. `ja_summary`가 원문입니다.
4. 사이트 배포는 Settings > Pages > Source가 브랜치 배포(`main`, `/ (root)`)입니다.
   데이터 커밋이 푸시되면 내장 `pages-build-deployment`가 올립니다.
   `deploy.yml`은 `site/` 소스가 바뀔 때 별자리 페이지를 다시 빌드해
   커밋만 하고, 직접 배포하지는 않습니다. (예전처럼 `deploy-pages`로도
   배포하면 브랜치 배포와 겹쳐 실패합니다.)
