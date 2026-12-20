// Per-slug cover art for After the Reel. Pure SVG motifs in the brand's warm obsidian palette;
// the title stays in HTML so Arabic shaping, selection and screen readers keep working.
type Motif = 'translate' | 'meeting' | 'lead' | 'prompt' | 'orbit'
type Spec = { motif: Motif; hue: [string, string]; kicker: [string, string] }
const SPECS: Record<string, Spec> = {
  'live-translate-reel': { motif: 'translate', hue: ['#ff924e', '#c55320'], kicker: ['Live translate', 'ترجمة فورية'] },
  'meeting-prompt-reel': { motif: 'meeting', hue: ['#ffbd77', '#ff924e'], kicker: ['Meeting → actions', 'اجتماع ← مهام'] },
  lead: { motif: 'lead', hue: ['#ffcf9a', '#e0702e'], kicker: ['Follow-up', 'متابعة عميل'] },
  meeting: { motif: 'prompt', hue: ['#ffbd77', '#c55320'], kicker: ['Free prompt', 'برومبت مجاني'] },
}
const slugOf = (path: string, id: string) => path.split('/').pop() || id
function hash(s: string) {
  let n = 2166136261
  for (const ch of s) n = Math.imul(n ^ ch.charCodeAt(0), 16777619)
  return Math.abs(n)
}
export function coverSpec(path: string, id: string): Spec {
  const slug = slugOf(path, id)
  if (SPECS[slug]) return SPECS[slug]
  const motifs: Motif[] = ['orbit', 'prompt', 'lead', 'meeting']
  const hues: [string, string][] = [
    ['#ff924e', '#c55320'],
    ['#ffbd77', '#ff924e'],
    ['#ffcf9a', '#e0702e'],
  ]
  const h = hash(slug)
  return { motif: motifs[h % motifs.length], hue: hues[h % hues.length], kicker: ['After the Reel', 'بعد الريل'] }
}
function Art({ motif, a, b, uid }: { motif: Motif; a: string; b: string; uid: string }) {
  const g = 'g' + uid
  const stroke = { stroke: 'url(#' + g + ')', fill: 'none', strokeLinecap: 'round' as const }
  return (
    <svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden className="cover-svg" direction="ltr">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={'r' + uid} cx=".5" cy=".36" r=".62">
          <stop offset="0" stopColor={a} stopOpacity=".34" />
          <stop offset=".55" stopColor={b} stopOpacity=".08" />
          <stop offset="1" stopColor="#0b0a0c" stopOpacity="0" />
        </radialGradient>
        <pattern id={'d' + uid} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#ffffff" opacity=".07" />
        </pattern>
      </defs>
      <rect width="360" height="640" fill="#0b0a0c" />
      <rect width="360" height="640" fill={'url(#d' + uid + ')'} />
      <rect width="360" height="640" fill={'url(#r' + uid + ')'} />
      <g transform="translate(180 300) scale(.88)">
        <g className="cover-motif">
        {motif === 'translate' && (
          <>
            <path d="M-118 -30 A118 118 0 0 1 118 -30" {...stroke} strokeWidth="10" />
            <rect x="-138" y="-46" width="40" height="78" rx="18" fill={'url(#' + g + ')'} />
            <rect x="98" y="-46" width="40" height="78" rx="18" fill={'url(#' + g + ')'} />
            {[-60, -40, -20, 0, 20, 40, 60].map((x, i) => (
              <line key={x} x1={x} x2={x} y1={-[14, 30, 46, 58, 42, 26, 12][i]} y2={[14, 30, 46, 58, 42, 26, 12][i]} {...stroke} strokeWidth="8" />
            ))}
            <g transform="translate(-92 104)">
              <rect width="78" height="52" rx="16" fill="#ffffff10" stroke="#ffffff30" />
              <text x="39" y="35" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800" fontFamily="Manrope,sans-serif">EN</text>
            </g>
            <g transform="translate(14 104)">
              <rect width="78" height="52" rx="16" fill={'url(#' + g + ')'} />
              <text x="39" y="36" textAnchor="middle" fill="#1a0d05" fontSize="26" fontWeight="800" fontFamily="Cairo,sans-serif">ع</text>
            </g>
          </>
        )}
        {motif === 'meeting' && (
          <>
            <rect x="-120" y="-110" width="150" height="190" rx="22" fill="#ffffff08" stroke="#ffffff22" />
            {[-70, -40, -10, 20, 50].map((y, i) => (
              <line key={y} x1="-96" x2={[-10, 6, -30, -2, -46][i]} y1={y} y2={y} stroke="#ffffff38" strokeWidth="8" strokeLinecap="round" />
            ))}
            <path d="M40 -20 L76 -20" {...stroke} strokeWidth="8" />
            <path d="M66 -34 L82 -20 L66 -6" {...stroke} strokeWidth="8" strokeLinejoin="round" />
            <g transform="translate(18 20)">
              <rect width="116" height="140" rx="22" fill="#130d0b" stroke={a} strokeOpacity=".6" />
              {[30, 66, 102].map((y) => (
                <g key={y}>
                  <circle cx="26" cy={y} r="11" fill={'url(#' + g + ')'} />
                  <path d={`M20 ${y} l5 5 l9 -10`} stroke="#1a0d05" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="46" x2="96" y1={y} y2={y} stroke="#ffffff40" strokeWidth="7" strokeLinecap="round" />
                </g>
              ))}
            </g>
          </>
        )}
        {motif === 'lead' && (
          <>
            <path d="M-130 60 C -60 60, -60 -40, 0 -40 S 60 -100, 130 -100" {...stroke} strokeWidth="6" strokeDasharray="2 14" />
            {[
              [-130, 60],
              [0, -40],
              [130, -100],
            ].map(([x, y], i) => (
              <g key={x}>
                <circle cx={x} cy={y} r={i === 2 ? 26 : 18} fill={i === 2 ? 'url(#' + g + ')' : '#0b0a0c'} stroke={a} strokeWidth="5" />
              </g>
            ))}
            <g transform="translate(-60 96)">
              <rect width="120" height="92" rx="20" fill="#ffffff0a" stroke="#ffffff26" />
              <rect width="120" height="26" rx="13" fill={'url(#' + g + ')'} />
              <text x="60" y="72" textAnchor="middle" fill="#fff" fontSize="34" fontWeight="800" fontFamily="Manrope,sans-serif">+3</text>
            </g>
          </>
        )}
        {motif === 'prompt' && (
          <>
            <text x="-150" y="40" fill={'url(#' + g + ')'} fontSize="150" fontWeight="800" fontFamily="Manrope,sans-serif">{'{'}</text>
            <text x="82" y="40" fill={'url(#' + g + ')'} fontSize="150" fontWeight="800" fontFamily="Manrope,sans-serif">{'}'}</text>
            {[-44, -12, 20, 52].map((y, i) => (
              <line key={y} x1="-62" x2={[62, 40, 56, 14][i]} y1={y} y2={y} stroke={i === 0 ? a : '#ffffff40'} strokeWidth="9" strokeLinecap="round" />
            ))}
            <rect x="-48" y="96" width="96" height="40" rx="20" fill={'url(#' + g + ')'} />
            <path d="M-12 116 h24 M2 106 l10 10 l-10 10" stroke="#1a0d05" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {motif === 'orbit' && (
          <>
            <ellipse rx="140" ry="54" {...stroke} strokeWidth="3" transform="rotate(-18)" />
            <ellipse rx="140" ry="54" {...stroke} strokeWidth="3" transform="rotate(42)" opacity=".7" />
            <circle r="46" fill={'url(#' + g + ')'} />
            <circle cx="120" cy="-60" r="10" fill={a} />
          </>
        )}
        </g>
      </g>
    </svg>
  )
}
export default function ReelCover({
  path,
  id,
  title,
  ar,
  compact,
}: {
  path: string
  id: string
  title?: string
  ar: boolean
  compact?: boolean
}) {
  const spec = coverSpec(path, id)
  const uid = String(hash(path + id) % 1e6)
  return (
    <div className={'reel-cover-art' + (compact ? ' is-compact' : '')} aria-hidden>
      <Art motif={spec.motif} a={spec.hue[0]} b={spec.hue[1]} uid={uid} />
      {!compact && (
        <div className="reel-cover-copy">
          <span>{ar ? spec.kicker[1] : spec.kicker[0]}</span>
          {title && <strong>{title}</strong>}
        </div>
      )}
    </div>
  )
}
