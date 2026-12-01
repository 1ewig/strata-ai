'use client';

import React from 'react';
import { ArrowUp, Plus, Square } from 'lucide-react';
import ModelSelectorMenu from './ModelSelectorMenu';

/** Props for the attach trigger button. */
export interface InputAttachButtonProps {
  isAttachDisabled: boolean;
  isAttachmentCapReached: boolean;
  attachedCount: number;
  maxAttachments: number;
  onAttachClick: () => void;
}

/**
 * Compact circular attach button (`+`) with an optional attachment count pill.
 * Mounted identically in both compact single-row and expanded two-row modes.
 */
export const InputAttachButton = React.memo(function InputAttachButton({
  isAttachDisabled,
  isAttachmentCapReached,
  attachedCount,
  maxAttachments,
  onAttachClick,
}: InputAttachButtonProps) {
  return (
    <button
      id="chat-attach-btn"
      type="button"
      onClick={onAttachClick}
      disabled={isAttachDisabled}
      className={`h-8 rounded-full shrink-0 transition-all duration-150 focus:outline-none flex items-center justify-center gap-1 border border-transparent ${
        attachedCount > 0 ? 'px-2.5' : 'w-8'
      } ${
        isAttachDisabled
          ? 'text-text-muted cursor-not-allowed opacity-40'
          : 'group text-text-secondary hover:text-text-primary hover:bg-surface-hover active:scale-95 cursor-pointer'
      }`}
      title={
        isAttachDisabled && isAttachmentCapReached
          ? `Up to ${maxAttachments} attachments per message`
          : isAttachDisabled
            ? 'Attachment unavailable'
            : 'Attach files (images, PDF, markdown, code, data)'
      }
      aria-label="Attach files"
    >
      <Plus
        className={`w-4 h-4 transition-transform duration-150 ${
          isAttachDisabled ? '' : 'group-hover:scale-110'
        }`}
      />
      {attachedCount > 0 && (
        <span
          className={`text-caption font-semibold ${
            isAttachDisabled ? 'text-text-muted' : 'text-primary'
          }`}
        >
          {attachedCount}/{maxAttachments}
        </span>
      )}
    </button>
  );
});

/** Props for the right-side controls (model selector + send/stop button). */
export interface InputRightControlsProps {
  model?: string;
  thinkingLevel?: string;
  onModelSelect?: (modelId: string) => void;
  onThinkingLevelChange?: (level: string) => void;
  /** Show the model name + effort trigger instead of the compact engine icon. */
  labeled?: boolean;
  isLoading: boolean;
  isCompacting: boolean;
  onStop?: () => void;
  hasContent: boolean;
  isBlocked: boolean;
  isCharOverLimit: boolean;
  isQuotaExhausted: boolean;
  isContextWindowExhausted: boolean;
  charLimit: number;
}

/**
 * Right-aligned controls shared between compact single-row mode and the
 * independent bottom row of expanded two-row mode.
 */
export const InputRightControls = React.memo(function InputRightControls({
  model,
  thinkingLevel,
  onModelSelect,
  onThinkingLevelChange,
  labeled = false,
  isLoading,
  isCompacting,
  onStop,
  hasContent,
  isBlocked,
  isCharOverLimit,
  isQuotaExhausted,
  isContextWindowExhausted,
  charLimit,
}: InputRightControlsProps) {
  const sendDisabled = !hasContent || isBlocked || isCharOverLimit;

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {model && onModelSelect && onThinkingLevelChange && (
        <ModelSelectorMenu
          model={model}
          thinkingLevel={thinkingLevel || ''}
          onModelSelect={onModelSelect}
          onThinkingLevelChange={onThinkingLevelChange}
          labeled={labeled}
          dropDirection="up"
          align="right"
          id="chat-model-selector-btn"
          disabled={isLoading || isCompacting}
        />
      )}

      {isLoading && !isCompacting ? (
        <button
          id="chat-stop-btn"
          type="button"
          onClick={onStop}
          aria-label="Stop generating"
          className="group w-8 h-8 rounded-full shrink-0 transition-all duration-150 focus:outline-none bg-danger hover:bg-danger/90 active:scale-95 cursor-pointer text-surface border border-transparent animate-in fade-in flex items-center justify-center shadow-button"
          title="Stop generating"
        >
          <Square className="w-3.5 h-3.5 fill-surface text-surface group-hover:scale-90 transition-transform duration-150" />
        </button>
      ) : (
        <button
          id="chat-submit-btn"
          type="submit"
          disabled={sendDisabled}
          aria-label="Send message"
          className={`group w-8 h-8 rounded-full shrink-0 transition-all duration-150 focus:outline-none flex items-center justify-center border shadow-button ${
            sendDisabled
              ? 'bg-surface-elevated text-text-muted cursor-not-allowed border-edge-raised shadow-none'
              : 'bg-primary hover:bg-primary-hover active:scale-95 text-surface border-transparent cursor-pointer'
          }`}
          title={
            isCompacting
              ? 'Context compaction in progress'
              : isContextWindowExhausted
                ? 'Context window reached'
                : isQuotaExhausted
                  ? 'Quota limit reached'
                  : isCharOverLimit
                    ? `Message exceeds ${charLimit.toLocaleString()} characters`
                    : !hasContent
                      ? 'Type a message or attach files to send'
                      : 'Send message'
          }
        >
          <ArrowUp className="w-4 h-4 transition-transform duration-150 group-hover:-translate-y-0.5" />
        </button>
      )}
    </div>
  );
});
