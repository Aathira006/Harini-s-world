import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { NITHEESH_LETTER } from '../world/storyData';

interface LetterModalProps {
  onClose: () => void;
}

type LetterStage = 'closed' | 'unsealing' | 'envelopeOpen' | 'unfolding' | 'open';

const CornerBlossom = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 120 120" className={`pointer-events-none ${className ?? ''}`}>
    <path d="M12 104 Q28 62 72 16" stroke="#6f7c56" strokeWidth="1.5" fill="none" opacity="0.72" />
    <path d="M24 72 Q12 52 19 36" stroke="#6f7c56" strokeWidth="1.15" fill="none" opacity="0.65" />
    <path d="M40 50 Q56 44 74 46" stroke="#857452" strokeWidth="0.9" fill="none" opacity="0.55" />
    <ellipse cx="22" cy="54" rx="4.5" ry="9" transform="rotate(-24 22 54)" fill="#7e8d62" opacity="0.5" />
    <ellipse cx="58" cy="40" rx="4" ry="8" transform="rotate(64 58 40)" fill="#7e8d62" opacity="0.45" />
    <g transform="translate(52,32)">
      <ellipse cx="0" cy="-7.5" rx="4.6" ry="7.2" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="7.2" cy="-2.2" rx="4.6" ry="7.2" transform="rotate(72 7.2 -2.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="4.4" cy="6.2" rx="4.6" ry="7.2" transform="rotate(144 4.4 6.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="-4.4" cy="6.2" rx="4.6" ry="7.2" transform="rotate(-144 -4.4 6.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="-7.2" cy="-2.2" rx="4.6" ry="7.2" transform="rotate(-72 -7.2 -2.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <circle cx="0" cy="0" r="3.2" fill="#d9ad52" />
    </g>
    <g transform="translate(26,80) scale(0.72)">
      <ellipse cx="0" cy="-7.5" rx="4.6" ry="7.2" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="7.2" cy="-2.2" rx="4.6" ry="7.2" transform="rotate(72 7.2 -2.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="4.4" cy="6.2" rx="4.6" ry="7.2" transform="rotate(144 4.4 6.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="-4.4" cy="6.2" rx="4.6" ry="7.2" transform="rotate(-144 -4.4 6.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <ellipse cx="-7.2" cy="-2.2" rx="4.6" ry="7.2" transform="rotate(-72 -7.2 -2.2)" fill="#fffaf0" stroke="#c3b192" strokeWidth="0.65" />
      <circle cx="0" cy="0" r="3.2" fill="#d9ad52" />
    </g>
  </svg>
);

/**
 * Tactile 100% opaque antique vintage sealed letter with genuine physical unfolding:
 * 1. Opens CLOSED as a worn ivory antique envelope sealed with a crimson wax heart seal.
 * 2. Clicking the seal breaks/releases it with a soft golden glow.
 * 3. The upper triangular envelope flap rotates physically backward on its hinge.
 * 4. The folded parchment letter emerges and physically unfolds outward from BOTH top and bottom flaps.
 * 5. Reveals the complete, fully opaque aged ivory sheet with dark sepia-brown ink & floral corner borders.
 */
export function LetterModal({ onClose }: LetterModalProps) {
  const [stage, setStage] = useState<LetterStage>('closed');
  const [flapsUnfolded, setFlapsUnfolded] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const handleBreakSeal = () => {
    if (stage !== 'closed') return;
    setStage('unsealing');
    timersRef.current.push(
      window.setTimeout(() => setStage('envelopeOpen'), 520),
      window.setTimeout(() => {
        setFlapsUnfolded(false);
        setStage('unfolding');
      }, 1260),
      window.setTimeout(() => setFlapsUnfolded(true), 1340),
      window.setTimeout(() => setStage('open'), 2700)
    );
  };

  const isEnvelopePhase = stage === 'closed' || stage === 'unsealing' || stage === 'envelopeOpen';
  const flapOpen = stage === 'envelopeOpen' || stage === 'unfolding' || stage === 'open';
  const unfolded = stage === 'open';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 vintage-perspective"
      style={{ backgroundColor: 'rgba(14, 11, 16, 0.82)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Antique sealed letter from Nitheesh"
    >
      {/* Subtle warm golden candlelight illumination floating behind the letter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[560px] sm:h-[560px] rounded-full animate-golden-halo"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 214, 140, 0.36) 0%, rgba(232, 168, 102, 0.14) 44%, rgba(0, 0, 0, 0) 74%)',
        }}
      />

      {/* PHASE 1–2: Completely CLOSED Antique Vintage Envelope with Wax Heart Seal */}
      {isEnvelopePhase && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleBreakSeal();
          }}
          className="relative flex flex-col items-center cursor-pointer select-none animate-gentle-fade-up"
        >
          <div
            className="relative w-[320px] sm:w-[440px] h-[220px] sm:h-[290px] preserve-3d"
            style={{
              filter: 'drop-shadow(0 28px 42px rgba(8, 6, 10, 0.72))',
            }}
          >
            {/* Outer aged thick antique envelope body (100% opaque ivory parchment) */}
            <div
              className="absolute inset-0 parchment-sheet parchment-edge-worn rounded-[3px] overflow-hidden"
              style={{
                border: '1px solid #b89a6e',
                boxShadow:
                  'inset 0 0 38px rgba(122, 84, 44, 0.28), 0 6px 0 #d5c09e, 0 8px 0 #bfa378',
              }}
            >
              <div className="parchment-grain absolute inset-0" />
              {/* Subtle floral filigree embossed on the envelope corners */}
              <CornerBlossom className="absolute bottom-0 left-0 w-20 h-20 -rotate-90 opacity-65" />
              <CornerBlossom className="absolute bottom-0 right-0 w-20 h-20 rotate-180 opacity-65" />

              {/* Left & right angled paper fold creases giving authentic envelope thickness */}
              <svg
                aria-hidden="true"
                viewBox="0 0 440 290"
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
              >
                <polygon points="0,0 220,162 0,290" fill="rgba(222, 200, 165, 0.42)" stroke="rgba(130,96,58,0.28)" strokeWidth="1" />
                <polygon points="440,0 220,162 440,290" fill="rgba(216, 193, 156, 0.48)" stroke="rgba(130,96,58,0.28)" strokeWidth="1" />
                <polygon points="0,290 220,136 440,290" fill="#eee0c5" stroke="rgba(128,94,56,0.38)" strokeWidth="1.2" />
              </svg>

              {/* Softly rising folded parchment letter glimpsed inside as flap opens */}
              <div
                className="absolute left-5 right-5 sm:left-7 sm:right-7 top-4 bottom-4 parchment-panel-thick border border-[#b89b70] rounded-[2px] transition-transform duration-700 ease-out"
                style={{
                  transform: flapOpen ? 'translateY(-36px)' : 'translateY(8px)',
                  boxShadow: '0 4px 14px rgba(48, 32, 16, 0.28)',
                }}
              >
                <div className="parchment-grain absolute inset-0" />
              </div>

              {/* Subtle bottom ribbon shadow */}
              <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#a88656]/25 to-transparent pointer-events-none" />
            </div>

            {/* Physically hinged TOP TRIANGULAR ENVELOPE FLAP (rotates open backward!) */}
            <div
              className="absolute top-0 inset-x-0 h-[62%] preserve-3d origin-top transition-transform ease-in-out"
              style={{
                transitionDuration: '760ms',
                transform: flapOpen ? 'rotateX(176deg)' : 'rotateX(0deg)',
                zIndex: flapOpen ? 1 : 10,
              }}
            >
              {/* Outer closed face of top flap */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  background:
                    'linear-gradient(180deg, #f3e7d1 0%, #e5d2b3 72%, #d9c29e 100%)',
                  boxShadow: 'inset 0 -8px 20px rgba(108, 76, 40, 0.22)',
                  borderTop: '1px solid #c4a679',
                }}
              >
                <div className="parchment-grain absolute inset-0" />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-3 text-center font-script text-xl sm:text-2xl text-[#6e5236]/80"
                >
                  For Harini
                </div>
              </div>
              {/* Inner lining face seen when flap flips backward */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  transform: 'rotateX(180deg)',
                  background:
                    'linear-gradient(180deg, #e8d8bc 0%, #d4bc96 100%)',
                }}
              />
            </div>

            {/* Antique embossed rose-crimson WAX HEART SEAL holding flap closed */}
            {stage !== 'envelopeOpen' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleBreakSeal();
                }}
                aria-label="Break the wax seal to open the letter"
                className={`absolute left-1/2 top-[59%] z-20 w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${
                  stage === 'unsealing' ? 'animate-seal-break' : '-translate-x-1/2 -translate-y-1/2'
                }`}
                style={{
                  background:
                    'radial-gradient(circle at 34% 30%, #c8525d 0%, #9b2c37 56%, #6a1922 100%)',
                  boxShadow:
                    'inset 0 2px 6px rgba(255, 200, 195, 0.35), inset 0 -4px 8px rgba(48, 8, 14, 0.58), 0 6px 16px rgba(28, 10, 12, 0.6)',
                  border: '2px solid rgba(118, 30, 38, 0.72)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-1.5 rounded-full border border-[#e08b8d]/45"
                />
                {/* Delicate golden-relief embossed heart emblem */}
                <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow-sm" fill="#f3c9a4">
                  <path d="M12 20.5s-7.2-4.6-9.1-9C1.6 8.3 3.8 5 7.2 5c2 0 3.5 1.1 4.8 2.6C13.3 6.1 14.8 5 16.8 5c3.4 0 5.6 3.3 4.3 6.5-1.9 4.4-9.1 9-9.1 9z" />
                </svg>
              </button>
            )}
          </div>

          {/* Discreet close X above envelope */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close sealed letter"
            className="mt-7 font-display italic text-sm sm:text-base tracking-wide text-[#f2e4cc]/90 hover:text-white transition-colors"
            style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.75)' }}
          >
            {stage === 'closed' ? 'Tap the wax seal to open' : 'Opening carefully...'}
          </button>
        </div>
      )}

      {/* PHASE 3–4: Real Physical TOP & BOTTOM Hinged Unfolding Antique Parchment Sheet */}
      {!isEnvelopePhase && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl max-h-[88vh] flex flex-col items-center preserve-3d"
        >
          {/* Physically unfolding 3-panel tri-fold letter (shown during unfolding -> smoothly reveals scrollable full sheet) */}
          {!unfolded && (
            <div
              className="relative w-full max-w-[640px] flex flex-col preserve-3d"
              style={{
                filter: 'drop-shadow(0 28px 54px rgba(6, 5, 8, 0.72))',
              }}
            >
              {/* TOP FOLD PANEL: physically rotates upward open from its bottom seam! */}
              <div
                className="relative h-[135px] sm:h-[160px] parchment-panel-thick origin-bottom preserve-3d transition-transform ease-out"
                style={{
                  transitionDuration: '1150ms',
                  transform: flapsUnfolded ? 'rotateX(0deg)' : 'rotateX(-176deg)',
                  borderTop: '1px solid #b8986c',
                  borderLeft: '1px solid #b8986c',
                  borderRight: '1px solid #b8986c',
                }}
              >
                <div className="parchment-grain absolute inset-0" />
                <div className="parchment-fold-crease-bot absolute inset-x-0 bottom-0 h-8 pointer-events-none" />
                <CornerBlossom className="absolute top-0 left-0 w-16 h-16 opacity-80" />
                <CornerBlossom className="absolute top-0 right-0 w-16 h-16 -scale-x-100 opacity-80" />
                <div className="h-full flex items-end justify-center pb-5 px-10">
                  <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#2b1e12]">
                    {NITHEESH_LETTER.salutation}
                  </h2>
                </div>
              </div>

              {/* CENTER PANEL: solid aged ivory anchor sheet */}
              <div
                className="relative min-h-[160px] sm:min-h-[190px] parchment-sheet px-8 sm:px-14 py-6"
                style={{
                  borderLeft: '1px solid #b8986c',
                  borderRight: '1px solid #b8986c',
                }}
              >
                <div className="parchment-grain absolute inset-0" />
                <div className="parchment-fold-crease-top absolute inset-x-0 top-0 h-6 pointer-events-none" />
                <div className="parchment-fold-crease-bot absolute inset-x-0 bottom-0 h-6 pointer-events-none" />
                <p className="relative font-body text-[15px] sm:text-[16px] leading-[1.78] text-[#2c1f14]">
                  {NITHEESH_LETTER.paragraphs[0]}
                </p>
              </div>

              {/* BOTTOM FOLD PANEL: physically rotates downward open from its top seam! */}
              <div
                className="relative h-[135px] sm:h-[160px] parchment-panel-thick origin-top preserve-3d transition-transform ease-out"
                style={{
                  transitionDuration: '1220ms',
                  transform: flapsUnfolded ? 'rotateX(0deg)' : 'rotateX(176deg)',
                  borderBottom: '1px solid #b8986c',
                  borderLeft: '1px solid #b8986c',
                  borderRight: '1px solid #b8986c',
                }}
              >
                <div className="parchment-grain absolute inset-0" />
                <div className="parchment-fold-crease-top absolute inset-x-0 top-0 h-8 pointer-events-none" />
                <CornerBlossom className="absolute bottom-0 left-0 w-16 h-16 -rotate-90 opacity-80" />
                <CornerBlossom className="absolute bottom-0 right-0 w-16 h-16 rotate-180 opacity-80" />
                <div className="h-full flex flex-col justify-center items-center pt-2 px-10 text-center">
                  <p className="font-display italic text-xl text-[#3b2c1e]">
                    {NITHEESH_LETTER.closing}
                  </p>
                  <p className="font-script text-4xl text-[#2a1d12]">
                    {NITHEESH_LETTER.signature}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Fully unfolded, 100% opaque thick antique ivory parchment letter ready to read & scroll comfortably */}
          {unfolded && (
            <div
              className="relative w-full max-w-2xl max-h-[86vh] parchment-sheet parchment-edge-worn flex flex-col overflow-hidden animate-gentle-fade-in"
              style={{
                opacity: 1,
                border: '1px solid #b69668',
                boxShadow:
                  'inset 0 0 54px rgba(122, 84, 44, 0.28), 0 6px 0 #d5be98, 0 9px 0 #b89a6e, 0 32px 84px rgba(8, 6, 10, 0.78)',
              }}
            >
              {/* Subtle fibrous grain */}
              <div className="parchment-grain absolute inset-0" aria-hidden="true" />

              {/* Subtle realistic horizontal tri-fold creases across the aged sheet */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[30%] h-px bg-[#8f6c43]/20 shadow-[0_1px_4px_rgba(92,64,32,0.12)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[68%] h-px bg-[#8f6c43]/20 shadow-[0_1px_4px_rgba(92,64,32,0.12)]"
              />

              {/* Delicate inner ruled antique frame */}
              <div
                aria-hidden="true"
                className="absolute inset-3.5 sm:inset-5 border border-[#967346]/35 pointer-events-none"
              />

              {/* Botanical floral corner ornaments kept strictly outside the writing column */}
              <CornerBlossom className="absolute top-0 left-0 w-20 h-20 sm:w-24 sm:h-24 opacity-80" />
              <CornerBlossom className="absolute top-0 right-0 w-20 h-20 sm:w-24 sm:h-24 -scale-x-100 opacity-80" />
              <CornerBlossom className="absolute bottom-0 left-0 w-20 h-20 sm:w-24 sm:h-24 -rotate-90 opacity-80" />
              <CornerBlossom className="absolute bottom-0 right-0 w-20 h-20 sm:w-24 sm:h-24 rotate-180 opacity-80" />

              {/* Discreet brass-toned close button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fold and close letter"
                className="absolute top-4 right-4 sm:top-5 sm:right-5 z-10 p-2 rounded-full text-[#5c4328] hover:text-[#2a1d12] hover:bg-[#d8c19d]/60 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Scrollable clean centered sepia-ink writing */}
              <div className="relative overflow-y-auto parchment-scroll px-9 py-12 sm:px-16 sm:py-14">
                <div className="max-w-[52ch] mx-auto">
                  <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#291d12] mb-6">
                    {NITHEESH_LETTER.salutation}
                  </h2>

                  <div className="space-y-4 font-body text-[15px] sm:text-[16px] leading-[1.82] text-[#2d1f14]">
                    {NITHEESH_LETTER.paragraphs.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>

                  <div className="mt-9 pt-4">
                    <p className="font-display italic text-xl text-[#3b2a1b]">
                      {NITHEESH_LETTER.closing}
                    </p>
                    <p className="font-script text-4xl sm:text-5xl text-[#291d12] mt-1">
                      {NITHEESH_LETTER.signature}
                    </p>
                  </div>

                  <div className="mt-9 flex justify-end">
                    <button
                      type="button"
                      onClick={onClose}
                      className="font-display text-base tracking-wide px-5 py-2 rounded-sm border border-[#967346]/55 text-[#362617] hover:bg-[#e1cfa9]/75 transition-colors cursor-pointer"
                    >
                      Fold & return
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
