import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

const RIDING_WEBP_URL = '/assets/shivaji_riding.webp';
const RIDING_PNG_URL = '/assets/aistudio/Shivaji_Maharaj_riding_horse_out__fcef53f7_a48c16ba.png';
const VICTORY_WEBP_URL = '/assets/shivaji_victory.webp';
const VICTORY_PNG_URL = '/assets/aistudio/Shivaji_Maharaj_horse_riding_vic__771e57d8_20d488fd.png';

const TOTAL_DURATION_MS = 3600;
const FADE_OUT_MS = 420;

const EMBERS = [
  { id: 1, left: '14%', bottom: '8%', size: '3px', delay: '0.15s', dur: '2.9s', dx: '18px', dy: '-56vh' },
  { id: 2, left: '25%', bottom: '4%', size: '4px', delay: '0.45s', dur: '3.0s', dx: '-14px', dy: '-62vh' },
  { id: 3, left: '36%', bottom: '9%', size: '2.5px', delay: '0.85s', dur: '2.6s', dx: '20px', dy: '-50vh' },
  { id: 4, left: '46%', bottom: '5%', size: '3.5px', delay: '0.3s', dur: '3.2s', dx: '-16px', dy: '-66vh' },
  { id: 5, left: '55%', bottom: '6%', size: '3px', delay: '1.1s', dur: '2.5s', dx: '16px', dy: '-62vh' },
  { id: 6, left: '64%', bottom: '11%', size: '4px', delay: '0.6s', dur: '2.9s', dx: '-22px', dy: '-58vh' },
  { id: 7, left: '74%', bottom: '7%', size: '3px', delay: '1.3s', dur: '2.3s', dx: '18px', dy: '-52vh' },
  { id: 8, left: '84%', bottom: '8%', size: '3.5px', delay: '0.25s', dur: '3.1s', dx: '-18px', dy: '-60vh' },
  { id: 9, left: '31%', bottom: '2%', size: '3.5px', delay: '1.45s', dur: '2.2s', dx: '24px', dy: '-60vh' },
  { id: 10, left: '69%', bottom: '3%', size: '3px', delay: '1.6s', dur: '2.0s', dx: '-16px', dy: '-64vh' },
] as const;

interface EntranceSplashProps {
  onComplete?: () => void;
}

export function EntranceSplash({ onComplete }: EntranceSplashProps) {
  const completedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isExiting, setIsExiting] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsExiting(true);
    fadeTimerRef.current = window.setTimeout(() => {
      setIsVisible(false);
      onComplete?.();
    }, FADE_OUT_MS);
  }, [onComplete]);

  useEffect(() => {
    if (!isVisible) {
      onComplete?.();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const autoTimer = window.setTimeout(() => {
      finishIntro();
    }, TOTAL_DURATION_MS - FADE_OUT_MS);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(autoTimer);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, [isVisible, onComplete, finishIntro]);

  if (!isVisible) return null;

  return (
    <div
      className={`hero-entrance-overlay${isExiting ? ' exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Shivaji Maharaj riding horse and raising sword entrance animation"
    >
      <div className="hero-entrance-aura" aria-hidden="true" />
      <div className="hero-entrance-dust" aria-hidden="true" />

      <picture className="hero-entrance-picture">
        <source srcSet={RIDING_WEBP_URL} type="image/webp" />
        <img
          src={RIDING_PNG_URL}
          alt=""
          aria-hidden="true"
          width={720}
          height={1280}
          decoding="async"
          fetchPriority="high"
          className="hero-entrance-frame hero-entrance-front"
        />
      </picture>

      <picture className="hero-entrance-picture">
        <source srcSet={VICTORY_WEBP_URL} type="image/webp" />
        <img
          src={VICTORY_PNG_URL}
          alt=""
          aria-hidden="true"
          width={720}
          height={1280}
          decoding="async"
          fetchPriority="high"
          className="hero-entrance-frame hero-entrance-rearing"
        />
      </picture>

      <div className="hero-entrance-sword-flash" aria-hidden="true" />

      <div className="hero-entrance-embers" aria-hidden="true">
        {EMBERS.map((ember) => (
          <span
            key={ember.id}
            className="hero-entrance-ember"
            style={
              {
                left: ember.left,
                bottom: ember.bottom,
                width: ember.size,
                height: ember.size,
                '--ember-dx': ember.dx,
                '--ember-dy': ember.dy,
                animationDelay: ember.delay,
                animationDuration: ember.dur,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <button type="button" className="hero-entrance-skip" onClick={finishIntro}>
        Skip
      </button>
    </div>
  );
}
