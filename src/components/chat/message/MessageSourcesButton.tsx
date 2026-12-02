'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Globe } from 'lucide-react';
import type { WebSource } from '@/lib/urls';
import { useClickOutside } from '@/hooks/common/useClickOutside';
import { useIsMobile } from '@/hooks/common/useMediaQuery';
import BottomSheet from '@/components/ui/BottomSheet';
import MessageSourcesList from './MessageSourcesList';

export interface MessageSourcesButtonProps {
  sources: WebSource[];
  /** Controlled open state coordinated by the parent message action bar. */
  isOpen?: boolean;
  /** Callback fired when the popover/sheet requests an open-state change. */
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * Plurality-aware sources trigger in the assistant message footer. Opens a
 * floating popover on tablet/desktop and a bottom sheet on mobile.
 */
export function MessageSourcesButton({
  sources,
  isOpen: controlledIsOpen,
  onOpenChange,
  className = '',
}: MessageSourcesButtonProps) {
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

  if (!sources || sources.length === 0) return null;

  const count = sources.length;
  const label = `${count} ${count === 1 ? 'source' : 'sources'}`;

  return (
    <div ref={containerRef} className={`relative inline-block ${isOpen ? 'z-20' : ''} ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className="px-2 py-1 rounded-lg text-caption font-mono transition-all duration-150 cursor-pointer active:scale-95 flex items-center gap-1.5 group"
        title="View cited web sources"
      >
        <Globe className="w-3.5 h-3.5 text-info shrink-0" />
        <span
          className={`font-medium text-micro transition-colors ${
            isOpen ? 'text-text-primary' : 'text-text-secondary group-hover:text-text-primary'
          }`}
        >
          {label}
        </span>
      </button>

      {isMobile ? (
        <BottomSheet isOpen={isOpen} onClose={() => setIsOpen(false)} ariaLabel="Web sources" title="Sources">
          <MessageSourcesList sources={sources} touch />
        </BottomSheet>
      ) : (
        isOpen && (
          <div
            role="dialog"
            aria-label="Web sources"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-full mb-1.5 left-0 z-50 w-72 sm:w-80 max-w-[calc(100vw-32px)] p-2 rounded-xl bg-surface-elevated border border-edge-raised shadow-card-lg flex flex-col gap-1.5 animate-in fade-in zoom-in-95 duration-100"
          >
            <MessageSourcesList sources={sources} />
          </div>
        )
      )}
    </div>
  );
}

export default React.memo(MessageSourcesButton);
