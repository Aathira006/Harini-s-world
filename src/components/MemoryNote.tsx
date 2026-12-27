import { X } from 'lucide-react';
import { MemoryItem } from '../world/storyData';

interface MemoryNoteProps {
  memory: MemoryItem;
  onClose: () => void;
}

export function MemoryNote({ memory, onClose }: MemoryNoteProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-8 z-40 flex justify-center px-4 pointer-events-none"
      role="dialog"
      aria-label={memory.title}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-6 pointer-events-auto animate-gentle-fade-up parchment-sheet relative overflow-hidden"
      >
        <div className="parchment-grain absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#755a3c] font-display font-medium">
                {memory.place}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#2d2116] mt-0.5 leading-snug">
                {memory.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close memory"
              className="p-2 rounded-full text-[#6a5239] hover:text-[#2b2016] hover:bg-[#d8c7ab]/45 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-3 font-body text-[15px] leading-relaxed text-[#332519]">
            {memory.text}
          </p>
        </div>
      </div>
    </div>
  );
}
