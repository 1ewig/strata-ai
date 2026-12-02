'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Gauge } from 'lucide-react';
import type { MessageTokenStats } from '@/lib/ai/token-usage';
import type { ContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';
import { useClickOutside } from '@/hooks/common/useClickOutside';
import { useIsMobile } from '@/hooks/common/useMediaQuery';
import BottomSheet from '@/components/ui/BottomSheet';
import MessageUsageDetails from './MessageUsageDetails';

export interface MessageUsageButtonProps {
  /** Per-turn token and cost stats for this assistant message. */
  messageStats?: MessageTokenStats | null;
  /** Conversation-level context metrics (passed only for the latest assistant message). */
  contextMetrics?: ContextWindowMetrics | null;
  /** Controlled open state coordinated by the parent message action bar. */
  isOpen?: boolean;
  /** Callback fired when the popover/sheet requests an open-state change. */
  onOpenChange?: (open: boolean) => void;
  /** Horizontal anchor edge for the desktop popover. */
  align?: 'left' | 'right';
  className?: string;
}

/**
 * Quiet footer icon button for assistant messages that opens a per-turn token
 * and cost breakdown (plus conversation context on the latest message).
 */
function MessageUsageButton({
  messageStats,
  contextMetrics,
  isOpen: controlledIsOpen,
  onOpenChange,
  align = 'left',
  className = '',
}: MessageUsageButtonProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const setIsOpen = useCallback(
    (nextState: boolean | ((prev: boolean) => boolean)) => {
      const nextVal = typeof nextState === 'function' ? nextState(isOpen) : nextState;
      if (onOpenChange) {
        onOpenChange(nextVal);
      }
      if (!isControlled) {
        setInternalIsOpen(nextVal);
      }
    },
    [isOpen, isControlled, onOpenChange],
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useClickOutside(containerRef, () => setIsOpen(false), {
    enabled: isOpen && !isMobile,
  });

  if (!messageStats && !contextMetrics) return null;

  const isNearLimit = Boolean(contextMetrics?.isNearLimit);

  return (
    <div ref={containerRef} className={`relative inline-block ${isOpen ? 'z-20' : ''} ${className}`}>
      <button
        type="button"
        aria-label="View token usage"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`p-1.5 rounded-lg transition-all duration-150 cursor-pointer active:scale-95 flex items-center justify-center border ${
          isOpen
            ? 'bg-surface-elevated text-text-bright border-edge-hover shadow-button'
            : isNearLimit
              ? 'border-transparent text-warning hover:bg-surface-hover/80 active:bg-surface-hover'
              : 'border-transparent text-text-muted hover:text-text-primary hover:bg-surface-hover/80 active:bg-surface-hover'
        }`}
        title={isNearLimit ? 'Token usage (approaching context limit)' : 'Token usage'}
      >
        <Gauge className="w-3.5 h-3.5" />
      </button>

      {isMobile ? (
        <BottomSheet isOpen={isOpen} onClose={() => setIsOpen(false)} ariaLabel="Usage" title="Usage">
          <div className="px-1 pb-2 text-caption text-text-primary font-sans">
            <MessageUsageDetails
              messageStats={messageStats}
              contextMetrics={contextMetrics}
              touch
            />
          </div>
        </BottomSheet>
      ) : (
        isOpen && (
          <div
            role="dialog"
            aria-label="Usage"
            onClick={(e) => e.stopPropagation()}
            className={`absolute bottom-full mb-1.5 ${
              align === 'right' ? 'right-0' : 'left-0'
            } z-50 w-72 max-w-[calc(100vw-32px)] max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain p-3.5 rounded-xl bg-surface-raised border border-edge-raised shadow-card-lg text-text-primary text-caption font-sans animate-in fade-in zoom-in-95 duration-100`}
          >
            <MessageUsageDetails messageStats={messageStats} contextMetrics={contextMetrics} />
          </div>
        )
      )}
    </div>
  );
}

export default React.memo(MessageUsageButton);
