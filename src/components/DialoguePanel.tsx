import { X } from 'lucide-react';
import { CreatureProfile, DialogueChoice } from '../world/storyData';

interface DialoguePanelProps {
  creature: CreatureProfile;
  message: string;
  choices: DialogueChoice[];
  showChoices: boolean;
  isClosingBeat: boolean;
  onSelectChoice: (choice: DialogueChoice) => void;
  onClose: () => void;
}

/**
 * Natural storybook dialogue panel implementing the exact requested flow:
 * - Selecting an option immediately hides all old choices.
 * - Shows ONLY the creature's reply gracefully.
 * - Automatically closes once finished (or lets Harini tap to dismiss immediately)
 *   so the 3D world stays 100% open while creatures physically guide her!
 * - Only displays follow-up choices when genuinely continuing a conversation.
 */
export function DialoguePanel({
  creature,
  message,
  choices,
  showChoices,
  isClosingBeat,
  onSelectChoice,
  onClose,
}: DialoguePanelProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4 pointer-events-none"
      role="dialog"
      aria-label={`Conversation with ${creature.name}`}
    >
      <div
        onClick={isClosingBeat ? onClose : undefined}
        className={`w-full max-w-2xl rounded-2xl p-5 sm:p-6 pointer-events-auto animate-gentle-fade-up border border-[#d8cbb0]/40 ${
          isClosingBeat ? 'cursor-pointer' : ''
        }`}
        style={{
          backgroundColor: 'rgba(22, 29, 25, 0.94)',
          boxShadow: '0 18px 48px rgba(8, 12, 10, 0.62)',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#f8f1e3] leading-tight">
              {creature.name}
            </h2>
            <p className="text-xs text-[#cbbda4] tracking-wide mt-0.5">
              {creature.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversation"
            className="p-2 rounded-full text-[#dfd3bc] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3.5 font-body text-[15px] sm:text-base leading-relaxed text-[#f3ece0]">
          “{message}”
        </p>

        {showChoices && choices.length > 0 && (
          <div className="mt-4 pt-3.5 border-t border-[#d8cbb0]/20 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-gentle-fade-in">
            {choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectChoice(choice);
                }}
                className="text-left px-3.5 py-2.5 rounded-xl text-sm font-body text-[#f5ecdb] bg-[#334038] hover:bg-[#415146] border border-[#d8cbb0]/25 hover:border-[#e6d5b2]/55 transition-colors cursor-pointer min-h-[42px]"
              >
                {choice.label}
              </button>
            ))}
          </div>
        )}

        {isClosingBeat && (
          <p className="mt-3 text-[11px] font-display tracking-[0.14em] text-[#cbbfa8]/80 text-right">
            Tap to continue exploring
          </p>
        )}
      </div>
    </div>
  );
}
