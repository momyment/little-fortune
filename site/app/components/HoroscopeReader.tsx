"use client";

import { useEffect, useMemo, useState } from "react";
import { ReaderTop } from "./ReaderTop";
import { HiddenCookie } from "./HiddenCookie";
import { SIGN_ICONS } from "../lib/signIcons";
import { formatKoreanDate, todayKst } from "../lib/dates";
import {
  horoscopeEditionsUrl,
  horoscopeOffairUrl,
  parseHoroscopeEditions,
  parseHoroscopeOffair,
} from "../lib/api";
import { withBasePath } from "../lib/basePath";
import { copyText } from "../lib/clipboard";
import type { HoroscopeEdition, HoroscopeEntry } from "../lib/types";

const MY_SIGN_KEY = "little-fortune-my-sign-v1";

const SIGNS = [
  "염소자리",
  "물병자리",
  "물고기자리",
  "양자리",
  "황소자리",
  "쌍둥이자리",
  "게자리",
  "사자자리",
  "처녀자리",
  "천칭자리",
  "전갈자리",
  "사수자리",
];
const CUSP_DAYS = [20, 19, 21, 20, 21, 22, 23, 23, 23, 23, 22, 22];
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function SignIcon({ sign }: { sign: string }) {
  const found = SIGN_ICONS[sign];
  if (!found) return null;
  const [path, tone] = found;
  return (
    <span className="sign-icon" data-tone={tone} aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <path d={path} />
      </svg>
    </span>
  );
}

interface RankPoint {
  date: string;
  rank: number;
}

function formatDeltaLabel(delta: number | null): {
  text: string;
  tone: "up" | "down" | "same";
} | null {
  if (delta === null) return null;
  if (delta > 0) return { text: `▲ ${delta}`, tone: "up" };
  if (delta < 0) return { text: `▼ ${Math.abs(delta)}`, tone: "down" };
  return { text: "—", tone: "same" };
}

function formatEntryShareText(
  date: string,
  entry: HoroscopeEntry,
  delta: number | null,
): string {
  const shortDate = `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
  const deltaPart =
    delta === null
      ? ""
      : delta > 0
        ? ` (▲${delta})`
        : delta < 0
          ? ` (▼${Math.abs(delta)})`
          : " (—)";
  const lines = [
    `[${shortDate} 별자리 운세] ${entry.sign} ${entry.rank}위${deltaPart}`,
    entry.summary,
  ];
  if (entry.lucky) {
    lines.push(`행운 아이템: ${entry.lucky}`);
  }
  return lines.join("\n");
}

function SignTrendCard({
  sign,
  selectedDate,
  allEditions,
}: {
  sign: string;
  selectedDate: string;
  allEditions: HoroscopeEdition[];
}) {
  const history = useMemo(() => {
    const points: RankPoint[] = [];
    const sorted = [...allEditions].sort((a, b) => a.date.localeCompare(b.date));
    for (const ed of sorted) {
      if (selectedDate && ed.date > selectedDate) continue;
      const found = ed.entries.find((e) => e.sign === sign);
      if (found) points.push({ date: ed.date, rank: found.rank });
    }
    return points;
  }, [allEditions, selectedDate, sign]);

  if (history.length === 0) return null;

  const recent = history.slice(-14);
  const total = history.length;
  const avg = (
    history.reduce((sum, p) => sum + p.rank, 0) / total
  ).toFixed(1);
  const best = Math.min(...history.map((p) => p.rank));
  const firstCount = history.filter((p) => p.rank === 1).length;
  const top3Count = history.filter((p) => p.rank <= 3).length;

  const width = 320;
  const height = 88;
  const padX = 14;
  const padY = 12;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const coords = recent.map((point, idx) => {
    const x =
      recent.length === 1
        ? width / 2
        : padX + (idx / (recent.length - 1)) * plotW;
    const y = padY + ((point.rank - 1) / 11) * plotH;
    return { ...point, x, y };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");

  return (
    <div className="horoscope-stats" aria-label={`${sign} 최근 순위 흐름과 통계`}>
      <div className="horoscope-stats-head">
        <div>
          <span className="stats-kicker">RECENT TREND</span>
          <h3>
            <SignIcon sign={sign} />
            {sign} 최근 흐름{" "}
            <small>(최근 {recent.length}회 / 누적 {total}회)</small>
          </h3>
        </div>
        <div className="stats-chips">
          <span>평균 {avg}위</span>
          <span>최고 {best}위</span>
          <span>1위 {firstCount}회</span>
          <span>TOP 3 {top3Count}회</span>
        </div>
      </div>
      <div className="stats-chart-wrap">
        <svg
          className="stats-chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${sign} 최근 ${recent.length}회 순위 그래프`}
        >
          <line x1={padX} y1={padY} x2={width - padX} y2={padY} className="chart-guide" />
          <line
            x1={padX}
            y1={padY + (2 / 11) * plotH}
            x2={width - padX}
            y2={padY + (2 / 11) * plotH}
            className="chart-guide chart-guide-top3"
          />
          <line
            x1={padX}
            y1={height - padY}
            x2={width - padX}
            y2={height - padY}
            className="chart-guide"
          />
          {coords.length > 1 && (
            <polyline fill="none" points={polyline} className="chart-line" />
          )}
          {coords.map((c) => {
            const isCurrent = c.date === selectedDate;
            const isTop3 = c.rank <= 3;
            return (
              <g key={c.date}>
                <title>{`${c.date}: ${c.rank}위`}</title>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isCurrent ? 5.5 : isTop3 ? 4 : 3.2}
                  className={
                    isCurrent
                      ? "chart-dot is-current"
                      : isTop3
                        ? "chart-dot is-top3"
                        : "chart-dot"
                  }
                />
              </g>
            );
          })}
        </svg>
        <div className="stats-axis">
          <span>1위</span>
          <span>{recent[0].date.slice(5)}</span>
          <span>{recent[recent.length - 1].date.slice(5)}</span>
          <span>12위</span>
        </div>
      </div>
    </div>
  );
}

/**
 * 별자리 운세 리더. 날짜와 회차는 빌드에 박지 않는다.
 * 첫 화면은 서버/클라이언트가 같은 "불러오는 중" 상태라 #418이 나지 않고,
 * 마운트 뒤에 오늘(KST)을 고르고 /api/v1/horoscope/editions.json 을 가져온다.
 */
export default function HoroscopeReader({ sourceUrl }: { sourceUrl: string }) {
  const [allEditions, setAllEditions] = useState<HoroscopeEdition[]>([]);
  const [offairDates, setOffairDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [signFilter, setSignFilter] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const month = Number(birthMonth);
  const day = Number(birthDay);
  const birthdayValid =
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= DAYS_IN_MONTH[month - 1];
  const dayOfWeek = date ? new Date(`${date}T00:00:00Z`).getUTCDay() : -1;
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const isOffair = Boolean(date && offairDates.includes(date));

  const sortedEditions = useMemo(
    () => [...allEditions].sort((a, b) => a.date.localeCompare(b.date)),
    [allEditions],
  );
  const editionIndex = sortedEditions.findIndex((entry) => entry.date === date);
  const edition = editionIndex >= 0 ? sortedEditions[editionIndex] : undefined;
  const prevEdition =
    editionIndex > 0 ? sortedEditions[editionIndex - 1] : undefined;
  const latestEdition =
    sortedEditions.length > 0
      ? sortedEditions[sortedEditions.length - 1]
      : undefined;

  const entries = edition?.entries.filter(
    (entry) => !signFilter || entry.sign === signFilter,
  );
  const ready = Boolean(date && today);

  function persistSignPref(
    nextSign: string,
    nextMonth: string = birthMonth,
    nextDay: string = birthDay,
  ) {
    try {
      localStorage.setItem(
        MY_SIGN_KEY,
        JSON.stringify({
          signFilter: nextSign,
          birthMonth: nextMonth,
          birthDay: nextDay,
        }),
      );
    } catch {}
  }

  async function refresh() {
    setLoading(true);
    setLoadError(false);
    try {
      const [edRes, offRes] = await Promise.all([
        fetch(horoscopeEditionsUrl(), { cache: "no-store" }),
        fetch(horoscopeOffairUrl(), { cache: "no-store" }).catch(() => null),
      ]);
      if (!edRes.ok) throw new Error("Refresh failed");
      setAllEditions(parseHoroscopeEditions(await edRes.json()));
      if (offRes && offRes.ok) {
        setOffairDates(parseHoroscopeOffair(await offRes.json()));
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(key: string, text: string) {
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? "" : prev));
    }, 2000);
  }

  useEffect(() => {
    const current = todayKst();
    setToday(current);
    setDate(current);
    try {
      const saved = JSON.parse(localStorage.getItem(MY_SIGN_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        if (typeof saved.signFilter === "string" && SIGNS.includes(saved.signFilter)) {
          setSignFilter(saved.signFilter);
        }
        if (typeof saved.birthMonth === "string") setBirthMonth(saved.birthMonth);
        if (typeof saved.birthDay === "string") setBirthDay(saved.birthDay);
      }
    } catch {}
    void refresh();
    // 마운트 때 한 번만. 오늘 날짜와 저장된 별자리는 여기서만 읽어 하이드레이션 불일치를 막는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getDelta(sign: string, rank: number): number | null {
    if (!prevEdition) return null;
    const prev = prevEdition.entries.find((e) => e.sign === sign);
    return prev ? prev.rank - rank : null;
  }

  return (
    <section className="reader">
      <ReaderTop
        date={date}
        today={today}
        loading={loading}
        onDateChange={setDate}
        onRefresh={refresh}
      />
      {loadError && (
        <p role="status" className="check-status">
          연결이 잠시 끊겼어요. 다시 확인해 주세요.
        </p>
      )}
      <form
        className="zodiac-form birthday-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (birthdayValid) {
            const picked =
              SIGNS[(month - Number(day < CUSP_DAYS[month - 1])) % SIGNS.length];
            setSignFilter(picked);
            persistSignPref(picked, birthMonth, birthDay);
          }
        }}
      >
        <label htmlFor="birth-month">생일로 내 별자리 보기</label>
        <div>
          <input
            id="birth-month"
            aria-label="태어난 월"
            inputMode="numeric"
            placeholder="월"
            maxLength={2}
            value={birthMonth}
            onChange={(event) =>
              setBirthMonth(event.target.value.replace(/\D/g, ""))
            }
          />
          <input
            aria-label="태어난 일"
            inputMode="numeric"
            placeholder="일"
            maxLength={2}
            value={birthDay}
            onChange={(event) =>
              setBirthDay(event.target.value.replace(/\D/g, ""))
            }
          />
          <button type="submit" disabled={!birthdayValid}>
            내 별자리 보기
          </button>
          {signFilter && (
            <button
              type="button"
              onClick={() => {
                setSignFilter("");
                persistSignPref("", birthMonth, birthDay);
              }}
            >
              전체 보기
            </button>
          )}
        </div>
        {signFilter && <small>{signFilter} 운세 (다음에도 기억해 둘게요)</small>}
      </form>
      <div className="sign-pills" role="group" aria-label="별자리 빠른 선택">
        {SIGNS.map((sign) => (
          <button
            key={sign}
            type="button"
            className={signFilter === sign ? "sign-pill active" : "sign-pill"}
            aria-pressed={signFilter === sign}
            onClick={() => {
              const next = signFilter === sign ? "" : sign;
              setSignFilter(next);
              persistSignPref(next);
            }}
          >
            {sign}
          </button>
        ))}
      </div>
      {signFilter && allEditions.length > 0 && (
        <SignTrendCard
          sign={signFilter}
          selectedDate={date}
          allEditions={allEditions}
        />
      )}
      <HiddenCookie piece="horoscope" />
      {!ready || (loading && !edition) ? (
        <div className="paper">
          <div className="empty">
            <span className="orb">☁</span>
            <h3>불러오는 중…</h3>
            <p>오늘의 별자리 운세를 확인하고 있어요.</p>
          </div>
        </div>
      ) : edition ? (
        <>
          <div className="horoscope-bar">
            <p className="check-status">한국어 번역</p>
            {!signFilter && (
              <button
                type="button"
                className="copy-btn"
                onClick={() => {
                  const top3 = edition.entries
                    .slice(0, 3)
                    .map((e) => `${e.rank}위 ${e.sign} — ${e.summary}`)
                    .join("\n");
                  const shortDate = `${Number(edition.date.slice(5, 7))}/${Number(edition.date.slice(8, 10))}`;
                  void handleCopy(
                    "top3",
                    `[${shortDate} 별자리 운세 TOP 3]\n${top3}`,
                  );
                }}
              >
                {copiedKey === "top3" ? "복사됨 ✓" : "TOP 3 복사"}
              </button>
            )}
          </div>
          <ol className="asahi-ranking">
            {entries?.map((entry) => {
              const delta = getDelta(entry.sign, entry.rank);
              const deltaBadge = formatDeltaLabel(delta);
              const copyId = `sign-${entry.sign}`;
              return (
                <li key={entry.sign}>
                  <div className="rank-col">
                    <span className="asahi-rank">{entry.rank}위</span>
                    {deltaBadge && (
                      <span
                        className={`rank-delta is-${deltaBadge.tone}`}
                        title="직전 방송 대비 순위 변동"
                      >
                        {deltaBadge.text}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="sign-row-head">
                      <h3 className="asahi-sign">
                        <SignIcon sign={entry.sign} />
                        {entry.sign}
                      </h3>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() =>
                          void handleCopy(
                            copyId,
                            formatEntryShareText(edition.date, entry, delta),
                          )
                        }
                      >
                        {copiedKey === copyId ? "복사됨 ✓" : "복사"}
                      </button>
                    </div>
                    <p>{entry.summary}</p>
                    {entry.lucky && (
                      <small>
                        행운 아이템 <span>{entry.lucky}</span>
                      </small>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <div className="paper">
          <div className="empty">
            <span className="orb">☁</span>
            <h3>
              {isWeekend
                ? "주말에는 별자리 운세도 잠시 쉬어가요"
                : isOffair
                  ? "오늘은 아사히 방송 휴방일이라 별자리 운세도 쉬어가요"
                  : "이 날짜에 게시된 한국어 별자리 운세가 없어요"}
            </h3>
            <p>
              {isWeekend
                ? "새로운 별자리 운세는 평일에 만나요."
                : isOffair
                  ? "연말연시·특집 편성 등으로 방송이 쉬는 날에는 별자리 운세가 올라오지 않아요."
                  : "번역이 올라오면 이곳에서 볼 수 있어요."}
            </p>
            <div className="offair-actions">
              {latestEdition && latestEdition.date !== date && (
                <button
                  type="button"
                  onClick={() => setDate(latestEdition.date)}
                >
                  최근 방송일 ({formatKoreanDate(latestEdition.date)}) 보기
                </button>
              )}
              {isOffair && (
                <a className="offair-link" href={withBasePath("/tarot/")}>
                  오늘의 타로 카드 뽑기 →
                </a>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="reader-foot">
        <span>✦ 아사히 별자리 운세</span>
        <a href={sourceUrl} target="_blank" rel="noreferrer">
          아사히 방송 원문 보기 ↗
        </a>
      </div>
    </section>
  );
}
