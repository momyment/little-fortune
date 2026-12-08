# Cloudflare Cron으로 Daily fortune 깨우기

Worker는 운세를 수집하지 않습니다. 한국 시간 06:35와 08:35에 GitHub Actions의 `workflow_dispatch`만 호출합니다. 수집, 커밋, Pages 배포는 지금처럼 `.github/workflows/daily-fortune.yml`이 합니다.

GitHub `schedule`은 이 레포에서 요청보다 약 5시간, 길면 12시간 뒤에 실행을 만듭니다. 시각을 앞당겨도 지연 폭이 날마다 달라 아침에 맞지 않습니다. `workflow_dispatch`는 그 대기열을 타지 않아 호출 직후 시작합니다. 워커를 띄우기 전에는 기존 `schedule`(01:30·06:30·08:30 KST)이 유일한 알람이므로 지우지 않습니다. 워커를 켠 뒤에도 안전망으로 남겨 둡니다. 이미 수집된 날짜는 `scripts/scrape_daily.py`가 건너뛰므로 같은 날 두 경로가 겹쳐도 데이터가 두 번 커밋되지 않습니다.

## 시각

인스타그램 `@sinbi_saju`는 00:00 KST, 아사히 JSON은 아침 방송 이후에 올라옵니다. 06:35면 둘 다 있는 날이 많고, 없으면 워크플로의 기본 대기(120분)가 이어서 확인합니다. 08:35는 06:35에 아직 없던 자료를 받는 백업입니다.

Cloudflare Cron은 UTC만 사용합니다. 한국은 서머타임이 없어서 아래 식은 그대로 둡니다.

| 의미 | KST | cron (UTC) |
|---|---|---|
| 본 실행 | 06:35 | `35 21 * * *` |
| 백업 | 08:35 | `35 23 * * *` |

새 cron이 모든 데이터센터에 반영되기까지 최대 15분 걸립니다.

## GitHub 토큰

이 저장소에서 워크플로를 실행할 수 있는 계정으로 만듭니다. 읽기만 되는 계정은 호출이 403으로 끝납니다.

Fine-grained personal access token:

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Resource owner는 `momyment`, repository access는 **Only select repositories** → `little-fortune`.
3. Repository permissions에서 **Actions**만 **Read and write**. 나머지는 No access.
4. 만료일을 정합니다. 만료 전에 시크릿만 교체하면 워커 코드는 그대로입니다.

조직 정책 때문에 fine-grained token을 만들 수 없으면 classic token을 만들고 scope는 `workflow`만 줍니다. 다른 scope는 넣지 않습니다.

토큰은 이 레포, 워커 소스, 채팅에 넣지 않습니다. 아래 시크릿 명령으로만 등록합니다.

## 워커

이 레포 밖에 빈 디렉터리를 만들고 파일 두 개만 둡니다.

`wrangler.toml`

```toml
name = "little-fortune-clock"
main = "src/index.js"
compatibility_date = "2026-12-08"

[triggers]
crons = ["35 21 * * *", "35 23 * * *"]
```

`src/index.js`

```js
export default {
  async scheduled(controller, env, ctx) {
    const res = await fetch(
      "https://api.github.com/repos/momyment/little-fortune/actions/workflows/daily-fortune.yml/dispatches",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "little-fortune-clock",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({ ref: "main" }),
      }
    );
    if (res.status !== 204) {
      const text = await res.text();
      throw new Error(
        `dispatch failed ${res.status} cron=${controller.cron}: ${text}`
      );
    }
  },
};
```

`inputs`는 보내지 않습니다. 비어 있으면 워크플로가 오늘(KST)을 수집하고, 자료가 없을 때 120분까지 기다립니다. 워커 안에서 스크랩하거나 기다리게 만들지 않습니다. 무료 플랜의 CPU 시간은 이 호출 한 번에는 충분하고, 수집 대기 시간에는 부족합니다.

Cron을 대시보드에만 추가하면 다음 `wrangler deploy`가 설정 파일 내용으로 덮어씁니다. 시각은 `wrangler.toml`의 `crons`에만 둡니다.

## 배포

```bash
npx wrangler login
npx wrangler secret put GITHUB_TOKEN
npx wrangler deploy
```

`secret put`은 토큰을 프롬프트로 받습니다. 명령어 인자에 붙이지 않습니다.

## 배포 전에 토큰만 확인

이미 오늘 자료가 있으면 워크플로는 곧 성공으로 끝나고 새 커밋을 만들지 않습니다. 없는 날이면 실제 수집이 시작됩니다.

```bash
curl -sS -o /tmp/dispatch-body.txt -w "%{http_code}\n" -X POST \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -H "User-Agent: little-fortune-clock" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  https://api.github.com/repos/momyment/little-fortune/actions/workflows/daily-fortune.yml/dispatches \
  -d '{"ref":"main"}'
```

`204`이면 토큰과 주소가 맞습니다. 1분 안에 [Actions](https://github.com/momyment/little-fortune/actions)의 Daily fortune에 `workflow_dispatch` 실행이 보여야 합니다.

| 응답 | 의미 |
|---|---|
| 204 | 호출 성공 |
| 401 | 토큰이 없거나 형식이 아님. `Bearer` 뒤를 확인 |
| 403 | 계정에 이 레포의 Actions 쓰기 권한이 없음 |
| 404 | 워크플로 파일명 또는 `ref`가 틀림. 파일은 `daily-fortune.yml`, ref는 `main` |

로컬 워커를 먼저 보려면 `.dev.vars`에 `GITHUB_TOKEN=...`을 넣고 `npx wrangler dev`를 실행한 뒤 아래를 호출합니다. `.dev.vars`는 커밋하지 않습니다. 이 호출도 실제 배포와 같이 GitHub 실행을 만듭니다.

```bash
curl "http://localhost:8787/cdn-cgi/local/scheduled?cron=35+21+*+*+*&format=json"
```

`"outcome": "ok"`이면 핸들러가 204를 받은 것입니다.

## 켠 뒤 확인

1. Cloudflare 대시보드 → Workers & Pages → `little-fortune-clock` → Settings → Trigger Events. cron 두 개(`35 21 * * *`, `35 23 * * *`)가 있는지 봅니다.
2. 다음 날 06:35 KST 직후 Actions에 `workflow_dispatch`가 생기는지 봅니다. `schedule` 실행은 오후에 따로 생겨도 정상입니다.
3. 워커 로그에 `dispatch failed`가 있으면 시크릿과 응답 코드를 위 표로 확인합니다.

워커가 죽은 날은 GitHub `schedule`이 늦게라도 한 번은 수집합니다. 둘 다 실패한 날만 Actions에서 **Run workflow**로 날짜를 지정해 다시 돌리면 됩니다.
