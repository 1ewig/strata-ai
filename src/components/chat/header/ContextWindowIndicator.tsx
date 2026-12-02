'use client';

import React, { useState, useRef } from 'react';
import {
  formatContextWindow,
  formatTokens,
  type ConversationTokenMetrics,
} from '@/lib/ai/token-usage';
import TokenUsagePopover from './TokenUsagePopover';
import { useContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';

/** Props for the ContextWindowIndicator component. */
export interface ContextWindowIndicatorProps {
  title?: string;
  model?: string;
  tokenUsage?: ConversationTokenMetrics | null;
  /** Whether to render the context-window trigger (hidden on unstarted chats). */
  showContextWindow?: boolean;
  /** Opens the conversation rename prompt when the title is clicked. */
  onTitleClick?: () => void;
}

/**
 * Conversation title (optionally clickable to rename) paired with the active
 * context window indicator badge and its separated hover/tap details popover.
 */
export default function ContextWindowIndicator({
  title,
  model,
  tokenUsage,
  showContextWindow = true,
  onTitleClick,
}: ContextWindowIndicatorProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const metrics = useContextWindowMetrics(model, tokenUsage);
  const { modelOption, contextWindow, activeTokens, pct, isNearLimit } = metrics;

  const togglePopover = () => {
    setIsPopoverOpen((prev) => !prev);
  };

  const displayTitle = title || 'Chat Workspace';
  const titleClassName =
    'text-label font-semibold text-text-primary truncate w-fit max-w-[160px] sm:max-w-md';

  return (
    <>
      {/* Conversation title & active context window indicator */}
      <div className="flex flex-col min-w-0">
        {onTitleClick ? (
          <button
            type="button"
            onClick={onTitleClick}
            className={`${titleClassName} min-w-0 text-left rounded-lg hover:text-text-bright transition-colors duration-150 cursor-pointer`}
            title="Rename chat"
            aria-label="Rename chat"
          >
            {displayTitle}
          </button>
        ) : (
          <span className={titleClassName}>{displayTitle}</span>
        )}

        {/* Interactive Context Window Button (Click/hover on desktop, tap on mobile) */}
        {showContextWindow && (
          <button
            ref={triggerRef}
            type="button"
            onClick={togglePopover}
            className="flex items-center gap-1.5 px-1.5 py-0.5 -mx-1.5 rounded-lg active:scale-[0.98] text-left transition-all duration-150 cursor-pointer group max-w-[220px] sm:max-w-xs"
            title="Click or tap to view token usage and context window details"
            aria-label="View token usage details"
            aria-expanded={isPopoverOpen}
          >
            <span
              className={`text-micro font-mono truncate leading-none transition-colors ${
                isNearLimit
                  ? 'text-warning font-medium'
                  : 'text-text-muted group-hover:text-text-primary'
              }`}
            >
              Context window: {formatTokens(activeTokens)} / {formatContextWindow(contextWindow)}
            </span>
          </button>
        )}
      </div>

      {/* Separated Clean Token Usage Popover */}
      {showContextWindow && (
        <TokenUsagePopover
          modelOption={modelOption}
          tokenUsage={tokenUsage}
          isOpen={isPopoverOpen}
          onClose={() => setIsPopoverOpen(false)}
          triggerRef={triggerRef}
          pct={pct}
          isNearLimit={isNearLimit}
          contextWindow={contextWindow}
          activeTokens={activeTokens}
          inputTokens={metrics.inputTokens}
          outputTokens={metrics.outputTokens}
          totalApiUsage={metrics.totalApiUsage}
          totalCost={metrics.totalCost}
          modelBreakdowns={metrics.modelBreakdowns}
        />
      )}
    </>
  );
}
