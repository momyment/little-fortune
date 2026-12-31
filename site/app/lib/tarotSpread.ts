import type { TarotCard, TarotSuit } from "./tarotDeck";

export type SpreadThemeId = "daily_flow" | "love" | "work_advice" | "timeline";

export interface SpreadTheme {
  id: SpreadThemeId;
  label: string;
  subtitle: string;
  positions: [string, string, string];
}

export const SPREAD_THEMES: SpreadTheme[] = [
  {
    id: "daily_flow",
    label: "오늘의 흐름",
    subtitle: "하루의 시작부터 마무리까지 흐름을 이어서 봅니다.",
    positions: ["아침 · 출발", "한낮 · 핵심", "저녁 · 마무리"],
  },
  {
    id: "love",
    label: "연애 · 관계",
    subtitle: "나와 상대의 마음, 그리고 두 사람 사이의 방향을 봅니다.",
    positions: ["내 마음", "상대의 마음", "관계의 방향"],
  },
  {
    id: "work_advice",
    label: "일 · 고민 해결",
    subtitle: "현재 상황과 꼭 필요한 조언, 예상 결과를 연결해 봅니다.",
    positions: ["현재 상황", "핵심 조언", "예상 결과"],
  },
  {
    id: "timeline",
    label: "과거 · 현재 · 미래",
    subtitle: "지나온 배경이 지금을 거쳐 어디로 이어지는지 봅니다.",
    positions: ["과거의 흐름", "지금 이 순간", "다가올 미래"],
  },
];

export interface SpreadCardItem {
  card: TarotCard;
  reversed: boolean;
}

export interface SpreadSynthesis {
  headline: string;
  patternBadges: string[];
  story: string;
  elementNote: string;
  directionNote: string;
}

function stripTrailingPunct(text: string): string {
  return text.replace(/[\s'"’”)\]]+$/g, "");
}

function hangulJongseong(text: string): number {
  const clean = stripTrailingPunct(text);
  if (!clean) return -1;
  const code = clean.charCodeAt(clean.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28;
  }
  const ch = clean[clean.length - 1];
  if ("013678".includes(ch)) return 1; // 영·일·삼·육·칠·팔 (모두 받침 있음, 1은 ㄹ이지만 여기선 유무만 구분)
  return 0;
}

function endsWithBatchim(text: string): boolean {
  const jong = hangulJongseong(text);
  return jong > 0;
}

function withJosa(word: string, batchimForm: string, noBatchimForm: string): string {
  if (batchimForm === "으로" && noBatchimForm === "로") {
    const clean = stripTrailingPunct(word);
    const last = clean[clean.length - 1] ?? "";
    const jong = hangulJongseong(word);
    // 숫자 1(일), 7(칠), 8(팔) 및 한글 ㄹ받침(jong === 8)은 '로'
    if (jong <= 0 || jong === 8 || "178".includes(last)) {
      return `${word}로`;
    }
    return `${word}으로`;
  }
  return `${word}${endsWithBatchim(word) ? batchimForm : noBatchimForm}`;
}

function cardTitle(card: TarotCard): string {
  return card.suit === "major" ? `${card.numeral}. ${card.nameKo}` : card.nameKo;
}

function cardTag(item: SpreadCardItem): string {
  const dir = item.reversed ? "역방향" : "정방향";
  return `${dir} ‘${cardTitle(item.card)}’`;
}

function mainKeyword(item: SpreadCardItem): string {
  return item.reversed ? item.card.reversedKeywords[0] : item.card.uprightKeywords[0];
}

function shortSummary(item: SpreadCardItem): string {
  return item.reversed ? item.card.reversedSummary : item.card.uprightSummary;
}

export function buildSpreadSynthesis(
  themeId: SpreadThemeId,
  items: [SpreadCardItem, SpreadCardItem, SpreadCardItem],
): SpreadSynthesis {
  const [first, second, third] = items;

  const suitCounts: Record<TarotSuit, number> = {
    major: 0,
    wands: 0,
    cups: 0,
    swords: 0,
    pentacles: 0,
  };
  for (const item of items) {
    suitCounts[item.card.suit] += 1;
  }

  const reversedCount = items.filter((item) => item.reversed).length;
  const patternBadges: string[] = [];

  let elementNote =
    "서로 다른 원소들이 고르게 섞여 있어 한쪽에 치우치지 않고 균형 있게 풀어가기 좋은 조합이에요.";
  if (suitCounts.major === 3) {
    patternBadges.push("메이저 3장 · 강한 전환점");
    elementNote =
      "세 장 모두 메이저 아르카나가 나와, 가벼운 일상보다 굵직한 의미와 전환점이 담긴 날이에요.";
  } else if (suitCounts.major === 2) {
    patternBadges.push("메이저 2장 · 핵심 흐름");
    elementNote =
      "메이저 아르카나가 두 장이나 포함되어, 오늘의 선택과 태도가 한동안의 흐름을 결정짓는 힘이 커요.";
  }

  if (suitCounts.wands >= 2) {
    patternBadges.push(`완드 ${suitCounts.wands}장 · 불의 추진력`);
    elementNote =
      "불(완드)의 기운이 강하게 모였어요. 생각만 굴리기보다 직접 움직이고 실행할 때 길이 빠르게 열려요.";
  } else if (suitCounts.cups >= 2) {
    patternBadges.push(`컵 ${suitCounts.cups}장 · 물의 교감`);
    elementNote =
      "물(컵)의 기운이 짙은 조합이에요. 논리적인 계산보다 마음의 온기, 공감, 진심 어린 대화가 핵심 열쇠예요.";
  } else if (suitCounts.swords >= 2) {
    patternBadges.push(`소드 ${suitCounts.swords}장 · 바람의 명료함`);
    elementNote =
      "바람(소드)의 기운이 두드러져요. 복잡한 생각을 종이에 정리하고 솔직·명쾌하게 소통할수록 막힘이 사라져요.";
  } else if (suitCounts.pentacles >= 2) {
    patternBadges.push(`펜타클 ${suitCounts.pentacles}장 · 흙의 결실`);
    elementNote =
      "흙(펜타클)의 기운이 탄탄하게 받쳐줘요. 뜬구름 잡기보다 현실적인 조건, 일정, 성실한 마무리가 큰 보상을 부릅니다.";
  } else if (suitCounts.major <= 1) {
    patternBadges.push("원소 균형 조합");
  }

  let directionNote = "";
  if (reversedCount === 0) {
    patternBadges.push("전부 정방향");
    directionNote = "세 장 모두 정방향으로 에너지가 막힘 없이 자연스럽게 앞으로 흘러가고 있어요.";
  } else if (reversedCount === 3) {
    patternBadges.push("전부 역방향 · 내면 정비");
    directionNote =
      "세 장 모두 역방향이 나와 무리하게 밀어붙이기보다 속도를 늦추고 빈틈과 마음을 먼저 다독이라는 신호예요.";
  } else {
    patternBadges.push(`정방향 ${3 - reversedCount} · 역방향 ${reversedCount}`);
    directionNote =
      "정방향과 역방향이 섞여 있어, 역방향 카드가 짚어주는 주의점만 살짝 챙기면 전체 흐름은 충분히 순조로워요.";
  }

  const k1 = mainKeyword(first);
  const k2 = mainKeyword(second);
  const k3 = mainKeyword(third);

  let headline = "";
  let story = "";

  switch (themeId) {
    case "love":
      headline = `‘${k1}’에서 ‘${k2}’를 거쳐 ‘${k3}’으로 이어지는 관계의 흐름`;
      story =
        `지금 내 쪽에서는 ${withJosa(cardTag(first), "이", "가")} 나와 ‘${k1}’의 마음이 자리하고 있고, ` +
        `상대 쪽에는 ${withJosa(cardTag(second), "이", "가")} 놓여 ‘${k2}’의 온도가 느껴집니다. ` +
        `${first.card.love} 여기에 상대의 흐름(${second.card.love})이 맞물리면서 ` +
        `결국 ${withJosa(cardTag(third), "으로", "로")} 이어져 ‘${k3}’의 결실을 맺게 돼요. ` +
        `${shortSummary(third)}`;
      break;
    case "work_advice":
      headline = `‘${k1}’ 앞에서 ‘${k2}’의 지혜로 ‘${k3}’을 여는 조합`;
      story =
        `현재 상황은 ${withJosa(cardTag(first), "으로", "로")} ‘${k1}’의 국면에 놓여 있어요. ` +
        `이럴 때 필요한 핵심 조언은 ${withJosa(cardTag(second), "이", "가")} 전하는 ‘${k2}’입니다 — ${second.card.work} ` +
        `이 조언을 오늘 행동에 옮기면 ${withJosa(cardTag(third), "과", "와")} 만나 ‘${k3}’이라는 결과로 연결될 가능성이 높아요. ` +
        `${shortSummary(third)}`;
      break;
    case "timeline":
      headline = `‘${k1}’의 배경이 ‘${k2}’을 지나 ‘${k3}’으로 자라는 이야기`;
      story =
        `지나온 흐름에는 ${withJosa(cardTag(first), "이", "가")} 있어 ‘${k1}’의 시간이 지금의 밑거름이 되었고, ` +
        `지금 이 순간은 ${withJosa(cardTag(second), "이", "가")} ‘${k2}’의 과제를 눈앞에 올려두고 있어요. ` +
        `${second.card.mindset} 이 고리를 잘 이어가면 다가올 미래의 ${withJosa(cardTag(third), "이", "가")} ‘${k3}’의 풍경으로 열릴 거예요.`;
      break;
    case "daily_flow":
    default:
      headline = `‘${k1}’으로 시작해 ‘${k2}’를 지나 ‘${k3}’으로 닫히는 하루`;
      story =
        `아침은 ${cardTag(first)}의 ‘${k1}’ 기운으로 문을 엽니다. ` +
        `한낮에는 ${withJosa(cardTag(second), "이", "가")} 중심을 잡으며 ‘${k2}’에 집중하게 되고, ` +
        `하루를 마무리할 즈음에는 ${withJosa(cardTag(third), "이", "가")} 이어져 ‘${k3}’의 여운을 남깁니다. ` +
        `${third.card.mindset}`;
      break;
  }

  return {
    headline,
    patternBadges,
    story,
    elementNote,
    directionNote,
  };
}

export function formatSpreadShareText(
  date: string,
  theme: SpreadTheme,
  items: [SpreadCardItem, SpreadCardItem, SpreadCardItem],
  synthesis: SpreadSynthesis,
): string {
  const shortDate = `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
  const lines = [
    `[${shortDate} 3카드 타로 · ${theme.label}]`,
    synthesis.headline,
    "",
    ...items.map(
      (item, idx) =>
        `${idx + 1}. ${theme.positions[idx]}: ${cardTag(item)} — ${mainKeyword(item)}`,
    ),
    "",
    synthesis.story,
  ];
  return lines.join("\n");
}
