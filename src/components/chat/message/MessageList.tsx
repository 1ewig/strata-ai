'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  getMessageTokenStats,
  type ChatMessage,
  type ChatMetadata,
} from '@/lib/ai/token-usage';
import type { ContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';
import { StrataIcon } from '@/components/ui/strata-icon';
import CompactionDivider from './CompactionDivider';
import UserMessageItem from './UserMessageItem';
import AssistantMessageItem from './AssistantMessageItem';
import { flattenMessageSegments } from '@/agent/client/segments';
import { heroItemVariants } from '@/constants/animations';

export interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
  /** Conversation occupancy, already resolved by the page. Latest assistant only. */
  contextMetrics?: ContextWindowMetrics | null;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  onOpenFile?: (fileId: string) => void;
}

interface MessageRowProps {
  message: ChatMessage;
  isStreaming: boolean;
  contextMetrics?: ContextWindowMetrics | null;
  className?: string;
  onOpenFile?: (fileId: string) => void;
}

/**
 * Isolated, memoized single message row.
 * Pre-computes and caches message segments per message so historical turns
 * never re-run segmentation or re-render during active streaming or scrolling.
 */
const MessageRow = React.memo(
  function MessageRow({
    message,
    isStreaming,
    contextMetrics,
    className = '',
    onOpenFile,
  }: MessageRowProps) {
    const isUser = message.role === 'user';
    const segments = React.useMemo(
      () => flattenMessageSegments(message, isStreaming),
      [message, isStreaming],
    );
    const messageStats = React.useMemo(
      () =>
        message.role === 'assistant'
          ? getMessageTokenStats(message.metadata as ChatMetadata | undefined)
          : null,
      [message.role, message.metadata],
    );

    if (isUser) {
      return (
        <div className={className}>
          <UserMessageItem segments={segments} />
        </div>
      );
    }

    return (
      <div className={className}>
        <AssistantMessageItem
          message={message}
          segments={segments}
          isStreaming={isStreaming}
          messageStats={messageStats}
          contextMetrics={contextMetrics}
          onOpenFile={onOpenFile}
        />
      </div>
    );
  },
  (prev, next) =>
    prev.message === next.message &&
    prev.isStreaming === next.isStreaming &&
    prev.contextMetrics === next.contextMetrics &&
    prev.className === next.className &&
    prev.onOpenFile === next.onOpenFile,
);

/**
 * MessageList is the parent orchestrator component that coordinates all conversation turns:
 * user messages, assistant bubbles, compaction dividers, and active streaming typing indicators.
 * It passes segments and props cleanly down to child presentational components.
 */
function MessageList({
  messages,
  isLoading,
  contextMetrics,
  messagesEndRef,
  onOpenFile,
}: MessageListProps) {
  const lastAssistantIdx = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return i;
    }
    return -1;
  }, [messages]);

  return (
    <div className="pt-4">
      {/* Fallback empty state if no messages exist and not loading */}
      {messages.length === 0 && !isLoading && (
        <motion.div
          variants={heroItemVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center justify-center py-20 text-center space-y-3"
        >
          <StrataIcon className="w-12 h-12" />
          <h3 className="text-heading font-semibold text-text-primary font-display">
            Ready to help with your workspace
          </h3>
        </motion.div>
      )}

      {/* Messages rendering with compaction dividers */}
      {messages.map((message, idx) => {
        const isUser = message.role === 'user';
        const isLastAssistant = isLoading && !isUser && idx === messages.length - 1;
        const meta = message.metadata as ChatMetadata | undefined;
        const isCompacted = meta?.isCompactedSummary === true;
        const isCompactionFailed = meta?.isCompactionFailed === true;

        const isFollowUp = idx > 0 && messages[idx - 1].role === message.role;
        const rowMargin =
          idx === 0
            ? ''
            : isUser
              ? (isFollowUp ? 'mt-1.5' : 'mt-6')
              : 'mt-1';

        return (
          <React.Fragment key={message.id}>
            {isCompacted && <CompactionDivider label="Compaction started" />}

            <MessageRow
              message={message}
              isStreaming={isLastAssistant}
              contextMetrics={idx === lastAssistantIdx ? contextMetrics : undefined}
              className={rowMargin}
              onOpenFile={onOpenFile}
            />

            {isCompacted && !isLastAssistant && (
              <CompactionDivider
                label={isCompactionFailed ? 'Compaction failed' : 'Compaction completed'}
                variant={isCompactionFailed ? 'danger' : 'default'}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* Standalone typing bubble before the first assistant tokens arrive */}
      {isLoading && (messages.length === 0 || messages[messages.length - 1].role === 'user') && (
        <div className="flex items-start gap-3.5 fade-in mt-1">
          <div className="hidden sm:flex shrink-0 mt-0.5">
            <StrataIcon className="w-7 h-7" />
          </div>
          <div className="px-4 py-3 rounded-2xl rounded-tl-xs bg-surface-raised border border-edge-raised flex items-center gap-1.5 shadow-card">
            <span className="typing-dot w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
            <span className="typing-dot w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:0.2s]" />
            <span className="typing-dot w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:0.4s]" />
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}

export default React.memo(MessageList);
