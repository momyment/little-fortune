"use client";

import { useEffect, useRef, useState } from "react";
import { MAJOR_ARCANA, type TarotCard } from "../lib/tarotDeck";
import { formatKoreanDate, todayKst } from "../lib/dates";
import { copyText } from "../lib/clipboard";
import { TarotCardBackArt, TarotCardFrontArt } from "./TarotArt";

const TAROT_DAILY_KEY = "little-fortune-tarot-v1";
const FAN_COUNT = 7;

type Stage = "idle" | "shuffling" | "spread" | "revealing" | "revealed";

interface DrawnReading {
  date: string;
  cardId: number;
  reversed: boolean;
  isDailyFirst: boolean;
}

const SPARKLES = [
  { x: "-132px", y: "-136px", delay: "120ms", size: "15px", char: "✦" },
  { x: "136px", y: "-126px", delay: "160ms", size: "13px", char: "✧" },
  { x: "-148px", y: "-18px", delay: "200ms", size: "11px", char: "⋆" },
  { x: "150px", y: "-10px", delay: "140ms", size: "16px", char: "✦" },
  { x: "-122px", y: "118px", delay: "230ms", size: "13px", char: "✧" },
  { x: "124px", y: "124px", delay: "190ms", size: "14px", char: "✦" },
  { x: "-46px", y: "-174px", delay: "150ms", size: "12px", char: "✧" },
  { x: "52px", y: "-176px", delay: "210ms", size: "15px", char: "✦" },
  { x: "-58px", y: "174px", delay: "240ms", size: "12px", char: "⋆" },
  { x: "62px", y: "172px", delay: "170ms", size: "13px", char: "✧" },
];

function drawRandomReading(date: string, isDailyFirst: boolean): DrawnReading {
  const cardId = Math.floor(Math.random() * MAJOR_ARCANA.length);
  const reversed = Math.random() < 0.28;
  return { date, cardId, reversed, isDailyFirst };
}

function formatTarotShareText(card: TarotCard, reading: DrawnReading): string {
  const shortDate = `${Number(reading.date.slice(5, 7))}/${Number(reading.date.slice(8, 10))}`;
  const dir = reading.reversed ? "역방향" : "정방향";
  const summary = reading.reversed ? card.reversedSummary : card.uprightSummary;
  const keywords = (reading.reversed ? card.reversedKeywords : card.uprightKeywords).join(" · ");
  return [
    `[${shortDate} 오늘의 타로] ${card.numeral}. ${card.nameKo} (${dir})`,
    `키워드: ${keywords}`,
    summary,
    `럭키 포인트: ${card.luckyTouch}`,
  ].join("\n");
}

export default function TarotReader() {
  const [today, setToday] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [reading, setReading] = useState<DrawnReading | null>(null);
  const [chosenFanIndex, setChosenFanIndex] = useState<number | null>(null);
  const [hasDailyDrawn, setHasDailyDrawn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 35 });

  const timersRef = useRef<number[]>([]);

  function clearTimers() {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }

  useEffect(() => {
    const current = todayKst();
    setToday(current);
    try {
      const saved = JSON.parse(localStorage.getItem(TAROT_DAILY_KEY) ?? "null");
      if (
        saved &&
        saved.date === current &&
        typeof saved.cardId === "number" &&
        MAJOR_ARCANA[saved.cardId]
      ) {
        setReading({
          date: current,
          cardId: saved.cardId,
          reversed: Boolean(saved.reversed),
          isDailyFirst: true,
        });
        setHasDailyDrawn(true);
        setStage("revealed");
      }
    } catch {}
    return () => clearTimers();
  }, []);

  function persistDailyIfNeeded(next: DrawnReading) {
    if (!next.isDailyFirst) return;
    try {
      localStorage.setItem(TAROT_DAILY_KEY, JSON.stringify(next));
      setHasDailyDrawn(true);
    } catch {}
  }

  function startShuffle() {
    clearTimers();
    setChosenFanIndex(null);
    setCopied(false);
    setTilt({ rx: 0, ry: 0, mx: 50, my: 35 });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStage("spread");
      return;
    }
    setStage("shuffling");
    const t = window.setTimeout(() => {
      setStage("spread");
    }, 1220);
    timersRef.current.push(t);
  }

  function pickCard(fanIdx: number) {
    if (stage !== "spread") return;
    clearTimers();
    setChosenFanIndex(fanIdx);
    const currentDate = today || todayKst();
    const next = drawRandomReading(currentDate, !hasDailyDrawn);
    setReading(next);
    persistDailyIfNeeded(next);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStage("revealed");
      return;
    }
    setStage("revealing");
    const t = window.setTimeout(() => {
      setStage("revealed");
    }, 460);
    timersRef.current.push(t);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (stage !== "revealed") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      mx: Math.round(px * 100),
      my: Math.round(py * 100),
    });
  }

  function resetTilt() {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 35 });
  }

  const card = reading ? MAJOR_ARCANA[reading.cardId] : null;
  const keywords = card
    ? reading?.reversed
      ? card.reversedKeywords
      : card.uprightKeywords
    : [];
  const summary = card
    ? reading?.reversed
      ? card.reversedSummary
      : card.uprightSummary
    : "";

  return (
    <section className="reader">
      <div className="reader-top">
        <div>
          <span className="badge">DAILY TAROT</span>
          <h2>{today ? formatKoreanDate(today) : "오늘의 타로"}</h2>
        </div>
        <button
          type="button"
          className="refresh"
          onClick={startShuffle}
          disabled={stage === "shuffling" || stage === "revealing"}
        >
          {stage === "shuffling"
            ? "섞는 중…"
            : stage === "revealed"
              ? "↻ 다시 뽑기"
              : "✦ 카드 섞기"}
        </button>
      </div>

      <div className="tarot-stage" style={{ marginTop: "20px" }}>
        <div className="tarot-ambient" aria-hidden="true" />

        {(stage === "idle" || stage === "shuffling") && (
          <>
            <div className="tarot-prompt">
              <h3>
                {stage === "shuffling"
                  ? "카드를 정성껏 섞고 있어요"
                  : "마음을 가라앉히고 카드를 섞어보세요"}
              </h3>
              <p>
                {stage === "shuffling"
                  ? "잠시 후 펼쳐지는 7장 중 끌리는 카드 1장을 고르면 됩니다."
                  : "메이저 아르카나 22장이 오늘 나에게 필요한 한 마디를 들려줍니다."}
              </p>
            </div>
            <div
              className={
                stage === "shuffling"
                  ? "tarot-deck-wrap is-shuffling"
                  : "tarot-deck-wrap"
              }
            >
              {[0, 1, 2, 3, 4, 5].map((layer) => (
                <div key={layer} className="tarot-deck-card" data-layer={layer}>
                  <TarotCardBackArt />
                </div>
              ))}
              {stage === "idle" && (
                <button
                  type="button"
                  className="tarot-deck-btn"
                  aria-label="타로 카드 섞고 펼치기"
                  onClick={startShuffle}
                />
              )}
            </div>
            <div className="tarot-actions">
              <button
                type="button"
                className="tarot-primary-btn"
                disabled={stage === "shuffling"}
                onClick={startShuffle}
              >
                {stage === "shuffling" ? "셔플 중…" : "카드 섞고 1장 뽑기"}
              </button>
            </div>
          </>
        )}

        {(stage === "spread" || stage === "revealing") && (
          <>
            <div className="tarot-prompt">
              <h3>
                {stage === "revealing"
                  ? "선택한 카드를 뒤집고 있어요…"
                  : "눈길이 머무는 카드 한 장을 골라주세요"}
              </h3>
              <p>7장의 카드 중 직감이 이끄는 카드를 터치하면 오늘의 메시지가 열립니다.</p>
            </div>
            <div
              className={
                stage === "revealing" ? "tarot-fan is-picking" : "tarot-fan"
              }
              role="group"
              aria-label="타로 카드 선택"
            >
              {Array.from({ length: FAN_COUNT }, (_, idx) => {
                const mid = (FAN_COUNT - 1) / 2;
                const offset = idx - mid;
                const angle = offset * 7;
                const ty = Math.abs(offset) * Math.abs(offset) * 3.8;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={
                      chosenFanIndex === idx
                        ? "tarot-fan-card is-chosen"
                        : "tarot-fan-card"
                    }
                    aria-label={`${idx + 1}번째 타로 카드 뽑기`}
                    style={
                      {
                        "--fan-i": idx,
                        "--fan-offset": offset,
                        "--fan-angle": `${angle}deg`,
                        "--fan-y": `${ty}px`,
                      } as React.CSSProperties
                    }
                    onClick={() => pickCard(idx)}
                  >
                    <TarotCardBackArt />
                  </button>
                );
              })}
            </div>
          </>
        )}

        {stage === "revealed" && card && reading && (
          <>
            <div className="tarot-reveal-wrap">
              <div className="tarot-halo-ring" aria-hidden="true" />
              <div className="tarot-sparkles" aria-hidden="true">
                {SPARKLES.map((sp, i) => (
                  <span
                    key={i}
                    className="tarot-sparkle"
                    style={
                      {
                        "--sp-x": sp.x,
                        "--sp-y": sp.y,
                        "--sp-delay": sp.delay,
                        "--sp-size": sp.size,
                      } as React.CSSProperties
                    }
                  >
                    {sp.char}
                  </span>
                ))}
              </div>
              <div
                className="tarot-card-tilt"
                onPointerMove={handlePointerMove}
                onPointerLeave={resetTilt}
                style={
                  {
                    "--tilt-x": `${tilt.rx.toFixed(2)}deg`,
                    "--tilt-y": `${tilt.ry.toFixed(2)}deg`,
                  } as React.CSSProperties
                }
              >
                <div
                  key={`${card.id}-${reading.reversed ? "r" : "u"}`}
                  className="tarot-card-3d"
                >
                  <div className="tarot-card-face tarot-card-face-back">
                    <TarotCardBackArt />
                  </div>
                  <div className="tarot-card-face tarot-card-face-front">
                    <TarotCardFrontArt card={card} reversed={reading.reversed} />
                    <div
                      className="tarot-foil-sheen"
                      style={
                        {
                          "--mx": `${tilt.mx}%`,
                          "--my": `${tilt.my}%`,
                        } as React.CSSProperties
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="tarot-actions">
              <button
                type="button"
                className="tarot-primary-btn"
                onClick={async () => {
                  const ok = await copyText(formatTarotShareText(card, reading));
                  if (!ok) return;
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? "복사됨 ✓" : "오늘의 타로 복사"}
              </button>
              <button
                type="button"
                className="tarot-secondary-btn"
                onClick={startShuffle}
              >
                다른 질문으로 다시 뽑기
              </button>
            </div>
          </>
        )}
      </div>

      {stage === "revealed" && card && reading && (
        <article className="tarot-reading" aria-live="polite">
          <div className="tarot-reading-head">
            <div>
              <span
                className={
                  reading.reversed
                    ? "tarot-orientation is-reversed"
                    : "tarot-orientation is-upright"
                }
              >
                {reading.reversed ? "역방향 · 내면의 메시지" : "정방향 · 오늘의 흐름"}
              </span>
              <h3 className="tarot-reading-title">
                {card.numeral}. {card.nameKo}
                <small>{card.nameEn}</small>
              </h3>
            </div>
            <span className="tarot-daily-note">
              {reading.isDailyFirst
                ? "오늘의 첫 카드 (자정까지 유지)"
                : "추가 리딩 카드"}
            </span>
          </div>

          <div className="tarot-keywords">
            {keywords.map((kw) => (
              <span key={kw}># {kw}</span>
            ))}
          </div>

          <p className="tarot-summary">{summary}</p>

          <div className="tarot-aspects">
            <div className="tarot-aspect">
              <strong>연애 · 관계</strong>
              <p>{card.love}</p>
            </div>
            <div className="tarot-aspect">
              <strong>일 · 학업</strong>
              <p>{card.work}</p>
            </div>
            <div className="tarot-aspect">
              <strong>오늘의 마음가짐</strong>
              <p>{card.mindset}</p>
            </div>
          </div>

          <div className="tarot-lucky-bar">
            <span>✦ 오늘의 럭키 포인트: <strong>{card.luckyTouch}</strong></span>
          </div>
        </article>
      )}

      <div className="tarot-gallery-toggle">
        <button
          type="button"
          className="tarot-secondary-btn"
          aria-expanded={showGallery}
          onClick={() => setShowGallery((prev) => !prev)}
        >
          {showGallery ? "22장 카드 도감 접기" : "메이저 아르카나 22장 도감 보기"}
        </button>
      </div>

      {showGallery && (
        <div className="tarot-gallery" aria-label="메이저 아르카나 22장 도감">
          {MAJOR_ARCANA.map((item) => (
            <button
              key={item.id}
              type="button"
              className="tarot-gallery-item"
              onClick={() => {
                clearTimers();
                const currentDate = today || todayKst();
                setReading({
                  date: currentDate,
                  cardId: item.id,
                  reversed: false,
                  isDailyFirst: false,
                });
                setCopied(false);
                setStage("revealed");
                window.scrollTo({ top: 180, behavior: "smooth" });
              }}
            >
              <div className="tarot-gallery-thumb">
                <TarotCardFrontArt card={item} reversed={false} />
              </div>
              <span>{item.numeral}. {item.nameKo}</span>
            </button>
          ))}
        </div>
      )}

      <div className="reader-foot">
        <span>✦ 메이저 아르카나 22장</span>
        <span>매일 한국 시간 00:00 새 카드</span>
      </div>
    </section>
  );
}
