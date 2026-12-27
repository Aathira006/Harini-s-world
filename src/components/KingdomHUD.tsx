import { useRef, useState } from 'react';
import {
  Compass,
  Moon,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TimeOfDay } from '../world/skyWater';
import { NearbyPrompt, StrollDestination } from '../world/KingdomEngine';

interface KingdomHUDProps {
  timeMode: TimeOfDay;
  onTimeChange: (mode: TimeOfDay) => void;
  muted: boolean;
  onToggleMute: () => void;
  onStroll: (dest: StrollDestination) => void;
  nearby: NearbyPrompt | null;
  onInteract: () => void;
  onVirtualMove: (x: number, y: number) => void;
  hidePrompt: boolean;
}

const PLACES: Array<{ id: StrollDestination; label: string }> = [
  { id: 'meadow', label: 'Meadow' },
  { id: 'bridge', label: 'Bridge & Fountain' },
  { id: 'waterfall', label: 'Waterfall' },
  { id: 'teashop', label: 'Tea Corner' },
  { id: 'tree', label: 'Ancient Tree' },
];

/**
 * Minimal cinematic non-website interface:
 * - Zero permanent website navigation strip blocking the view.
 * - Pure open-world exploration guided naturally by creatures, paths, and butterflies.
 * - Discreet ambient controls (Day/Golden/Night + Sound + hidden optional stroll compass drawer).
 */
export function KingdomHUD({
  timeMode,
  onTimeChange,
  muted,
  onToggleMute,
  onStroll,
  nearby,
  onInteract,
  onVirtualMove,
  hidePrompt,
}: KingdomHUDProps) {
  const [compassOpen, setCompassOpen] = useState(false);
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activeTouch = useRef<number | null>(null);

  const handlePadMove = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    onVirtualMove(dx / maxR, -dy / maxR);
  };

  const resetPad = () => {
    activeTouch.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
    }
    onVirtualMove(0, 0);
  };

  return (
    <>
      {/* Top-Left whisper-quiet branding */}
      <div className="fixed top-5 left-5 sm:left-7 z-20 pointer-events-none select-none">
        <p
          className="font-display text-xl sm:text-2xl font-medium tracking-wide text-[#faf5ea]"
          style={{ textShadow: '0 2px 14px rgba(10, 14, 12, 0.78)' }}
        >
          Harini’s Enchanted Kingdom
        </p>
      </div>

      {/* Contextual quiet interaction whisper when near a creature, keepsake, tea table, or letter */}
      {nearby && !hidePrompt && (
        <div className="fixed inset-x-0 bottom-24 z-20 flex justify-center px-4 pointer-events-none">
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto font-display text-base sm:text-lg tracking-wide px-5 py-2 rounded-full text-[#faf5ea] border border-[#e6d5b2]/55 transition-colors hover:bg-[#3a4a3f] cursor-pointer"
            style={{
              backgroundColor: 'rgba(22, 30, 25, 0.88)',
              boxShadow: '0 8px 24px rgba(8, 12, 10, 0.45)',
            }}
          >
            {nearby.label}
          </button>
        </div>
      )}

      {/* Compact mobile touch thumbstick */}
      {!hidePrompt && (
        <div
          ref={padRef}
          onTouchStart={(e) => {
            if (activeTouch.current !== null) return;
            const t = e.changedTouches[0];
            activeTouch.current = t.identifier;
            handlePadMove(t.clientX, t.clientY);
          }}
          onTouchMove={(e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
              const t = e.changedTouches[i];
              if (t.identifier === activeTouch.current) {
                handlePadMove(t.clientX, t.clientY);
              }
            }
          }}
          onTouchEnd={resetPad}
          onTouchCancel={resetPad}
          aria-label="Touch movement pad"
          className="fixed bottom-20 left-5 z-20 w-20 h-20 rounded-full border border-[#ede2cc]/35 flex items-center justify-center md:hidden touch-none"
          style={{ backgroundColor: 'rgba(20, 28, 24, 0.46)' }}
        >
          <div
            ref={knobRef}
            className="w-8 h-8 rounded-full border border-[#f5ebd6]/65 transition-transform duration-75"
            style={{ backgroundColor: 'rgba(246, 238, 222, 0.34)' }}
          />
        </div>
      )}

      {/* Ultra-minimal discreet ambient corner bar (NO website navigation tab strip!) */}
      <div className="fixed bottom-4 left-5 z-20 flex flex-col items-start gap-2">
        {compassOpen && (
          <div
            className="rounded-xl px-2.5 py-2 border border-[#e0d2b6]/25 flex flex-col gap-0.5 animate-gentle-fade-up"
            style={{
              backgroundColor: 'rgba(20, 27, 23, 0.9)',
              boxShadow: '0 10px 28px rgba(8, 12, 10, 0.5)',
            }}
          >
            {PLACES.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  onStroll(pl.id);
                  setCompassOpen(false);
                }}
                className="text-left px-3 py-1.5 text-xs font-display tracking-wide text-[#f1e7d3] hover:text-white hover:bg-white/10 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                {pl.label}
              </button>
            ))}
          </div>
        )}

        <div
          className="rounded-full px-2 py-1.5 border border-[#e0d2b6]/25 flex items-center gap-1"
          style={{
            backgroundColor: 'rgba(20, 27, 23, 0.82)',
            boxShadow: '0 8px 22px rgba(8, 12, 10, 0.45)',
          }}
        >
          {(
            [
              { id: 'day', icon: Sun, label: 'Daylight' },
              { id: 'golden', icon: Sunset, label: 'Enchanted dusk' },
              { id: 'night', icon: Moon, label: 'Moonlit night' },
            ] as const
          ).map(({ id, icon: Icon, label }) => {
            const active = timeMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTimeChange(id)}
                aria-label={label}
                title={label}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e6d5b2] text-[#221c14]'
                    : 'text-[#dfd3bc] hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}

          <span className="h-3.5 w-px bg-[#dfd1b5]/25 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute ambient music' : 'Mute ambient music'}
            title={muted ? 'Unmute' : 'Mute'}
            className="p-1.5 rounded-full text-[#ebe1cd] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setCompassOpen((v) => !v)}
            aria-label="Toggle gentle path guide"
            title="Path guide"
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              compassOpen
                ? 'bg-[#e6d5b2]/25 text-white'
                : 'text-[#ebe1cd] hover:text-white hover:bg-white/10'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Subtle creator credit & required copyright line */}
      <div
        className="hidden sm:block fixed bottom-4 right-6 z-10 pointer-events-none select-none text-right"
        style={{ textShadow: '0 1px 8px rgba(8, 12, 10, 0.8)' }}
      >
        <p className="font-display italic text-xs text-[#f2e8d4]/90">
          Secretly created with love by Nitheesh ♡
        </p>
        <p className="text-[10px] tracking-wide text-[#dcd1bc]/70 mt-0.5">
          © Built and designed by Pairode
        </p>
      </div>
    </>
  );
}
