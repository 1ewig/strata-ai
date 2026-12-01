'use client';

import React, { useRef } from 'react';
import type { ModelOption } from '@/lib/ai/models';
import type { ConversationTokenMetrics } from '@/lib/ai/token-usage';
import { useClickOutside } from '@/hooks/common/useClickOutside';
import { useIsMobile } from '@/hooks/common/useMediaQuery';
import BottomSheet from '@/components/ui/BottomSheet';
import TokenUsageDetails, { type TokenUsageDetailsProps } from './TokenUsageDetails';

export interface TokenUsagePopoverProps extends TokenUsageDetailsProps {
  modelOption: ModelOption;
  tokenUsage?: ConversationTokenMetrics | null;
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  activeTokens: number;
}

/**
 * Token usage details: a floating popover on tablet/desktop, a bottom sheet on mobile.
 */
export default function TokenUsagePopover({
  isOpen,
  onClose,
  triggerRef,
  ...details
}: TokenUsagePopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useClickOutside(popoverRef, onClose, {
    triggerRef,
    enabled: isOpen && !isMobile,
  });

  const detailsProps: TokenUsageDetailsProps = {
    pct: details.pct,
    isNearLimit: details.isNearLimit,
    contextWindow: details.contextWindow,
    inputTokens: details.inputTokens,
    outputTokens: details.outputTokens,
    totalApiUsage: details.totalApiUsage,
    totalCost: details.totalCost,
    modelBreakdowns: details.modelBreakdowns,
  };

  if (isMobile) {
    return (
      <BottomSheet isOpen={isOpen} onClose={onClose} ariaLabel="Token usage">
        <div className="px-1 pb-2 text-caption text-text-primary font-sans">
          <TokenUsageDetails {...detailsProps} />
        </div>
      </BottomSheet>
    );
  }

  if (!isOpen) return null;

  return (
    <>
      {/* Click-away backdrop */}
      <div
        className="fixed inset-0 z-40 bg-transparent"
        onClick={onClose}
        onTouchStart={onClose}
      />

      {/* Popover Card */}
      <div
        ref={popoverRef}
        className="absolute top-14 left-3 sm:left-6 z-50 w-72 bg-surface-raised border border-edge-raised rounded-xl p-3.5 shadow-card-lg animate-in fade-in zoom-in-95 duration-150 text-text-primary text-caption font-sans max-h-[85vh] overflow-y-auto"
      >
        <TokenUsageDetails {...detailsProps} />
      </div>
    </>
  );
}
