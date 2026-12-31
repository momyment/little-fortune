"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DRAWABLE_DECK,
  SUIT_LABELS,
  TAROT_DECK,
  type TarotCard,
  type TarotSuit,
} from "../lib/tarotDeck";
import {
  SPREAD_THEMES,
  buildSpreadSynthesis,
  formatSpreadShareText,
  type SpreadCardItem,
  type SpreadThemeId,
} from "../lib/tarotSpread";
import { formatKoreanDate, todayKst } from "../lib/dates";
import { withBasePath } from "../lib/basePath";
import { copyText } from "../lib/clipboard";
import { TarotCardBackArt } from "./TarotArt";

const TAROT_DAILY_KEY = "little-fortune-tarot-v1";
const TAROT_SPREAD_KEY = "little-fortune-tarot-spread-v1";
const FAN_COUNT = 7;

type ReadingMode = "single" | "spread3";
type Stage = "idle" | "shuffling" | "spread" | "revealing" | "revealed";
type GalleryFilter = "all" | TarotSuit;

interface DrawnReading {
  date: string;
  cardId: string;
  reversed: boolean;
  isDailyFirst: boolean;
}

interface StoredSpreadEntry {
  cardId: string;
  reversed: boolean;
}

interface DrawnSpread {
  date: string;
  themeId: SpreadThemeId;
  items: [StoredSpreadEntry, StoredSpreadEntry, StoredSpreadEntry];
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

const CIRCLED_NUMS = ["①", "②", "③"];

function cardImageUrl(card: TarotCard): string {
  return withBasePath(`/tarot-cards/${card.id}.webp`);
}

function drawRandomReading(date: string, isDailyFirst: boolean): DrawnReading {
  const picked = DRAWABLE_DECK[Math.floor(Math.random() * DRAWABLE_DECK.length)];
  const reversed = Math.random() < 0.25;
  return { date, cardId: picked.id, reversed, isDailyFirst };
}

function drawUniqueSpread(date: string, themeId: SpreadThemeId): DrawnSpread {
  const pool = [...DRAWABLE_DECK];
  const chosen: StoredSpreadEntry[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const [card] = pool.splice(idx, 1);
    chosen.push({ cardId: card.id, reversed: Math.random() < 0.25 });
  }
  return {
    date,
    themeId,
    items: chosen as [StoredSpreadEntry, StoredSpreadEntry, StoredSpreadEntry],
  };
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

function RevealedCardFigure({
  card,
  reversed,
  compact,
  slotIndex = 0,
}: {
  card: TarotCard;
  reversed: boolean;
  compact?: boolean;
  slotIndex?: number;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 35 });

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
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

  return (
    <div
      className="tarot-card-tilt"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0, mx: 50, my: 35 })}
      style={
        {
          "--tilt-x": `${tilt.rx.toFixed(2)}deg`,
          "--tilt-y": `${tilt.ry.toFixed(2)}deg`,
        } as React.CSSProperties
      }
    >
      <div
        className={compact ? "tarot-card-3d is-compact" : "tarot-card-3d"}
        style={{ "--slot-i": slotIndex } as React.CSSProperties}
      >
        <div className="tarot-card-face">
          <img
            className={reversed ? "tarot-card-img is-reversed" : "tarot-card-img"}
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
  );
}

export default function TarotReader() {
  const [today, setToday] = useState("");
  const [mode, setMode] = useState<ReadingMode>("single");
  const [spreadThemeId, setSpreadThemeId] = useState<SpreadThemeId>("daily_flow");
  const [stage, setStage] = useState<Stage>("idle");
  const [reading, setReading] = useState<DrawnReading | null>(null);
  const [spread, setSpread] = useState<DrawnSpread | null>(null);
  const [pickedFanIndices, setPickedFanIndices] = useState<number[]>([]);
  const [hasDailyDrawn, setHasDailyDrawn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>("all");
  const [flashRun, setFlashRun] = useState(0);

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
    try {
      const savedSpread = JSON.parse(localStorage.getItem(TAROT_SPREAD_KEY) ?? "null");
      if (
        savedSpread?.date === current &&
        Array.isArray(savedSpread.items) &&
        savedSpread.items.length === 3 &&
        savedSpread.items.every((item: StoredSpreadEntry) => resolveSavedCard(item?.cardId))
      ) {
        setSpread(savedSpread as DrawnSpread);
        if (SPREAD_THEMES.some((t) => t.id === savedSpread.themeId)) {
          setSpreadThemeId(savedSpread.themeId);
        }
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

  function persistSpread(next: DrawnSpread) {
    try {
      localStorage.setItem(TAROT_SPREAD_KEY, JSON.stringify(next));
    } catch {}
  }

  function preloadCardImages(cardIds: string[]) {
    if (typeof window === "undefined") return;
    for (const id of cardIds) {
      const c = DRAWABLE_DECK.find((item) => item.id === id);
      if (c) {
        const img = new window.Image();
        img.src = cardImageUrl(c);
      }
    }
  }

  function runFlashTransition(onPeak: () => void, fromSpread: boolean) {
    clearTimers();
    setCopied(false);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFlashRun(0);
      onPeak();
      setStage("revealed");
      return;
    }

    if (fromSpread) setStage("revealing");
    setFlashRun((prev) => prev + 1);

    const revealTimer = window.setTimeout(() => {
      onPeak();
      setStage("revealed");
    }, 430);
    const cleanupTimer = window.setTimeout(() => {
      setFlashRun(0);
    }, 1480);
    timersRef.current.push(revealTimer, cleanupTimer);
  }

  function startShuffle() {
    clearTimers();
    setPickedFanIndices([]);
    setCopied(false);
    setFlashRun(0);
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

  function switchMode(nextMode: ReadingMode) {
    if (nextMode === mode) return;
    clearTimers();
    setFlashRun(0);
    setPickedFanIndices([]);
    setCopied(false);
    setMode(nextMode);
    if (nextMode === "single") {
      setStage(reading ? "revealed" : "idle");
    } else {
      setStage(spread ? "revealed" : "idle");
    }
  }

  function pickFanCard(fanIdx: number) {
    if (stage !== "spread") return;
    const currentDate = today || todayKst();

    if (mode === "single") {
      setPickedFanIndices([fanIdx]);
      const next = drawRandomReading(currentDate, !hasDailyDrawn);
      preloadCardImages([next.cardId]);
      runFlashTransition(() => {
        setReading(next);
        persistDailyIfNeeded(next);
      }, true);
      return;
    }

    if (pickedFanIndices.includes(fanIdx)) return;
    const updated = [...pickedFanIndices, fanIdx];
    setPickedFanIndices(updated);
    if (updated.length < 3) return;

    const nextSpread = drawUniqueSpread(currentDate, spreadThemeId);
    preloadCardImages(nextSpread.items.map((item) => item.cardId));
    runFlashTransition(() => {
      setSpread(nextSpread);
      persistSpread(nextSpread);
    }, true);
  }

  const activeTheme = useMemo(
    () => SPREAD_THEMES.find((t) => t.id === spreadThemeId) ?? SPREAD_THEMES[0],
    [spreadThemeId],
  );

  const revealedTheme = useMemo(() => {
    const id = spread?.themeId ?? spreadThemeId;
    return SPREAD_THEMES.find((t) => t.id === id) ?? SPREAD_THEMES[0];
  }, [spread, spreadThemeId]);

  const card = useMemo(
    () => (reading ? TAROT_DECK.find((c) => c.id === reading.cardId) ?? null : null),
    [reading],
  );

  const spreadItems = useMemo((): [SpreadCardItem, SpreadCardItem, SpreadCardItem] | null => {
    if (!spread) return null;
    const resolved = spread.items
      .map((entry) => {
        const found = resolveSavedCard(entry.cardId);
        return found ? { card: found, reversed: entry.reversed } : null;
      })
      .filter((x): x is SpreadCardItem => x !== null);
    if (resolved.length !== 3) return null;
    return resolved as [SpreadCardItem, SpreadCardItem, SpreadCardItem];
  }, [spread]);

  const synthesis = useMemo(() => {
    if (!spreadItems) return null;
    return buildSpreadSynthesis(revealedTheme.id, spreadItems);
  }, [revealedTheme.id, spreadItems]);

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

  const isSpread3 = mode === "spread3";
  const showSingleResult = !isSpread3 && stage === "revealed" && card && reading;
  const showSpreadResult = isSpread3 && stage === "revealed" && spreadItems && synthesis;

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
          <span className="badge">
            {isSpread3 ? "3-CARD SPREAD" : "DAILY TAROT"}
          </span>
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

      <div className="tarot-mode-bar" role="tablist" aria-label="타로 리딩 방식">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "single"}
          className={mode === "single" ? "tarot-mode-btn active" : "tarot-mode-btn"}
          onClick={() => switchMode("single")}
        >
          원카드 (1장)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "spread3"}
          className={mode === "spread3" ? "tarot-mode-btn active" : "tarot-mode-btn"}
          onClick={() => switchMode("spread3")}
        >
          쓰리 카드 조합 리딩 (3장)
        </button>
      </div>

      {isSpread3 && (
        <div className="tarot-theme-panel">
          <div className="tarot-theme-tabs" role="group" aria-label="쓰리 카드 주제">
            {SPREAD_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={
                  spreadThemeId === theme.id
                    ? "tarot-theme-btn active"
                    : "tarot-theme-btn"
                }
                aria-pressed={spreadThemeId === theme.id}
                onClick={() => {
                  if (theme.id === spreadThemeId) return;
                  setSpreadThemeId(theme.id);
                  setPickedFanIndices([]);
                  setCopied(false);
                  if (stage === "revealed" || stage === "revealing") {
                    setStage("idle");
                  }
                }}
              >
                {theme.label}
              </button>
            ))}
          </div>
          <p className="tarot-theme-desc">
            {activeTheme.subtitle}
            <span>
              {activeTheme.positions.map((p, i) => `${CIRCLED_NUMS[i]} ${p}`).join("  ·  ")}
            </span>
          </p>
        </div>
      )}

      <div
        className={stage === "revealed" ? "tarot-stage is-revealed" : "tarot-stage"}
        style={{ marginTop: "16px" }}
      >
        <div className="tarot-ambient" aria-hidden="true" />
        {stage === "revealed" && <div className="tarot-stage-rays" aria-hidden="true" />}

        {(stage === "idle" || stage === "shuffling") && (
          <>
            <div className="tarot-prompt">
              <h3>
                {stage === "shuffling"
                  ? "카드를 정성껏 섞고 있어요"
                  : isSpread3
                    ? `${activeTheme.label} — 3장을 뽑아 흐름을 엮어볼까요?`
                    : "마음을 가라앉히고 카드를 섞어보세요"}
              </h3>
              <p>
                {stage === "shuffling"
                  ? isSpread3
                    ? "잠시 후 펼쳐지는 7장 중 끌리는 카드 3장을 순서대로 고르면 됩니다."
                    : "잠시 후 펼쳐지는 7장 중 끌리는 카드 1장을 고르면 됩니다."
                  : `${DRAWABLE_DECK.length}장의 타로 카드가 오늘 나에게 필요한 이야기를 들려줍니다.`}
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
                {stage === "shuffling"
                  ? "셔플 중…"
                  : isSpread3
                    ? "카드 섞고 3장 뽑기"
                    : "카드 섞고 1장 뽑기"}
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
                  : isSpread3
                    ? `${CIRCLED_NUMS[pickedFanIndices.length] ?? "③"} ${
                        activeTheme.positions[pickedFanIndices.length] ?? activeTheme.positions[2]
                      } 카드를 골라주세요 (${pickedFanIndices.length}/3)`
                    : "눈길이 머무는 카드 한 장을 골라주세요"}
              </h3>
              <p>
                {isSpread3
                  ? "3장을 모두 선택하면 세 카드의 조합과 연결된 이야기가 한 번에 열립니다."
                  : "7장의 카드 중 직감이 이끄는 카드를 터치하면 오늘의 메시지가 열립니다."}
              </p>
            </div>

            {isSpread3 && (
              <div className="tarot-slot-tracker" aria-label="선택된 카드 슬롯">
                {activeTheme.positions.map((pos, idx) => {
                  const filled = idx < pickedFanIndices.length;
                  return (
                    <span
                      key={pos}
                      className={filled ? "tarot-slot-pill is-filled" : "tarot-slot-pill"}
                    >
                      {CIRCLED_NUMS[idx]} {pos} {filled ? "✓" : ""}
                    </span>
                  );
                })}
              </div>
            )}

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
                const pickOrder = pickedFanIndices.indexOf(idx);
                const isChosen = pickOrder !== -1;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={stage === "revealing" || isChosen}
                    className={
                      isChosen ? "tarot-fan-card is-chosen" : "tarot-fan-card"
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
                    onClick={() => pickFanCard(idx)}
                  >
                    <TarotCardBackArt />
                    {isSpread3 && isChosen && (
                      <span className="tarot-fan-badge">{pickOrder + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {showSingleResult && (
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
              <RevealedCardFigure
                key={`${card.id}-${reading.reversed ? "r" : "u"}`}
                card={card}
                reversed={reading.reversed}
              />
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

        {showSpreadResult && (
          <>
            <div className="tarot-spread-grid">
              {spreadItems.map((item, idx) => (
                <div key={`${item.card.id}-${idx}`} className="tarot-spread-col">
                  <span className="tarot-spread-pos">
                    {CIRCLED_NUMS[idx]} {revealedTheme.positions[idx]}
                  </span>
                  <RevealedCardFigure
                    card={item.card}
                    reversed={item.reversed}
                    compact
                    slotIndex={idx}
                  />
                  <div className="tarot-spread-caption">
                    <strong>
                      {item.card.suit === "major" ? `${item.card.numeral}. ` : ""}
                      {item.card.nameKo}
                    </strong>
                    <span
                      className={
                        item.reversed
                          ? "tarot-dir-mini is-reversed"
                          : "tarot-dir-mini is-upright"
                      }
                    >
                      {item.reversed ? "역방향" : "정방향"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="tarot-actions">
              <button
                type="button"
                className="tarot-primary-btn"
                onClick={async () => {
                  const dateKey = spread?.date || today || todayKst();
                  const ok = await copyText(
                    formatSpreadShareText(dateKey, revealedTheme, spreadItems, synthesis),
                  );
                  if (!ok) return;
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? "복사됨 ✓" : "3카드 조합 리딩 복사"}
              </button>
              <button
                type="button"
                className="tarot-secondary-btn"
                onClick={startShuffle}
              >
                다시 섞어서 3장 뽑기
              </button>
            </div>
          </>
        )}
      </div>

      {showSingleResult && (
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

      {showSpreadResult && (
        <article className="tarot-reading tarot-spread-reading" aria-live="polite">
          <div className="tarot-reading-head">
            <div>
              <div className="tarot-badges">
                <span className="tarot-orientation is-upright">
                  {revealedTheme.label} 조합 리딩
                </span>
                {synthesis.patternBadges.map((badge) => (
                  <span key={badge} className="tarot-suit-tag">
                    {badge}
                  </span>
                ))}
              </div>
              <h3 className="tarot-reading-title">{synthesis.headline}</h3>
            </div>
          </div>

          <div className="tarot-synthesis-box">
            <strong>✦ 세 카드가 이어주는 이야기</strong>
            <p className="tarot-summary">{synthesis.story}</p>
            <div className="tarot-pattern-notes">
              <p>· {synthesis.elementNote}</p>
              <p>· {synthesis.directionNote}</p>
            </div>
          </div>

          <div className="tarot-aspects">
            {spreadItems.map((item, idx) => {
              const itemKeywords = item.reversed
                ? item.card.reversedKeywords
                : item.card.uprightKeywords;
              const itemSummary = item.reversed
                ? item.card.reversedSummary
                : item.card.uprightSummary;
              return (
                <div key={`${item.card.id}-${idx}`} className="tarot-aspect">
                  <strong>
                    {CIRCLED_NUMS[idx]} {revealedTheme.positions[idx]} —{" "}
                    {item.card.nameKo} ({item.reversed ? "역" : "정"})
                  </strong>
                  <div className="tarot-mini-kws">
                    {itemKeywords.map((kw) => (
                      <span key={kw}>#{kw}</span>
                    ))}
                  </div>
                  <p>{itemSummary}</p>
                </div>
              );
            })}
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
                  setMode("single");
                  window.scrollTo({ top: 180, behavior: "smooth" });
                  preloadCardImages([item.id]);
                  runFlashTransition(() => {
                    setReading({
                      date: currentDate,
                      cardId: item.id,
                      reversed: false,
                      isDailyFirst: false,
                    });
                  }, false);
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
