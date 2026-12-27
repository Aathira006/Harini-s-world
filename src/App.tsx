/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { KingdomEngine, NearbyPrompt, StrollDestination } from './world/KingdomEngine';
import { TimeOfDay } from './world/skyWater';
import {
  CREATURE_PROFILES,
  CreatureProfile,
  DialogueChoice,
  MEMORIES,
  MemoryItem,
} from './world/storyData';
import { OpeningOverlay } from './components/OpeningOverlay';
import { KingdomHUD } from './components/KingdomHUD';
import { DialoguePanel } from './components/DialoguePanel';
import { MemoryNote } from './components/MemoryNote';
import { LetterModal } from './components/LetterModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KingdomEngine | null>(null);
  const visitCountRef = useRef<Record<string, number>>({});
  const askedChoicesRef = useRef<Record<string, boolean>>({});
  const dialogueMemoryRef = useRef<Record<string, boolean>>({});
  const dialogueTimerRef = useRef<number | null>(null);

  const [openingVisible, setOpeningVisible] = useState(true);
  const [timeMode, setTimeMode] = useState<TimeOfDay>('golden');
  const [muted, setMuted] = useState(false);
  const [nearby, setNearby] = useState<NearbyPrompt | null>(null);

  // Natural auto-closing conversation state
  const [activeCreature, setActiveCreature] = useState<CreatureProfile | null>(null);
  const [dialogueMessage, setDialogueMessage] = useState('');
  const [currentChoices, setCurrentChoices] = useState<DialogueChoice[]>([]);
  const [showChoices, setShowChoices] = useState(false);
  const [isClosingBeat, setIsClosingBeat] = useState(false);

  const [activeMemory, setActiveMemory] = useState<MemoryItem | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const clearDialogueTimer = () => {
    if (dialogueTimerRef.current !== null) {
      window.clearTimeout(dialogueTimerRef.current);
      dialogueTimerRef.current = null;
    }
  };

  const closeDialogue = useCallback(() => {
    clearDialogueTimer();
    setActiveCreature(null);
    setShowChoices(false);
    setIsClosingBeat(false);
    setCurrentChoices([]);
    engineRef.current?.setDialogueActive(false);
  }, []);

  const openCreatureDialogue = useCallback((creatureId: string) => {
    const profile = CREATURE_PROFILES.find((c) => c.id === creatureId);
    if (!profile) return;
    clearDialogueTimer();
    setActiveMemory(null);
    setLetterOpen(false);
    setActiveCreature(profile);

    const visits = visitCountRef.current[creatureId] ?? 0;
    visitCountRef.current[creatureId] = visits + 1;

    // Never repeat the exact same welcome speech or already-asked choices!
    const greetingText =
      visits === 0
        ? profile.greeting
        : profile.followUpGreetings[(visits - 1) % profile.followUpGreetings.length];
    const unasked = profile.choices.filter((ch) => !askedChoicesRef.current[ch.id]);
    const optionsToShow = unasked.length > 0 ? unasked : profile.repeatChoices;

    setDialogueMessage(greetingText);
    setCurrentChoices(optionsToShow);
    setShowChoices(true);
    setIsClosingBeat(false);
    engineRef.current?.setDialogueActive(true);
    engineRef.current?.triggerCreatureAction(creatureId, visits === 0 ? 'kneelOffer' : 'wave');
  }, []);

  const handleSelectChoice = useCallback(
    (choice: DialogueChoice) => {
      if (!activeCreature) return;
      clearDialogueTimer();

      askedChoicesRef.current[choice.id] = true;
      if (choice.rememberKey) {
        dialogueMemoryRef.current[choice.rememberKey] = true;
      }

      // 1. Immediately hide old choices & display the creature's natural reply
      setShowChoices(false);
      setDialogueMessage(choice.reply);
      engineRef.current?.triggerCreatureAction(activeCreature.id, choice.action);

      // 2. If choice directly reveals a special memory (e.g. Tea Table wish), display it softly after closing beat
      if (choice.revealMemoryId) {
        const mem = MEMORIES.find((m) => m.id === choice.revealMemoryId);
        if (mem) {
          setIsClosingBeat(true);
          dialogueTimerRef.current = window.setTimeout(() => {
            closeDialogue();
            setActiveMemory(mem);
          }, 3400);
          return;
        }
      }

      // 3. Follow-up branch: wait a natural beat before presenting NEW choices
      if (choice.nextChoices && choice.nextChoices.length > 0 && !choice.endsDialogue) {
        setIsClosingBeat(false);
        setCurrentChoices(choice.nextChoices);
        dialogueTimerRef.current = window.setTimeout(() => {
          setShowChoices(true);
        }, 1250);
        return;
      }

      // 4. Otherwise: automatically close the dialogue box so Harini sees the world & follows her guide!
      setIsClosingBeat(true);
      const isGuiding = choice.action.startsWith('guide') || choice.action === 'follow';
      dialogueTimerRef.current = window.setTimeout(() => {
        closeDialogue();
      }, isGuiding ? 2600 : 3400);
    },
    [activeCreature, closeDialogue]
  );

  const handleOpenLetter = useCallback(() => {
    clearDialogueTimer();
    setActiveCreature(null);
    setActiveMemory(null);
    setLetterOpen(true);
    engineRef.current?.setDialogueActive(true);
  }, []);

  const handleCloseLetter = useCallback(() => {
    setLetterOpen(false);
    engineRef.current?.setLetterModalOpen(false);
    engineRef.current?.setDialogueActive(false);
  }, []);

  const handleDiscoverMemory = useCallback((memory: MemoryItem) => {
    clearDialogueTimer();
    setActiveCreature(null);
    setLetterOpen(false);
    setActiveMemory(memory);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new KingdomEngine(container, {
      onInteractCreature: openCreatureDialogue,
      onDiscoverMemory: handleDiscoverMemory,
      onOpenLetter: handleOpenLetter,
      onNearbyChange: setNearby,
      onWebGLContextLost: () => setContextLost(true),
    });
    engineRef.current = engine;

    return () => {
      clearDialogueTimer();
      engine.dispose();
      engineRef.current = null;
    };
  }, [openCreatureDialogue, handleDiscoverMemory, handleOpenLetter]);

  const handleEnter = useCallback(() => {
    setOpeningVisible(false);
    engineRef.current?.beginExploration();
  }, []);

  const handleTimeChange = useCallback((mode: TimeOfDay) => {
    setTimeMode(mode);
    engineRef.current?.setTimeOfDay(mode);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.audio.start();
      engineRef.current?.audio.setMuted(next);
      return next;
    });
  }, []);

  const handleStroll = useCallback(
    (dest: StrollDestination) => {
      setOpeningVisible(false);
      closeDialogue();
      setActiveMemory(null);
      if (letterOpen) {
        setLetterOpen(false);
        engineRef.current?.setLetterModalOpen(false);
      }
      engineRef.current?.strollTo(dest);
    },
    [closeDialogue, letterOpen]
  );

  const handleInteract = useCallback(() => {
    engineRef.current?.interactWithNearby();
  }, []);

  const handleVirtualMove = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualInput(x, y);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#16221c]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#16221c] px-6 text-center">
          <div className="max-w-md parchment-sheet rounded-xl p-8">
            <h2 className="font-display text-2xl text-[#2a1f15]">
              The kingdom paused for a quiet moment
            </h2>
            <p className="mt-3 font-body text-sm text-[#3b2c1e]">
              Your device released the graphics canvas. Reload the page to step back into the meadow.
            </p>
          </div>
        </div>
      )}

      {openingVisible && !contextLost && <OpeningOverlay onEnter={handleEnter} />}

      {!openingVisible && !contextLost && (
        <KingdomHUD
          timeMode={timeMode}
          onTimeChange={handleTimeChange}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStroll={handleStroll}
          nearby={nearby}
          onInteract={handleInteract}
          onVirtualMove={handleVirtualMove}
          hidePrompt={Boolean(activeCreature || activeMemory || letterOpen)}
        />
      )}

      {activeCreature && (
        <DialoguePanel
          creature={activeCreature}
          message={dialogueMessage}
          choices={currentChoices}
          showChoices={showChoices}
          isClosingBeat={isClosingBeat}
          onSelectChoice={handleSelectChoice}
          onClose={closeDialogue}
        />
      )}

      {activeMemory && !activeCreature && !letterOpen && (
        <MemoryNote memory={activeMemory} onClose={() => setActiveMemory(null)} />
      )}

      {letterOpen && <LetterModal onClose={handleCloseLetter} />}

      {!openingVisible && !activeCreature && !activeMemory && !letterOpen && (
        <div
          className="sm:hidden fixed top-5 right-4 z-10 pointer-events-none select-none text-right"
          style={{ textShadow: '0 1px 8px rgba(8, 12, 10, 0.8)' }}
        >
          <p className="text-[10px] tracking-wide text-[#eae0cb]/75">
            © Built and designed by Pairode
          </p>
        </div>
      )}
    </div>
  );
}
