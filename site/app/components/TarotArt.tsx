/**
 * 카드 뒷면: 식물·천체 문양의 금박 필리그리 일러스트.
 * 앞면 카드(크림·세이지 그린·금빛 톤)와 짝을 이루는 딥포레스트 그린 + 골드 디자인.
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
          <stop offset="0%" stopColor="#e5c57c" stopOpacity="0.34" />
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

      <circle cx="110" cy="165" r="76" fill="url(#tarot-back-halo)" />
      <path
        d="M34 62 Q110 18 186 62 L186 268 Q110 312 34 268 Z"
        fill="none"
        stroke="url(#tarot-back-gold)"
        strokeWidth="1"
        opacity="0.85"
      />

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

      <g stroke="url(#tarot-back-gold)" fill="none" strokeWidth="1.1">
        <circle cx="110" cy="54" r="9" />
        <path
          d="M113 45.5 A9 9 0 0 0 113 62.5 A6.5 9 0 0 1 113 45.5 Z"
          fill="url(#tarot-back-gold)"
          opacity="0.85"
        />
        <circle cx="110" cy="276" r="9" />
        <path
          d="M107 267.5 A9 9 0 0 1 107 284.5 A6.5 9 0 0 0 107 267.5 Z"
          fill="url(#tarot-back-gold)"
          opacity="0.85"
        />
      </g>

      <g transform="translate(110,165)" stroke="url(#tarot-back-gold)" fill="none">
        <circle r="54" strokeWidth="1.1" />
        <circle r="45" strokeWidth="0.7" strokeDasharray="2 3" />
        <circle r="24" strokeWidth="1" />
        <polygon
          points="0,-42 9,-9 42,0 9,9 0,42 -9,9 -42,0 -9,-9"
          strokeWidth="1.2"
          fill="#e2c27a"
          fillOpacity="0.14"
        />
        <polygon points="-26,-26 0,-11 26,-26 11,0 26,26 0,11 -26,26 -11,0" strokeWidth="1" />
        <circle r="5" fill="url(#tarot-back-gold)" />
      </g>

      <g stroke="url(#tarot-back-gold)" fill="none" strokeWidth="1" opacity="0.8">
        <path d="M44 165 C52 130 62 110 74 96" />
        <path d="M44 165 C52 200 62 220 74 234" />
        <path d="M176 165 C168 130 158 110 146 96" />
        <path d="M176 165 C168 200 158 220 146 234" />
      </g>
    </svg>
  );
}
