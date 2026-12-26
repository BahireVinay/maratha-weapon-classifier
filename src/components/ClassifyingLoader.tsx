import type { CSSProperties } from 'react';

const SPARKS = [
  { id: 1, tx: '-74px', ty: '-64px', rot: '-42deg', scale: 1.1, len: 24 },
  { id: 2, tx: '78px', ty: '-68px', rot: '40deg', scale: 1.2, len: 26 },
  { id: 3, tx: '-50px', ty: '-92px', rot: '-62deg', scale: 0.9, len: 20 },
  { id: 4, tx: '48px', ty: '-96px', rot: '66deg', scale: 1.0, len: 22 },
  { id: 5, tx: '-96px', ty: '-18px', rot: '-12deg', scale: 0.85, len: 18 },
  { id: 6, tx: '98px', ty: '-22px', rot: '14deg', scale: 1.05, len: 20 },
  { id: 7, tx: '-78px', ty: '40px', rot: '26deg', scale: 0.8, len: 16 },
  { id: 8, tx: '84px', ty: '44px', rot: '-24deg', scale: 0.9, len: 18 },
  { id: 9, tx: '-32px', ty: '78px', rot: '68deg', scale: 0.78, len: 15 },
  { id: 10, tx: '34px', ty: '82px', rot: '-65deg', scale: 0.85, len: 16 },
  { id: 11, tx: '-6px', ty: '-104px', rot: '-86deg', scale: 0.95, len: 22 },
  { id: 12, tx: '10px', ty: '94px', rot: '84deg', scale: 0.8, len: 15 },
] as const;

interface ClassifyingLoaderProps {
  progress: number;
}

export function ClassifyingLoader({ progress }: ClassifyingLoaderProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const statusText =
    clamped < 30
      ? 'Preparing artifact image...'
      : clamped < 65
        ? 'Extracting blade, hilt & silhouette contours...'
        : clamped < 92
          ? 'Comparing against 15 Maratha weapon classes...'
          : 'Finalizing classification results...';

  return (
    <section
      className="classifying-panel"
      role="status"
      aria-live="polite"
      aria-label="Classifying weapon image"
    >
      <div className="clash-loop-stage" aria-hidden="true">
        <div className="clash-loop-glow" />

        {/* Looping Maratha Dhal */}
        <div className="clash-loop-dhal">
          <svg
            className="clash-loop-svg"
            viewBox="0 0 280 280"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="loop-dhal-rim-gold" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#fff2b2" />
                <stop offset="28%" stopColor="#e2be52" />
                <stop offset="68%" stopColor="#9f7719" />
                <stop offset="100%" stopColor="#5a400a" />
              </radialGradient>
              <radialGradient id="loop-dhal-dome-steel" cx="36%" cy="32%" r="70%">
                <stop offset="0%" stopColor="#465268" />
                <stop offset="28%" stopColor="#263042" />
                <stop offset="66%" stopColor="#141a26" />
                <stop offset="100%" stopColor="#090c12" />
              </radialGradient>
              <radialGradient id="loop-dhal-boss-gold" cx="34%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#fff7cc" />
                <stop offset="35%" stopColor="#e4be4d" />
                <stop offset="75%" stopColor="#8c6411" />
                <stop offset="100%" stopColor="#452f06" />
              </radialGradient>
              <linearGradient id="loop-dhal-sheen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff8d6" stopOpacity="0" />
                <stop offset="46%" stopColor="#fff8d6" stopOpacity="0" />
                <stop offset="50%" stopColor="#fff8d6" stopOpacity="0.45" />
                <stop offset="54%" stopColor="#fff8d6" stopOpacity="0" />
                <stop offset="100%" stopColor="#fff8d6" stopOpacity="0" />
              </linearGradient>
              <clipPath id="loop-dhal-clip">
                <circle cx="140" cy="140" r="118" />
              </clipPath>
            </defs>

            <circle cx="140" cy="140" r="126" fill="url(#loop-dhal-rim-gold)" />
            <circle cx="140" cy="140" r="121" fill="#3a2a0a" />
            <circle cx="140" cy="140" r="118" fill="url(#loop-dhal-dome-steel)" />
            <circle cx="140" cy="140" r="107" stroke="#d4af37" strokeWidth="2.2" strokeOpacity="0.82" />
            <circle
              cx="140"
              cy="140"
              r="99"
              stroke="#f3d97d"
              strokeWidth="1"
              strokeDasharray="3.5 5"
              strokeOpacity="0.72"
            />
            <circle cx="140" cy="140" r="62" stroke="#d4af37" strokeWidth="1.5" strokeOpacity="0.58" />
            <circle cx="140" cy="140" r="38" stroke="#e8c860" strokeWidth="1.2" strokeOpacity="0.65" />

            <g stroke="#d4af37" strokeOpacity="0.32" strokeWidth="1.2">
              {Array.from({ length: 16 }).map((_, idx) => {
                const angle = (idx * 22.5 * Math.PI) / 180;
                const x1 = 140 + Math.cos(angle) * 38;
                const y1 = 140 + Math.sin(angle) * 38;
                const x2 = 140 + Math.cos(angle) * (idx % 2 === 0 ? 96 : 80);
                const y2 = 140 + Math.sin(angle) * (idx % 2 === 0 ? 96 : 80);
                return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />;
              })}
            </g>

            <g>
              <circle cx="140" cy="140" r="24" fill="#1b2230" stroke="url(#loop-dhal-rim-gold)" strokeWidth="2.5" />
              {Array.from({ length: 8 }).map((_, idx) => (
                <path
                  key={idx}
                  d="M140 120 Q146 130 140 139 Q134 130 140 120 Z"
                  fill="#d4af37"
                  fillOpacity="0.78"
                  transform={`rotate(${idx * 45} 140 140)`}
                />
              ))}
              <circle cx="140" cy="140" r="9.5" fill="url(#loop-dhal-boss-gold)" />
            </g>

            {[
              { cx: 140, cy: 76 },
              { cx: 204, cy: 140 },
              { cx: 140, cy: 204 },
              { cx: 76, cy: 140 },
            ].map((boss, i) => (
              <g key={i}>
                <circle cx={boss.cx} cy={boss.cy} r="18" fill="#0d111a" stroke="#d4af37" strokeWidth="1.8" />
                <circle
                  cx={boss.cx}
                  cy={boss.cy}
                  r="14.5"
                  fill="none"
                  stroke="#f1d574"
                  strokeWidth="1.4"
                  strokeDasharray="2.5 2.5"
                />
                <circle cx={boss.cx} cy={boss.cy} r="11.5" fill="url(#loop-dhal-boss-gold)" />
                <circle cx={boss.cx - 3} cy={boss.cy - 3} r="2.6" fill="#fffbe0" fillOpacity="0.88" />
              </g>
            ))}

            <g clipPath="url(#loop-dhal-clip)">
              <rect
                className="clash-loop-sheen"
                x="0"
                y="0"
                width="280"
                height="280"
                fill="url(#loop-dhal-sheen-grad)"
              />
            </g>
          </svg>
        </div>

        {/* Looping Maratha Talwar */}
        <div className="clash-loop-sword">
          <svg
            className="clash-loop-svg"
            viewBox="0 0 360 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="loop-talwar-blade-steel" x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#f8fbff" />
                <stop offset="32%" stopColor="#cfd8e8" />
                <stop offset="60%" stopColor="#8c9ab0" />
                <stop offset="85%" stopColor="#5a677d" />
                <stop offset="100%" stopColor="#dfe6f2" />
              </linearGradient>
              <linearGradient id="loop-talwar-blade-edge" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                <stop offset="55%" stopColor="#e2ecfa" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#a9b8cf" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="loop-talwar-hilt-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff4bf" />
                <stop offset="35%" stopColor="#dfb744" />
                <stop offset="72%" stopColor="#997014" />
                <stop offset="100%" stopColor="#593e08" />
              </linearGradient>
              <linearGradient id="loop-talwar-grip-dark" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2c1d0d" />
                <stop offset="45%" stopColor="#5c3e18" />
                <stop offset="100%" stopColor="#241608" />
              </linearGradient>
            </defs>

            <g transform="rotate(-14 180 180)">
              <path
                d="M242 252
                   C208 228 164 192 122 142
                   C92 106 66 64 52 24
                   C78 44 114 82 152 124
                   C192 168 232 206 266 228
                   Z"
                fill="url(#loop-talwar-blade-steel)"
                stroke="#323b4a"
                strokeWidth="1.2"
              />
              <path
                d="M242 252
                   C208 228 164 192 122 142
                   C92 106 66 64 52 24"
                stroke="url(#loop-talwar-blade-edge)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M236 226
                   C202 198 162 160 128 118
                   C112 98 98 78 88 60"
                stroke="#58657a"
                strokeWidth="3"
                strokeLinecap="round"
                strokeOpacity="0.65"
              />
              <path
                d="M248 238 C236 228 226 218 218 208"
                stroke="#e3bd4c"
                strokeWidth="2.2"
                strokeLinecap="round"
              />

              <path
                d="M244 226 L262 214 L232 198 Z"
                fill="url(#loop-talwar-hilt-gold)"
                stroke="#4c3507"
                strokeWidth="1"
              />
              <path
                d="M214 274 L292 204"
                stroke="url(#loop-talwar-hilt-gold)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <circle cx="212" cy="276" r="8.5" fill="url(#loop-talwar-hilt-gold)" stroke="#4c3507" strokeWidth="1" />
              <circle cx="294" cy="202" r="8.5" fill="url(#loop-talwar-hilt-gold)" stroke="#4c3507" strokeWidth="1" />
              <path
                d="M217 272 C232 308 268 326 300 302"
                stroke="url(#loop-talwar-hilt-gold)"
                strokeWidth="6.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M258 242 L298 286"
                stroke="url(#loop-talwar-grip-dark)"
                strokeWidth="18"
                strokeLinecap="butt"
              />
              <path
                d="M262 246 L274 235 M273 258 L285 247 M284 270 L296 259"
                stroke="url(#loop-talwar-hilt-gold)"
                strokeWidth="2.5"
              />
              <path
                d="M265 268 L291 245"
                stroke="url(#loop-talwar-hilt-gold)"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <ellipse
                cx="306"
                cy="294"
                rx="24"
                ry="9.5"
                transform="rotate(-42 306 294)"
                fill="url(#loop-talwar-hilt-gold)"
                stroke="#4a3307"
                strokeWidth="1.2"
              />
              <path
                d="M313 301 L326 316"
                stroke="url(#loop-talwar-hilt-gold)"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <circle cx="327" cy="317" r="4" fill="#fff2b2" />
            </g>
          </svg>
        </div>

        {/* Synced Looping Clash Sparks & Shockwave */}
        <div className="clash-loop-impact">
          <div className="clash-loop-shockwave" />
          <div className="clash-loop-flash" />
          <svg className="clash-loop-star" viewBox="0 0 180 180" fill="none">
            <path
              d="M90 8 L98 78 L172 90 L98 102 L90 172 L82 102 L8 90 L82 78 Z"
              fill="#fff7d1"
            />
            <path
              d="M90 36 L95 83 L144 90 L95 97 L90 144 L85 97 L36 90 L85 83 Z"
              fill="#ffffff"
            />
          </svg>
          {SPARKS.map((spark) => (
            <span
              key={spark.id}
              className="clash-loop-spark"
              style={
                {
                  '--spark-tx': spark.tx,
                  '--spark-ty': spark.ty,
                  '--spark-rot': spark.rot,
                  '--spark-scale': spark.scale,
                  '--spark-len': `${spark.len}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="classifying-progress-block">
        <div className="classifying-progress-meta">
          <span className="classifying-status-text">{statusText}</span>
          <span className="classifying-percent">{clamped}%</span>
        </div>
        <div
          className="classifying-progress-track"
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weapon classification progress"
        >
          <div className="classifying-progress-fill" style={{ width: `${clamped}%` }} />
        </div>
      </div>
    </section>
  );
}
