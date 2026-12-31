#!/usr/bin/env bash
# Stage, commit, and push newly collected fortune/horoscope data if any.
set -euo pipefail

DATE_KST="${1:-$(TZ=Asia/Seoul date +%F)}"

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

git add fortune-index.json horoscope-editions.json horoscope-offair.json fortunes/ scripts/translate-cache.json api/

if git diff --cached --quiet; then
  echo "No new data to commit."
  exit 0
fi

git commit -m "Daily fortune: ${DATE_KST}" -m "Collected by scripts/scrape_daily.py (scheduled run)."

# A second run may have been queued on an older SHA. Rebase
# onto the latest main before pushing so we do not reject.
i=0
until git pull --rebase origin main && git push origin HEAD:main; do
  i=$((i + 1))
  if [ "$i" -ge 3 ]; then
    echo "::error::commit push failed after rebase retries"
    exit 1
  fi
  echo "push rejected, retrying rebase ($i/3)..."
  sleep 5
done
