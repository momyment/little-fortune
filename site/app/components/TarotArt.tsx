import type { TarotCard, TarotPalette } from "../lib/tarotDeck";

const PALETTE_TOKENS: Record<
  TarotPalette,
  { bgTop: string; bgBottom: string; accent: string; glow: string; ink: string }
> = {
  forest: {
    bgTop: "#243b2d",
    bgBottom: "#17271d",
    accent: "#d9b978",
    glow: "#6ca07b",
    ink: "#f4ecd8",
  },
  gold: {
    bgTop: "#3c321d",
    bgBottom: "#221b0f",
    accent: "#ecc977",
    glow: "#e6b85c",
    ink: "#fff5dc",
  },
  rose: {
    bgTop: "#3f262d",
    bgBottom: "#241318",
    accent: "#e2b58f",
    glow: "#d98996",
    ink: "#faecee",
  },
  indigo: {
    bgTop: "#1f2a42",
    bgBottom: "#121828",
    accent: "#e4c988",
    glow: "#7ea1dc",
    ink: "#eef3ff",
  },
  amber: {
    bgTop: "#3a2c1c",
    bgBottom: "#21170e",
    accent: "#eec574",
    glow: "#e49d56",
    ink: "#fdf2df",
  },
};

/**
 * 카드 뒷면: 식물·천체 문양의 금박 필리그리 일러스트.
 */
export function TarotCardBackArt() {
  return (
    <svg
      viewBox="0 0 220 330"
      className="tarot-svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="tarot-back-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#263d2f" />
          <stop offset="50%" stopColor="#1c2f24" />
          <stop offset="100%" stopColor="#142219" />
        </linearGradient>
        <linearGradient id="tarot-back-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5dfa4" />
          <stop offset="50%" stopColor="#cfa75c" />
          <stop offset="100%" stopColor="#f1d795" />
        </linearGradient>
        <radialGradient id="tarot-back-halo" cx="50%" cy="50%" r="45%">
          <stop offset="0%" stopColor="#e5c57c" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#e5c57c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="220" height="330" rx="14" fill="url(#tarot-back-bg)" />
      <rect
        x="10"
        y="10"
        width="200"
        height="310"
        rx="10"
        fill="none"
        stroke="url(#tarot-back-gold)"
        strokeWidth="1.4"
      />
      <rect
        x="16"
        y="16"
        width="188"
        height="298"
        rx="7"
        fill="none"
        stroke="url(#tarot-back-gold)"
        strokeWidth="0.7"
        strokeDasharray="3 3"
        opacity="0.8"
      />

      {/* 중앙 아치 & 후광 */}
      <circle cx="110" cy="165" r="76" fill="url(#tarot-back-halo)" />
      <path
        d="M34 62 Q110 18 186 62 L186 268 Q110 312 34 268 Z"
        fill="none"
        stroke="url(#tarot-back-gold)"
        strokeWidth="1"
        opacity="0.85"
      />

      {/* 사방 모서리 별과 초승달 */}
      {[
        [28, 28],
        [192, 28],
        [28, 302],
        [192, 302],
      ].map(([cx, cy], idx) => (
        <g key={idx} transform={`translate(${cx},${cy})`} stroke="url(#tarot-back-gold)" fill="none">
          <circle r="4.5" strokeWidth="0.9" />
          <path d="M0 -8 V8 M-8 0 H8" strokeWidth="0.8" />
        </g>
      ))}

      {/* 상·하단 달의 위상 */}
      <g stroke="url(#tarot-back-gold)" fill="none" strokeWidth="1.1">
        <circle cx="110" cy="54" r="9" />
        <path d="M113 45.5 A9 9 0 0 0 113 62.5 A6.5 9 0 0 1 113 45.5 Z" fill="url(#tarot-back-gold)" opacity="0.85" />
        <circle cx="110" cy="276" r="9" />
        <path d="M107 267.5 A9 9 0 0 1 107 284.5 A6.5 9 0 0 0 107 267.5 Z" fill="url(#tarot-back-gold)" opacity="0.85" />
      </g>

      {/* 중앙 8각 별 & 기하 로제트 */}
      <g transform="translate(110,165)" stroke="url(#tarot-back-gold)" fill="none">
        <circle r="54" strokeWidth="1.1" />
        <circle r="45" strokeWidth="0.7" strokeDasharray="2 3" />
        <circle r="24" strokeWidth="1" />
        <polygon points="0,-42 9,-9 42,0 9,9 0,42 -9,9 -42,0 -9,-9" strokeWidth="1.2" fill="#e2c27a" fillOpacity="0.14" />
        <polygon points="-26,-26 0,-11 26,-26 11,0 26,26 0,11 -26,26 -11,0" strokeWidth="1" />
        <circle r="5" fill="url(#tarot-back-gold)" />
      </g>

      {/* 좌우 보태니컬 잎 줄기 */}
      <g stroke="url(#tarot-back-gold)" fill="none" strokeWidth="1" opacity="0.8">
        <path d="M44 165 C52 130 62 110 74 96" />
        <path d="M44 165 C52 200 62 220 74 234" />
        <path d="M176 165 C168 130 158 110 146 96" />
        <path d="M176 165 C168 200 158 220 146 234" />
      </g>
    </svg>
  );
}

function ArcanaEmblem({ id, gold, ink }: { id: number; gold: string; ink: string }) {
  switch (id) {
    case 0: // The Fool — 벼랑 위 태양과 들꽃
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="145" cy="96" r="16" fill={gold} fillOpacity="0.18" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="145" y1="96" x2={145 + Math.cos((a * Math.PI) / 180) * 26} y2={96 + Math.sin((a * Math.PI) / 180) * 26} opacity="0.65" />
          ))}
          <path d="M46 218 L92 178 L114 196 L124 228" />
          <path d="M104 148 Q112 124 128 116" stroke={ink} />
          <circle cx="131" cy="114" r="5" fill={ink} fillOpacity="0.25" stroke={ink} />
          <path d="M98 164 C90 152 96 138 104 148 C112 138 118 152 110 164 Z" fill={gold} fillOpacity="0.25" />
          <path d="M62 122 Q74 114 84 122" opacity="0.8" />
        </g>
      );
    case 1: // The Magician — 무한대와 4원소
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M84 96 C84 84 102 84 110 96 C118 108 136 108 136 96 C136 84 118 84 110 96 C102 108 84 108 84 96 Z" stroke={ink} strokeWidth="1.8" />
          <line x1="110" y1="116" x2="110" y2="206" strokeWidth="2" />
          <polygon points="110,110 105,120 115,120" fill={gold} />
          <circle cx="72" cy="144" r="11" fill={gold} fillOpacity="0.18" />
          <polygon points="148,133 158,153 138,153" fill={gold} fillOpacity="0.18" />
          <path d="M62 184 Q72 200 82 184 Z" fill={ink} fillOpacity="0.2" stroke={ink} />
          <path d="M138 188 L158 188 M148 176 L148 202" stroke={ink} />
        </g>
      );
    case 2: // The High Priestess — 두 기둥과 초승달
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <rect x="58" y="96" width="16" height="122" rx="3" fill={ink} fillOpacity="0.14" />
          <rect x="146" y="96" width="16" height="122" rx="3" fill={gold} fillOpacity="0.16" />
          <text x="66" y="160" textAnchor="middle" fill={ink} fontSize="12" stroke="none">B</text>
          <text x="154" y="160" textAnchor="middle" fill={gold} fontSize="12" stroke="none">J</text>
          <circle cx="110" cy="134" r="18" fill={gold} fillOpacity="0.2" />
          <path d="M90 194 A24 24 0 0 0 130 194 A18 18 0 0 1 90 194 Z" fill={ink} fillOpacity="0.35" stroke={ink} />
          <path d="M84 212 Q110 204 136 212" opacity="0.7" />
        </g>
      );
    case 3: // The Empress — 12별 왕관과 보리·금성
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          {[...Array(7)].map((_, i) => {
            const a = ((-150 + i * 20) * Math.PI) / 180;
            return <circle key={i} cx={110 + Math.cos(a) * 44} cy={126 + Math.sin(a) * 44} r="2.3" fill={ink} stroke="none" />;
          })}
          <circle cx="110" cy="144" r="22" fill={gold} fillOpacity="0.18" />
          <line x1="110" y1="166" x2="110" y2="208" strokeWidth="1.8" />
          <line x1="94" y1="188" x2="126" y2="188" strokeWidth="1.8" />
          <path d="M68 210 Q80 184 74 162 M152 210 Q140 184 146 162" opacity="0.85" />
        </g>
      );
    case 4: // The Emperor — 왕관과 보주·홀
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M72 132 L82 98 L100 116 L110 92 L120 116 L138 98 L148 132 Z" fill={gold} fillOpacity="0.22" />
          <rect x="74" y="138" width="72" height="72" rx="8" strokeOpacity="0.7" />
          <circle cx="110" cy="174" r="16" fill={ink} fillOpacity="0.2" stroke={ink} />
          <path d="M110 148 V198 M94 174 H126" stroke={ink} />
        </g>
      );
    case 5: // The Hierophant — 교차된 열쇠
      return (
        <g stroke={gold} fill="none" strokeWidth="1.6" strokeLinecap="round">
          <line x1="110" y1="86" x2="110" y2="132" />
          <line x1="98" y1="96" x2="122" y2="96" />
          <line x1="92" y1="108" x2="128" y2="108" />
          <line x1="88" y1="120" x2="132" y2="120" />
          <g transform="rotate(-35 110 176)">
            <circle cx="110" cy="144" r="10" fill={gold} fillOpacity="0.2" />
            <line x1="110" y1="154" x2="110" y2="210" />
            <path d="M110 198 H120 M110 206 H118" />
          </g>
          <g transform="rotate(35 110 176)">
            <circle cx="110" cy="144" r="10" stroke={ink} fill={ink} fillOpacity="0.18" />
            <line x1="110" y1="154" x2="110" y2="210" stroke={ink} />
            <path d="M110 198 H100 M110 206 H102" stroke={ink} />
          </g>
        </g>
      );
    case 6: // The Lovers — 두 빛의 고리와 태양
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="110" cy="108" r="18" fill={gold} fillOpacity="0.24" />
          <path d="M110 82 V88 M110 128 V134 M84 108 H90 M130 108 H136 M92 90 L97 95 M123 121 L128 126 M128 90 L123 95 M97 121 L92 126" />
          <circle cx="94" cy="176" r="24" stroke={ink} fill={ink} fillOpacity="0.12" />
          <circle cx="126" cy="176" r="24" fill={gold} fillOpacity="0.16" />
          <polygon points="110,162 115,176 110,190 105,176" fill={ink} fillOpacity="0.45" stroke="none" />
        </g>
      );
    case 7: // The Chariot — 날개 달린 별과 방패
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M74 114 L146 114 L140 174 Q110 206 80 174 Z" fill={gold} fillOpacity="0.16" />
          <polygon points="110,124 116,142 135,142 120,153 125,171 110,160 95,171 100,153 85,142 104,142" stroke={ink} fill={ink} fillOpacity="0.22" />
          <circle cx="66" cy="196" r="16" />
          <circle cx="154" cy="196" r="16" />
          <path d="M52 146 Q42 132 58 128 M168 146 Q178 132 162 128" opacity="0.8" />
        </g>
      );
    case 8: // Strength — 무한대와 사자 문양
      return (
        <g stroke={gold} fill="none" strokeWidth="1.6" strokeLinecap="round">
          <path d="M86 102 C86 90 102 90 110 102 C118 114 134 114 134 102 C134 90 118 90 110 102 C102 114 86 114 86 102 Z" stroke={ink} />
          <circle cx="110" cy="166" r="34" strokeDasharray="5 3" />
          <circle cx="110" cy="166" r="22" fill={gold} fillOpacity="0.2" />
          <path d="M98 164 Q110 146 122 164 Q110 186 98 164 Z" stroke={ink} fill={ink} fillOpacity="0.2" />
        </g>
      );
    case 9: // The Hermit — 별이 담긴 등불과 산맥
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M110 86 V100" />
          <polygon points="94,104 126,104 134,154 86,154" fill={gold} fillOpacity="0.16" />
          <polygon points="110,114 122,138 98,138" stroke={ink} />
          <polygon points="110,144 122,120 98,120" stroke={ink} />
          <path d="M52 214 L88 176 L112 198 L138 170 L168 214" opacity="0.85" />
        </g>
      );
    case 10: // Wheel of Fortune — 8살 운명의 수레바퀴
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="110" cy="154" r="44" fill={gold} fillOpacity="0.14" />
          <circle cx="110" cy="154" r="32" strokeDasharray="4 3" />
          <circle cx="110" cy="154" r="10" fill={ink} fillOpacity="0.3" stroke={ink} />
          {[0, 45, 90, 135].map((a) => {
            const rad = (a * Math.PI) / 180;
            return (
              <line
                key={a}
                x1={110 - Math.cos(rad) * 44}
                y1={154 - Math.sin(rad) * 44}
                x2={110 + Math.cos(rad) * 44}
                y2={154 + Math.sin(rad) * 44}
              />
            );
          })}
          {[
            [62, 102],
            [158, 102],
            [62, 206],
            [158, 206],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill={ink} stroke="none" opacity="0.7" />
          ))}
        </g>
      );
    case 11: // Justice — 천칭과 수직 검
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="110" y1="88" x2="110" y2="212" stroke={ink} strokeWidth="2" />
          <polygon points="110,82 105,94 115,94" fill={ink} stroke="none" />
          <line x1="94" y1="194" x2="126" y2="194" stroke={ink} strokeWidth="2" />
          <line x1="66" y1="130" x2="154" y2="130" strokeWidth="1.8" />
          <path d="M66 130 L54 166 H78 Z M54 166 Q66 178 78 166" fill={gold} fillOpacity="0.18" />
          <path d="M154 130 L142 166 H166 Z M142 166 Q154 178 166 166" fill={gold} fillOpacity="0.18" />
        </g>
      );
    case 12: // The Hanged Man — 역방향 후광과 나뭇가지
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <line x1="60" y1="102" x2="160" y2="102" strokeWidth="2.2" />
          <line x1="110" y1="102" x2="110" y2="164" />
          <circle cx="110" cy="186" r="22" stroke={ink} strokeDasharray="3 3" />
          <circle cx="110" cy="186" r="11" fill={gold} fillOpacity="0.28" />
          <path d="M72 102 Q76 116 64 122 M148 102 Q144 116 156 122" opacity="0.8" />
        </g>
      );
    case 13: // Death — 지평선 위로 뜨는 새벽 해와 5잎 장미
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <line x1="48" y1="194" x2="172" y2="194" />
          <path d="M76 194 A34 34 0 0 1 144 194" fill={gold} fillOpacity="0.24" />
          {[-60, -30, 0, 30, 60].map((a) => {
            const rad = ((a - 90) * Math.PI) / 180;
            return <line key={a} x1={110 + Math.cos(rad) * 40} y1={194 + Math.sin(rad) * 40} x2={110 + Math.cos(rad) * 54} y2={194 + Math.sin(rad) * 54} />;
          })}
          <circle cx="110" cy="112" r="16" stroke={ink} fill={ink} fillOpacity="0.14" />
          <circle cx="110" cy="112" r="5" fill={ink} />
        </g>
      );
    case 14: // Temperance — 두 성배 사이 흐르는 물결
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M66 106 H96 L88 134 H74 Z" fill={gold} fillOpacity="0.2" />
          <path d="M124 176 H154 L146 204 H132 Z" fill={gold} fillOpacity="0.2" />
          <path d="M88 134 C116 142 104 168 134 176" stroke={ink} strokeWidth="2" />
          <path d="M84 142 C110 150 98 176 128 182" stroke={ink} opacity="0.6" />
          <polygon points="110,94 120,112 100,112" fill={gold} fillOpacity="0.2" />
        </g>
      );
    case 15: // The Devil — 사슬과 역오각별
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="110" cy="136" r="34" strokeOpacity="0.65" />
          <polygon points="110,166 91,112 138,145 82,145 129,112" stroke={ink} fill={ink} fillOpacity="0.14" />
          <ellipse cx="92" cy="194" rx="14" ry="7" />
          <ellipse cx="128" cy="194" rx="14" ry="7" />
          <line x1="104" y1="194" x2="116" y2="194" stroke={ink} />
        </g>
      );
    case 16: // The Tower — 번개와 왕관 탑
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="88" y="130" width="44" height="84" rx="2" fill={gold} fillOpacity="0.15" />
          <path d="M84 122 L92 106 L110 116 L128 106 L136 122 Z" transform="rotate(-12 110 114)" stroke={ink} fill={ink} fillOpacity="0.2" />
          <path d="M156 86 L126 116 L140 120 L108 152" stroke={ink} strokeWidth="2.2" />
          <line x1="104" y1="154" x2="104" y2="168" />
          <line x1="116" y1="176" x2="116" y2="190" />
        </g>
      );
    case 17: // The Star — 8각 북극성과 일곱 별, 물결
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <polygon points="110,90 117,122 149,129 117,136 110,168 103,136 71,129 103,122" fill={ink} fillOpacity="0.25" stroke={ink} />
          {[
            [68, 102],
            [152, 102],
            [62, 152],
            [158, 152],
            [86, 174],
            [134, 174],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.8" fill={gold} stroke="none" />
          ))}
          <path d="M58 196 Q84 186 110 196 T162 196" opacity="0.9" />
          <path d="M68 210 Q90 202 110 210 T152 210" opacity="0.65" />
        </g>
      );
    case 18: // The Moon — 그믐달과 두 망루
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="110" cy="118" r="28" fill={gold} fillOpacity="0.16" />
          <path d="M116 92 A26 26 0 0 0 116 144 A18 26 0 0 1 116 92 Z" fill={ink} fillOpacity="0.35" stroke={ink} />
          <rect x="54" y="156" width="18" height="54" rx="2" fill={gold} fillOpacity="0.14" />
          <rect x="148" y="156" width="18" height="54" rx="2" fill={gold} fillOpacity="0.14" />
          <path d="M110 212 Q102 190 114 172 Q122 158 110 150" stroke={ink} />
        </g>
      );
    case 19: // The Sun — 16줄기 빛나는 태양
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="110" cy="152" r="28" fill={gold} fillOpacity="0.3" stroke={ink} />
          <circle cx="110" cy="152" r="16" strokeOpacity="0.7" />
          {[...Array(16)].map((_, i) => {
            const rad = (i * 22.5 * Math.PI) / 180;
            const outer = i % 2 === 0 ? 58 : 46;
            return (
              <line
                key={i}
                x1={110 + Math.cos(rad) * 32}
                y1={152 + Math.sin(rad) * 32}
                x2={110 + Math.cos(rad) * outer}
                y2={152 + Math.sin(rad) * outer}
                stroke={i % 2 === 0 ? ink : gold}
              />
            );
          })}
        </g>
      );
    case 20: // Judgement — 날개와 나팔의 울림
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M110 120 Q82 96 54 114 Q74 136 98 134" fill={ink} fillOpacity="0.16" stroke={ink} />
          <path d="M110 120 Q138 96 166 114 Q146 136 122 134" fill={ink} fillOpacity="0.16" stroke={ink} />
          <polygon points="106,104 114,104 122,172 98,172" fill={gold} fillOpacity="0.22" />
          <path d="M84 188 Q110 202 136 188 M74 204 Q110 220 146 204" opacity="0.85" />
        </g>
      );
    default: // 21: The World — 월계관과 중심 별
      return (
        <g stroke={gold} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <ellipse cx="110" cy="154" rx="34" ry="50" fill={gold} fillOpacity="0.12" />
          <ellipse cx="110" cy="154" rx="28" ry="44" strokeDasharray="5 4" />
          <polygon points="110,126 116,148 138,154 116,160 110,182 104,160 82,154 104,148" fill={ink} fillOpacity="0.3" stroke={ink} />
          {[
            [64, 102],
            [156, 102],
            [64, 206],
            [156, 206],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.5" fill={ink} stroke="none" opacity="0.75" />
          ))}
        </g>
      );
  }
}

export function TarotCardFrontArt({
  card,
  reversed,
}: {
  card: TarotCard;
  reversed: boolean;
}) {
  const token = PALETTE_TOKENS[card.palette];
  const gradId = `tarot-bg-${card.id}`;
  const haloId = `tarot-halo-${card.id}`;

  return (
    <svg
      viewBox="0 0 220 330"
      className="tarot-svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={token.bgTop} />
          <stop offset="100%" stopColor={token.bgBottom} />
        </linearGradient>
        <radialGradient id={haloId} cx="50%" cy="46%" r="44%">
          <stop offset="0%" stopColor={token.glow} stopOpacity="0.32" />
          <stop offset="100%" stopColor={token.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="220" height="330" rx="14" fill={`url(#${gradId})`} />
      <rect
        x="9"
        y="9"
        width="202"
        height="312"
        rx="10"
        fill="none"
        stroke={token.accent}
        strokeWidth="1.4"
      />
      <rect
        x="15"
        y="15"
        width="190"
        height="300"
        rx="7"
        fill="none"
        stroke={token.accent}
        strokeWidth="0.7"
        opacity="0.7"
      />

      {/* 상단 아치 & 로마 숫자 */}
      <path
        d="M28 56 Q110 24 192 56 L192 252 Q110 270 28 252 Z"
        fill="none"
        stroke={token.accent}
        strokeWidth="0.9"
        opacity="0.75"
      />
      <circle cx="110" cy="152" r="76" fill={`url(#${haloId})`} />

      <text
        x="110"
        y="36"
        textAnchor="middle"
        fill={token.accent}
        fontSize="12"
        fontWeight="700"
        letterSpacing="3"
      >
        {card.numeral}
      </text>

      {/* 중앙 심볼 일러스트 (역방향 시 180도 회전) */}
      <g transform={reversed ? "rotate(180 110 154)" : undefined}>
        <ArcanaEmblem id={card.id} gold={token.accent} ink={token.ink} />
      </g>

      {/* 하단 카드 이름 배너 */}
      <line x1="36" y1="268" x2="184" y2="268" stroke={token.accent} strokeWidth="0.7" opacity="0.65" />
      <text
        x="110"
        y="289"
        textAnchor="middle"
        fill={token.ink}
        fontSize="16"
        fontWeight="600"
      >
        {card.nameKo}
      </text>
      <text
        x="110"
        y="305"
        textAnchor="middle"
        fill={token.accent}
        fontSize="8.2"
        letterSpacing="2.2"
      >
        {card.nameEn}
      </text>
    </svg>
  );
}
