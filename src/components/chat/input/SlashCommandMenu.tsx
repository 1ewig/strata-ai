'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Minimize2 } from 'lucide-react';
import { popoverVariants } from '@/constants/animations';
import { useIsMobile } from '@/hooks/common/useMediaQuery';
import BottomSheet from '@/components/ui/BottomSheet';

/** Available slash command definition. */
export interface SlashCommand {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

/** Registry of supported slash commands. */
export const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'compact',
    name: '/compact',
    description: 'Condense conversation history to optimize context window',
    icon: Minimize2,
  },
];

/** Props for the SlashCommandMenu popup. */
export interface SlashCommandMenuProps {
  isOpen: boolean;
  commands: SlashCommand[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onExecute: (command: SlashCommand) => void;
  /** Dismisses the menu without running a command (mobile sheet backdrop, drag, Escape). */
  onDismiss: () => void;
}

/** Command rows shared by the desktop popover and the mobile sheet. */
function SlashCommandList({
  commands,
  selectedIndex,
  onSelectIndex,
  onExecute,
  touch,
}: Omit<SlashCommandMenuProps, 'isOpen' | 'onDismiss'> & { touch: boolean }) {
  return (
    <>
      {!touch && (
        <div className="text-micro font-semibold uppercase tracking-wider text-text-muted px-2.5 py-1.5">
          Commands
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        {commands.map((cmd, idx) => {
          const Icon = cmd.icon;
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={cmd.id}
              type="button"
              onMouseEnter={() => onSelectIndex(idx)}
              onClick={() => onExecute(cmd)}
              className={`flex items-center gap-2.5 px-3 ${touch ? 'py-3' : 'py-2'} rounded-xl text-left w-full transition-all duration-150 active:scale-[0.99] cursor-pointer ${
                isSelected
                  ? 'bg-primary-soft text-primary'
                  : 'hover:bg-surface-hover text-text-primary'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                  isSelected
                    ? 'bg-primary/20 text-primary'
                    : 'bg-surface-raised border border-edge-raised text-text-secondary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-label font-bold leading-tight">{cmd.name}</span>
                <span className="text-caption text-text-secondary truncate leading-tight">
                  {cmd.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}

/**
 * Lists available slash commands matching the user's input: a floating popover on
 * tablet/desktop, a bottom sheet on mobile.
 */
function SlashCommandMenu({
  isOpen,
  commands,
  selectedIndex,
  onSelectIndex,
  onExecute,
  onDismiss,
}: SlashCommandMenuProps) {
  const isMobile = useIsMobile();
  const isVisible = isOpen && commands.length > 0;

  if (isMobile) {
    return (
      <BottomSheet
        isOpen={isVisible}
        onClose={onDismiss}
        ariaLabel="Slash commands"
        title="Commands"
        autoFocus={false}
      >
        <SlashCommandList
          commands={commands}
          selectedIndex={selectedIndex}
          onSelectIndex={onSelectIndex}
          onExecute={onExecute}
          touch
        />
      </BottomSheet>
    );
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="slash-command-menu"
          variants={popoverVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="absolute bottom-full left-0 mb-2 w-full max-w-sm sm:max-w-md bg-surface-raised/95 dark:bg-surface-elevated/95 border border-edge-raised rounded-2xl shadow-card backdrop-blur-xl p-1.5 z-50 origin-bottom-left"
        >
          <SlashCommandList
            commands={commands}
            selectedIndex={selectedIndex}
            onSelectIndex={onSelectIndex}
            onExecute={onExecute}
            touch={false}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default React.memo(SlashCommandMenu);
