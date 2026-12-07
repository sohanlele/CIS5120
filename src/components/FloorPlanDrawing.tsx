const furn = { fill: '#fff', stroke: '#e0e0e0', strokeWidth: 2 };
const label = { fontFamily: '"DM Sans", sans-serif', fontWeight: 600, fontSize: 16, fill: '#232323' };
const small = { fontFamily: '"DM Sans", sans-serif', fontSize: 12, fill: '#656565' };
const footerText = { fontFamily: '"DM Sans", sans-serif', fontSize: 12, fill: '#656565' };

/** The floor plan drawing, in the 640×530 units of floorPlan.ts. `layoutId` is accepted for callers; there is one layout. */
export function FloorPlanDrawing({ showFooter = true }: { showFooter?: boolean; layoutId?: string }) {
  return <WalkthroughPlanDrawing showFooter={showFooter} />;
}

/**
 * Approximate layout of the spaces visible in the walkthrough video. Not to scale: no measurements,
 * no compass, and nothing drawn that the video doesn't show (the bathroom is never entered).
 */
function WalkthroughPlanDrawing({ showFooter }: { showFooter: boolean }) {
  return (
    <svg viewBox="0 0 640 530" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Approximate layout, not to scale: bedroom, living room, laundry closet, dining area and kitchen">
      {/* floors */}
      <rect x="20" y="20" width="230" height="250" fill="#fafafa" />
      <rect x="250" y="20" width="370" height="460" fill="#fafafa" />
      <rect x="170" y="270" width="80" height="80" fill="#fafafa" />
      {/* open-plan zones: dashed, because the video shows no walls between them */}
      <path d="M254 260 H616 M470 264 V476" stroke="#e0e0e0" strokeWidth="2" strokeDasharray="6 6" fill="none" />
      {/* furniture seen in the video */}
      <rect x="48" y="120" width="112" height="128" rx="6" {...furn} />
      <rect x="58" y="128" width="42" height="22" rx="5" fill="#e0e0e0" />
      <rect x="108" y="128" width="42" height="22" rx="5" fill="#e0e0e0" />
      <rect x="176" y="36" width="62" height="34" rx="3" {...furn} />
      <rect x="580" y="60" width="34" height="130" rx="8" {...furn} />
      <rect x="480" y="90" width="64" height="62" rx="4" fill="none" stroke="#e0e0e0" strokeWidth="2" strokeDasharray="4 4" />
      <rect x="256" y="96" width="16" height="70" rx="2" {...furn} />
      <rect x="182" y="282" width="56" height="27" rx="3" {...furn} />
      <rect x="182" y="311" width="56" height="27" rx="3" {...furn} />
      <rect x="256" y="372" width="56" height="62" rx="4" {...furn} />
      <rect x="582" y="270" width="34" height="206" {...furn} />
      <rect x="584" y="286" width="30" height="40" {...furn} />
      {[[592, 296], [606, 296], [592, 316], [606, 316]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" fill="none" stroke="#e0e0e0" strokeWidth="2" />
      ))}
      <rect x="588" y="350" width="22" height="34" rx="5" {...furn} />
      <rect x="584" y="410" width="30" height="60" rx="4" {...furn} />
      {/* exterior walls (gaps for windows and the front door) */}
      <path
        d="M70 20 H20 V270 H170 V350 H250 V480 H400 M460 480 H620 V20 H600 M270 20 H250 M200 20 H250"
        stroke="#232323"
        strokeWidth="8"
        strokeLinecap="square"
        fill="none"
      />
      {/* interior walls: bedroom and laundry closet (gaps for their doors) */}
      <path d="M250 20 V205 M250 250 V280 M250 340 V350 M170 270 H250" stroke="#232323" strokeWidth="5" fill="none" />
      {/* windows */}
      <g stroke="#7c9dd2" strokeWidth="2">
        <line x1="70" y1="17" x2="200" y2="17" />
        <line x1="70" y1="23" x2="200" y2="23" />
        <line x1="270" y1="17" x2="600" y2="17" />
        <line x1="270" y1="23" x2="600" y2="23" />
      </g>
      <g fill="#fafafa">
        <rect x="70" y="18" width="130" height="4" />
        <rect x="270" y="18" width="330" height="4" />
      </g>
      {/* doors */}
      <g stroke="#9aa0a6" fill="none">
        <line x1="250" y1="205" x2="210" y2="205" strokeWidth="2" />
        <path d="M210 205 A40 40 0 0 0 250 245" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="250" y1="280" x2="280" y2="280" strokeWidth="2" />
        <path d="M280 280 A30 30 0 0 1 250 310" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="400" y1="480" x2="400" y2="430" strokeWidth="2" />
        <path d="M400 430 A50 50 0 0 1 450 480" strokeWidth="1.5" strokeDasharray="3 3" />
      </g>
      {/* labels */}
      <text x="92" y="98" {...label}>Bedroom</text>
      <text x="340" y="212" {...label}>Living room</text>
      <text x="318" y="300" {...label}>Dining</text>
      <text x="490" y="300" {...label}>Kitchen</text>
      <text x="176" y="366" {...small}>Laundry</text>
      <text x="398" y="12" {...small}>windows</text>
      <text x="108" y="12" {...small}>window</text>
      <text x="404" y="500" {...small}>door to hallway</text>
      {showFooter && (
        <text x="20" y="521" {...footerText}>
          Approximate layout from the walkthrough · not to scale
        </text>
      )}
    </svg>
  );
}
