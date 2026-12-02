'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  type ChatMessage,
  type ChatMetadata,
  type MessageTokenStats,
} from '@/lib/ai/token-usage';
import type { ContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';
import { StrataIcon } from '@/components/ui/strata-icon';
import WorkTimeline, { isWorkSegment } from '@/components/chat/work/WorkTimeline';
import MessageActionsMenu from './MessageActionsMenu';
import InferenceTimer from './InferenceTimer';
import MarkdownRenderer from '@/components/ui/MarkdownRenderer';
import type { Segment } from '@/agent/client/segments';
import { useBubbleActionMenu } from '@/hooks/chat/useBubbleActionMenu';
import MessageSourcesButton from './MessageSourcesButton';
import MessageUsageButton from './MessageUsageButton';
import FileActivityCard from './FileActivityCard';
import { collectFileActivity } from '@/agent/client/file-activity';
import { extractWebSourcesFromMessage } from '@/lib/urls';
import { fileActivityRevealVariants } from '@/constants/animations';

export interface AssistantMessageItemProps {
  message: ChatMessage;
  segments: Segment[];
  isStreaming?: boolean;
  /** Per-turn stats derived by the message row from this turn's metadata. */
  messageStats?: MessageTokenStats | null;
  /** Conversation occupancy, passed only on the latest assistant message. */
  contextMetrics?: ContextWindowMetrics | null;
  onOpenFile?: (fileId: string) => void;
}

/**
 * Renders a single assistant turn: process timeline, final answer, footer
 * actions, and elapsed inference duration. Pure presentational block.
 */
function AssistantMessageItem({
  message,
  segments,
  isStreaming = false,
  messageStats,
  contextMetrics,
  onOpenFile,
}: AssistantMessageItemProps) {
  const {
    openMenuKey,
    setOpenMenuKey,
    containerRef,
  } = useBubbleActionMenu();

  const [prevStreaming, setPrevStreaming] = useState(isStreaming);
  const [revealFileCards, setRevealFileCards] = useState(false);
  if (prevStreaming !== isStreaming) {
    setPrevStreaming(isStreaming);
    if (prevStreaming && !isStreaming) {
      setRevealFileCards(true);
    } else if (isStreaming) {
      setRevealFileCards(false);
    }
  }

  const sources = React.useMemo(() => {
    return extractWebSourcesFromMessage(message);
  }, [message]);

  const fileActivity = React.useMemo(() => {
    return isStreaming ? [] : collectFileActivity(message);
  }, [isStreaming, message]);

  const lastSegment = segments[segments.length - 1];
  const hasTextFooter = lastSegment?.type === 'text' && Boolean(lastSegment.content);
  const hasUsageData = Boolean(messageStats || contextMetrics);
  // Claude-style placement: rows appear only after inference finishes, sitting
  // between the final response and its action bar (or trailing non-text turns).
  const activityNode =
    !isStreaming && fileActivity.length > 0 ? (
      <motion.div
        variants={fileActivityRevealVariants}
        initial={revealFileCards ? 'hidden' : false}
        animate="visible"
        className="w-full"
      >
        <FileActivityCard activity={fileActivity} onOpenFile={onOpenFile} />
      </motion.div>
    ) : null;
  const inlineActivity = hasTextFooter ? activityNode : null;
  const trailingActivity = !hasTextFooter ? activityNode : null;

  const renderUsageButton = (key: string) => (
    <MessageUsageButton
      messageStats={messageStats}
      contextMetrics={contextMetrics}
      isOpen={openMenuKey === key}
      onOpenChange={(open) => setOpenMenuKey(open ? key : null)}
    />
  );

  const renderSourcesButton = (key: string) => (
    <MessageSourcesButton
      sources={sources}
      isOpen={openMenuKey === key}
      onOpenChange={(open) => setOpenMenuKey(open ? key : null)}
    />
  );

  return (
    <div
      ref={containerRef}
      className={`relative flex items-start gap-3.5 fade-in ${openMenuKey ? 'z-[35]' : ''}`}
    >
      {/* Assistant Avatar */}
      <div className="hidden sm:flex relative w-8 h-8 items-center justify-center shrink-0 mt-0.5 transition-all duration-300">
        <StrataIcon className={`w-7 h-7 transition-transform ${isStreaming ? 'scale-105' : ''}`} />
        {isStreaming && (
          <span className="absolute inset-0 rounded-full ring-2 ring-primary/40 animate-ping opacity-40" />
        )}
      </div>

      {/* Assistant Message Content */}
      <div className="flex flex-col min-w-0 flex-1 gap-1 items-start max-w-full">
        {segments.map((seg, segIdx) => {
          const isLastSegment = segIdx === segments.length - 1;
          const isMenuOpen = openMenuKey === seg.key;

          if (isWorkSegment(seg)) {
            return (
              <WorkTimeline
                key={seg.key}
                segment={seg}
                isStreaming={isStreaming}
                isLastSegment={isLastSegment}
              />
            );
          }

          if (seg.type === 'text') {
            const isStreamingActiveSegment = isStreaming && isLastSegment;
            const textContent = seg.content || '';
            const isCompacted = (message.metadata as ChatMetadata | undefined)?.isCompactedSummary === true;
            if (!textContent && !isStreamingActiveSegment && !isCompacted) {
              return null;
            }
            return (
              <div key={seg.key} className="flex flex-col items-start w-full min-w-0">
                <div className="leading-relaxed relative select-text cursor-text w-full text-body text-text-primary">
                  <MarkdownRenderer
                    content={textContent}
                    variant="assistant"
                    isStreaming={isStreamingActiveSegment}
                    className="leading-relaxed relative select-text cursor-text text-body text-text-primary"
                  />
                </div>

                {isLastSegment && inlineActivity}

                {isLastSegment && !isStreaming && textContent && (
                  <div className="flex items-center justify-start gap-1 pt-1.5 pb-0.5">
                    {sources.length > 0 && renderSourcesButton(`${seg.key}:sources`)}
                    {hasUsageData && renderUsageButton(`${seg.key}:usage`)}
                    <MessageActionsMenu
                      textContent={textContent}
                      isOpen={isMenuOpen}
                      onOpenChange={(open) => setOpenMenuKey(open ? seg.key : null)}
                      align="left"
                      direction="up"
                    />
                  </div>
                )}
              </div>
            );
          }

          return null;
        })}

        {trailingActivity}

        {!isStreaming && !hasTextFooter && (hasUsageData || sources.length > 0) && (
          <div className="flex items-center justify-start gap-1 pt-1 pb-0.5">
            {sources.length > 0 && renderSourcesButton('sources')}
            {hasUsageData && renderUsageButton('usage')}
          </div>
        )}

        {isStreaming && <InferenceTimer />}
      </div>
    </div>
  );
}

export default React.memo(AssistantMessageItem);
