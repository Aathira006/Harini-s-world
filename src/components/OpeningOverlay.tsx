import { useEffect, useState } from 'react';

interface OpeningOverlayProps {
  onEnter: () => void;
}

export function OpeningOverlay({ onEnter }: OpeningOverlayProps) {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase(1), 650);
    const t2 = window.setTimeout(() => setPhase(2), 3600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div
      onClick={onEnter}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onEnter();
      }}
      aria-label="Enter Harini's Enchanted Kingdom"
      className="fixed inset-0 z-30 flex flex-col items-center justify-center cursor-pointer select-none px-6 text-center"
      style={{
        background:
          'radial-gradient(ellipse at center, rgba(16, 26, 22, 0.14) 0%, rgba(12, 20, 18, 0.42) 100%)',
      }}
    >
      <div className="max-w-xl">
        <p
          className={`font-display italic text-2xl sm:text-4xl tracking-wide text-[#faf5ea] transition-opacity duration-1000 ${
            phase >= 1 ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ textShadow: '0 2px 18px rgba(10, 16, 14, 0.72)' }}
        >
          A little world... I secretly made for you.
        </p>

        <h1
          className={`mt-5 font-script text-5xl sm:text-7xl text-[#fff8e8] transition-all duration-1000 ${
            phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
          style={{ textShadow: '0 3px 22px rgba(10, 16, 14, 0.75)' }}
        >
          For Harini ♡
        </h1>

        <p
          className={`mt-8 font-display text-sm sm:text-base tracking-[0.22em] text-[#f3ead6] transition-opacity duration-1000 ${
            phase >= 2 ? 'opacity-85' : 'opacity-0'
          }`}
          style={{ textShadow: '0 1px 10px rgba(10, 16, 14, 0.8)' }}
        >
          Tap anywhere to step inside
        </p>
      </div>
    </div>
  );
}
