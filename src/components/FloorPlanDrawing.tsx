// Sample floor plan drawn from the Figma component (117:1919, 640×530 units).
export function FloorPlanDrawing({ showFooter = true }: { showFooter?: boolean }) {
  const furn = { fill: '#fff', stroke: '#d9d3c9', strokeWidth: 2 };
  const label = { fontFamily: 'Plus Jakarta Sans, Inter, sans-serif', fontWeight: 600, fontSize: 16, fill: '#1c2024' };
  const dims = { fontFamily: 'Inter, sans-serif', fontSize: 12, fill: '#545b64' };
  const small = { fontFamily: 'Inter, sans-serif', fontSize: 12, fill: '#445060' };
  return (
    <svg viewBox="0 0 640 530" preserveAspectRatio="xMidYMid meet" aria-label="Sample floor plan: bedroom, closet, bath, entry, living room and kitchen" role="img">
      <rect x="20" y="20" width="600" height="460" fill="#fbf9f6" />
      {/* furniture */}
      <rect x="36" y="44" width="124" height="150" rx="6" {...furn} />
      <rect x="46" y="52" width="48" height="26" rx="5" fill="#d9d3c9" />
      <rect x="102" y="52" width="48" height="26" rx="5" fill="#d9d3c9" />
      <rect x="196" y="30" width="98" height="30" rx="3" {...furn} />
      <circle cx="245" cy="78" r="11" {...furn} />
      <rect x="58" y="408" width="176" height="52" rx="10" {...furn} />
      <rect x="90" y="300" width="130" height="86" rx="4" fill="none" stroke="#d9d3c9" strokeWidth="2" strokeDasharray="4 4" />
      <rect x="250" y="300" width="56" height="56" rx="10" {...furn} />
      <rect x="578" y="292" width="38" height="184" {...furn} />
      <rect x="584" y="338" width="28" height="54" rx="6" {...furn} />
      <rect x="440" y="440" width="138" height="36" {...furn} />
      <rect x="452" y="440" width="54" height="36" {...furn} />
      {[[466, 452], [492, 452], [466, 466], [492, 466]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="none" stroke="#d9d3c9" strokeWidth="2" />
      ))}
      <rect x="348" y="426" width="48" height="50" rx="4" {...furn} />
      <rect x="560" y="28" width="54" height="120" rx="10" {...furn} />
      <ellipse cx="462" cy="48" rx="14" ry="18" {...furn} />
      <rect x="498" y="28" width="40" height="28" rx="6" {...furn} />
      {/* brick wall hatch */}
      {Array.from({ length: 20 }, (_, i) => 230 + i * 12).map((y) => (
        <line key={y} x1="24" y1={y} x2="34" y2={y} stroke="#c9886f" strokeWidth="2" />
      ))}
      {/* exterior walls */}
      <path
        transform="translate(20 20)"
        d="M180 0 L0 0 L0 460 L50 460 M270 0 L600 0 L600 180 M600 230 L600 310 M600 380 L600 460 L250 460 M180 460 L120 460"
        stroke="#1c2024"
        strokeWidth="8"
        strokeLinecap="square"
        fill="none"
      />
      {/* interior walls */}
      <path transform="translate(20 20)" d="M320 0 L320 145 M320 190 L320 200 L0 200 M320 140 L600 140 M420 0 L420 140" stroke="#1c2024" strokeWidth="5" fill="none" />
      <line x1="340" y1="420" x2="340" y2="480" stroke="#1c2024" strokeWidth="5" />
      <line x1="440" y1="160" x2="440" y2="170" stroke="#1c2024" strokeWidth="5" />
      {/* windows */}
      <g stroke="#7fb7c2" strokeWidth="2">
        <line x1="200" y1="17" x2="290" y2="17" />
        <line x1="200" y1="23" x2="290" y2="23" />
        <line x1="617" y1="330" x2="617" y2="400" />
        <line x1="623" y1="330" x2="623" y2="400" />
        <line x1="70" y1="477" x2="140" y2="477" />
        <line x1="70" y1="483" x2="140" y2="483" />
        <line x1="200" y1="477" x2="270" y2="477" />
        <line x1="200" y1="483" x2="270" y2="483" />
      </g>
      <g fill="#fbf9f6">
        <rect x="200" y="18" width="90" height="4" />
        <rect x="618" y="330" width="4" height="70" />
        <rect x="70" y="478" width="70" height="4" />
        <rect x="200" y="478" width="70" height="4" />
      </g>
      {/* doors */}
      <g stroke="#9aa0a6" fill="none">
        <line x1="575" y1="200" x2="620" y2="200" strokeWidth="2" />
        <path transform="translate(575 200)" d="M0 0 C0 11.93 4.74 23.38 13.18 31.82 C21.62 40.26 33.07 45 45 45" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="300" y1="165" x2="340" y2="165" strokeWidth="2" />
        <path transform="translate(300 165)" d="M0 0 C0 10.61 4.21 20.78 11.72 28.28 C19.22 35.79 29.39 40 40 40" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="460" y1="125" x2="460" y2="160" strokeWidth="2" />
        <path transform="translate(460 125)" d="M0 0 C9.28 0 18.18 3.69 24.75 10.25 C31.31 16.82 35 25.72 35 35" strokeWidth="1.5" strokeDasharray="3 3" />
      </g>
      {/* labels */}
      <text x="204" y="131" {...label}>Bedroom</text>
      <text x="218" y="151" {...dims}>11′ × 12′</text>
      <text x="136" y="246" {...label}>Living room</text>
      <text x="157" y="266" {...dims}>14′ × 15′</text>
      <text x="441" y="336" {...label}>Kitchen</text>
      <text x="447" y="356" {...dims}>10′ × 12′</text>
      <text x="487" y="104" {...label}>Bath</text>
      <text x="365" y="94" {...label}>Closet</text>
      <text x="480" y="214" {...label}>Entry</text>
      <text x="268" y="12" {...small}>window</text>
      <text x="632" y="348" {...small} transform="rotate(90 632 348)">window</text>
      <text x="140" y="500" {...small}>windows</text>
      <text x="48" y="300" fontFamily="Inter, sans-serif" fontSize="12" fill="#7e848c" transform="rotate(-90 48 300)">brick wall</text>
      {showFooter && (
        <g>
          <circle cx="40" cy="517" r="8" fill="none" stroke="#545b64" strokeWidth="1.5" />
          <path d="M40 510 L44 520 L40 518 L36 520 Z" fill="#1c2024" transform="rotate(45 40 517)" />
          <text x="56" y="521" fontFamily="Inter, sans-serif" fontWeight={600} fontSize="12" fill="#545b64">N</text>
          <text x="74" y="521" fontFamily="Inter, sans-serif" fontSize="12" fill="#545b64">Sample floor plan from the listing · not to scale</text>
        </g>
      )}
    </svg>
  );
}
