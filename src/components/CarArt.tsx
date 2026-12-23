/** Ilustração própria de um hatch compacto, usada enquanto não há foto do carro. */
export function CarArt() {
  return (
    <svg viewBox="0 0 400 220" role="img" aria-label="Ilustração de um hatch compacto" className="car-art">
      <ellipse cx="200" cy="186" rx="170" ry="12" fill="#000" opacity=".5" />
      <path d="M38 160 L44 122 Q50 108 78 104 L126 62 Q134 54 152 53 L272 53 Q298 54 312 68 L346 108 Q362 114 362 132 L360 164 Q358 172 348 172 L48 172 Q38 170 38 160Z" fill="#c9cdd6" />
      <path d="M138 66 Q144 62 154 62 L204 62 L204 104 L96 104Z M216 62 L270 62 Q290 63 300 74 L324 104 L216 104Z" fill="#232733" />
      <path d="M44 128 L84 122 L80 136 L44 138Z" fill="#ffe9b0" />
      <rect x="344" y="120" width="16" height="26" rx="5" fill="#e0453c" />
      <g fill="#14161c" stroke="#8b92a3" strokeWidth="9">
        <circle cx="108" cy="170" r="27" />
        <circle cx="296" cy="170" r="27" />
      </g>
    </svg>
  );
}
