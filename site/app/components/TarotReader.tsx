"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DRAWABLE_DECK,
  SUIT_LABELS,
  TAROT_DECK,
  type TarotCard,
  type TarotSuit,
} from "../lib/tarotDeck";
import { formatKoreanDate, todayKst } from "../lib/dates";
import { withBasePath } from "../lib/basePath";
import { copyText } from "../lib/clipboard";
import { TarotCardBackArt } from "./TarotArt";

const TAROT_DAILY_KEY = "little-fortune-tarot-v1";
const FAN_COUNT = 7;

type Stage = "idle" | "shuffling" | "spread" | "revealing" | "revealed";
type GalleryFilter = "all" | TarotSuit;

interface DrawnReading {
  date: string;
  cardId: string;
  reversed: boolean;
  isDailyFirst: boolean;
}

const SPARKLES = [
  { x: "-148px", y: "-152px", delay: "120ms", size: "16px", char: "✦" },
  { x: "152px", y: "-142px", delay: "160ms", size: "14px", char: "✧" },
  { x: "-164px", y: "-18px", delay: "200ms", size: "12px", char: "⋆" },
  { x: "166px", y: "-10px", delay: "140ms", size: "17px", char: "✦" },
  { x: "-136px", y: "136px", delay: "230ms", size: "14px", char: "✧" },
  { x: "140px", y: "142px", delay: "190ms", size: "15px", char: "✦" },
  { x: "-52px", y: "-198px", delay: "150ms", size: "13px", char: "✧" },
  { x: "58px", y: "-200px", delay: "210ms", size: "16px", char: "✦" },
  { x: "-64px", y: "194px", delay: "240ms", size: "13px", char: "⋆" },
  { x: "68px", y: "192px", delay: "170ms", size: "14px", char: "✧" },
];

const FLASH_STARS = [
  { fx: "-38vw", fy: "-34vh", fdelay: "120ms", fsize: "24px", frot: "140deg", char: "✦" },
  { fx: "36vw", fy: "-32vh", fdelay: "160ms", fsize: "20px", frot: "-120deg", char: "✧" },
  { fx: "-42vw", fy: "6vh", fdelay: "180ms", fsize: "18px", frot: "180deg", char: "⋆" },
  { fx: "44vw", fy: "10vh", fdelay: "140ms", fsize: "26px", frot: "160deg", char: "✦" },
  { fx: "-32vw", fy: "36vh", fdelay: "200ms", fsize: "22px", frot: "-140deg", char: "✧" },
  { fx: "34vw", fy: "34vh", fdelay: "150ms", fsize: "24px", frot: "130deg", char: "✦" },
  { fx: "-16vw", fy: "-42vh", fdelay: "130ms", fsize: "18px", frot: "110deg", char: "✧" },
  { fx: "18vw", fy: "-40vh", fdelay: "190ms", fsize: "22px", frot: "-150deg", char: "✦" },
  { fx: "-18vw", fy: "42vh", fdelay: "210ms", fsize: "19px", frot: "150deg", char: "⋆" },
  { fx: "20vw", fy: "40vh", fdelay: "170ms", fsize: "21px", frot: "-110deg", char: "✧" },
  { fx: "-26vw", fy: "-16vh", fdelay: "230ms", fsize: "15px", frot: "90deg", char: "✦" },
  { fx: "28vw", fy: "-18vh", fdelay: "220ms", fsize: "16px", frot: "-90deg", char: "✧" },
  { fx: "-24vw", fy: "22vh", fdelay: "240ms", fsize: "17px", frot: "120deg", char: "✦" },
  { fx: "25vw", fy: "20vh", fdelay: "210ms", fsize: "15px", frot: "-130deg", char: "⋆" },
];

function cardImageUrl(card: TarotCard): string {
  return withBasePath(`/tarot-cards/${card.id}.webp`);
}

function drawRandomReading(date: string, isDailyFirst: boolean): DrawnReading {
  const picked = DRAWABLE_DECK[Math.floor(Math.random() * DRAWABLE_DECK.length)];
  const reversed = Math.random() < 0.25;
  return { date, cardId: picked.id, reversed, isDailyFirst };
}

function resolveSavedCard(rawId: unknown): TarotCard | undefined {
  if (typeof rawId === "string") {
    return DRAWABLE_DECK.find((c) => c.id === rawId);
  }
  if (typeof rawId === "number" && Number.isInteger(rawId) && rawId >= 0 && rawId <= 21) {
    return DRAWABLE_DECK[rawId];
  }
  return undefined;
}

function formatTarotShareText(card: TarotCard, reading: DrawnReading): string {
  const shortDate = `${Number(reading.date.slice(5, 7))}/${Number(reading.date.slice(8, 10))}`;
  const dir = reading.reversed ? "역방향" : "정방향";
  const summary = reading.reversed ? card.reversedSummary : card.uprightSummary;
  const keywords = (reading.reversed ? card.reversedKeywords : card.uprightKeywords).join(" · ");
  const titlePrefix = card.suit === "major" ? `${card.numeral}. ` : "";
  return [
    `[${shortDate} 오늘의 타로] ${titlePrefix}${card.nameKo} (${dir})`,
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
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>("all");
  const [flashRun, setFlashRun] = useState(0);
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
      const matched = saved?.date === current ? resolveSavedCard(saved.cardId) : undefined;
      if (matched) {
        setReading({
          date: current,
          cardId: matched.id,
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
    setFlashRun(0);
    setTilt({ rx: 0, ry: 0, mx: 50, my: 35 });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStage("spread");
      return;
    }
    setStage("shuffling");
    const t = window.setTimeout(() => {
      setStage("spread");
    }, 1180);
    timersRef.current.push(t);
  }

  function triggerFlashReveal(next: DrawnReading, fromSpread: boolean) {
    clearTimers();
    const targetCard = DRAWABLE_DECK.find((c) => c.id === next.cardId);
    if (targetCard && typeof window !== "undefined") {
      const preload = new window.Image();
      preload.src = cardImageUrl(targetCard);
    }
    setReading(next);
    persistDailyIfNeeded(next);
    setCopied(false);
    setTilt({ rx: 0, ry: 0, mx: 50, my: 35 });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFlashRun(0);
      setStage("revealed");
      return;
    }

    if (fromSpread) setStage("revealing");
    setFlashRun((prev) => prev + 1);

    // 화면 전체 섬광이 최고조(흰·금빛 절정)에 달하는 순간 카드를 전환한다.
    const revealTimer = window.setTimeout(() => {
      setStage("revealed");
    }, 430);
    const cleanupTimer = window.setTimeout(() => {
      setFlashRun(0);
    }, 1480);
    timersRef.current.push(revealTimer, cleanupTimer);
  }

  function pickCard(fanIdx: number) {
    if (stage !== "spread") return;
    setChosenFanIndex(fanIdx);
    const currentDate = today || todayKst();
    const next = drawRandomReading(currentDate, !hasDailyDrawn);
    triggerFlashReveal(next, true);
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

  const card = useMemo(
    () => (reading ? TAROT_DECK.find((c) => c.id === reading.cardId) ?? null : null),
    [reading],
  );
  const availableSuits = useMemo(() => {
    const order: TarotSuit[] = ["major", "wands", "cups", "swords", "pentacles"];
    return order.filter((suit) => DRAWABLE_DECK.some((c) => c.suit === suit));
  }, []);
  const galleryCards = useMemo(
    () =>
      galleryFilter === "all"
        ? DRAWABLE_DECK
        : DRAWABLE_DECK.filter((c) => c.suit === galleryFilter),
    [galleryFilter],
  );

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
      {flashRun > 0 && (
        <div key={flashRun} className="tarot-flash-overlay" aria-hidden="true">
          <div className="tarot-flash-rays" />
          <div className="tarot-flash-ring" />
          <div className="tarot-flash-ring is-second" />
          <div className="tarot-flash-veil" />
          {FLASH_STARS.map((star, idx) => (
            <span
              key={idx}
              className="tarot-flash-star"
              style={
                {
                  "--fx": star.fx,
                  "--fy": star.fy,
                  "--fdelay": star.fdelay,
                  "--fsize": star.fsize,
                  "--frot": star.frot,
                } as React.CSSProperties
              }
            >
              {star.char}
            </span>
          ))}
        </div>
      )}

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

      <div
        className={stage === "revealed" ? "tarot-stage is-revealed" : "tarot-stage"}
        style={{ marginTop: "20px" }}
      >
        <div className="tarot-ambient" aria-hidden="true" />
        {stage === "revealed" && <div className="tarot-stage-rays" aria-hidden="true" />}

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
                  : `${DRAWABLE_DECK.length}장의 타로 카드가 오늘 나에게 필요한 한 마디를 들려줍니다.`}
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
                  ? "카드의 빛이 깨어나고 있어요…"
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
                  <div className="tarot-card-face">
                    <img
                      className={
                        reading.reversed
                          ? "tarot-card-img is-reversed"
                          : "tarot-card-img"
                      }
                      src={cardImageUrl(card)}
                      alt={`${card.nameKo} (${card.nameEn})`}
                      width={624}
                      height={936}
                    />
                    <div className="tarot-prism-glint" aria-hidden="true" />
                    <div
                      className="tarot-foil-sheen"
                      aria-hidden="true"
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
              <div className="tarot-badges">
                <span
                  className={
                    reading.reversed
                      ? "tarot-orientation is-reversed"
                      : "tarot-orientation is-upright"
                  }
                >
                  {reading.reversed ? "역방향 · 내면의 메시지" : "정방향 · 오늘의 흐름"}
                </span>
                <span className="tarot-suit-tag">
                  {SUIT_LABELS[card.suit].ko} · {SUIT_LABELS[card.suit].element}
                </span>
              </div>
              <h3 className="tarot-reading-title">
                {card.suit === "major" ? `${card.numeral}. ` : ""}
                {card.nameKo}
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
            <span>
              ✦ 오늘의 럭키 포인트: <strong>{card.luckyTouch}</strong>
            </span>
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
          {showGallery
            ? "카드 도감 접기"
            : `카드 도감 보기 (${DRAWABLE_DECK.length}장)`}
        </button>
      </div>

      {showGallery && (
        <>
          <div className="tarot-suit-tabs" role="tablist" aria-label="타로 수트 필터">
            <button
              type="button"
              role="tab"
              aria-selected={galleryFilter === "all"}
              className={
                galleryFilter === "all" ? "tarot-suit-tab active" : "tarot-suit-tab"
              }
              onClick={() => setGalleryFilter("all")}
            >
              전체 ({DRAWABLE_DECK.length})
            </button>
            {availableSuits.map((suit) => {
              const count = DRAWABLE_DECK.filter((c) => c.suit === suit).length;
              return (
                <button
                  key={suit}
                  type="button"
                  role="tab"
                  aria-selected={galleryFilter === suit}
                  className={
                    galleryFilter === suit
                      ? "tarot-suit-tab active"
                      : "tarot-suit-tab"
                  }
                  onClick={() => setGalleryFilter(suit)}
                >
                  {SUIT_LABELS[suit].ko} ({count})
                </button>
              );
            })}
          </div>
          <div className="tarot-gallery" aria-label="타로 카드 도감">
            {galleryCards.map((item) => (
              <button
                key={item.id}
                type="button"
                className="tarot-gallery-item"
                onClick={() => {
                  const currentDate = today || todayKst();
                  window.scrollTo({ top: 180, behavior: "smooth" });
                  triggerFlashReveal(
                    {
                      date: currentDate,
                      cardId: item.id,
                      reversed: false,
                      isDailyFirst: false,
                    },
                    false,
                  );
                }}
              >
                <div className="tarot-gallery-thumb">
                  <img
                    src={cardImageUrl(item)}
                    alt={item.nameKo}
                    loading="lazy"
                    width={624}
                    height={936}
                  />
                </div>
                <span>
                  {item.suit === "major" ? `${item.numeral}. ` : ""}
                  {item.nameKo}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="reader-foot">
        <span>✦ 메이저 22장 · 마이너 56장 ({DRAWABLE_DECK.length}장 풀 덱)</span>
        <span>매일 한국 시간 00:00 새 카드</span>
      </div>
    </section>
  );
}
