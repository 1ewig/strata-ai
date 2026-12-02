'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StickToBottom, type StickToBottomContext } from 'use-stick-to-bottom';
import { ArrowDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { WorkspaceFile } from '@/lib/db/schemas';
import type { ChatMessage } from '@/lib/ai/token-usage';
import type { ContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';
import type { ProcessedImage } from '@/lib/attachments/images';
import type { ProcessedDocument } from '@/lib/attachments/documents';
import { ChatInputProvider } from '@/contexts/ChatInputContext';
import ChatHeader from '@/components/chat/header/ChatHeader';
import ChatInput from '@/components/chat/input/ChatInput';
import ChatHero from '@/components/chat/ChatHero';
import MessageList from '@/components/chat/message/MessageList';
import { pillFloatVariants } from '@/constants/animations';

export interface ChatPaneProps {
  chatId: string;
  isNewChat: boolean;
  /** True while Dexie is resolving the active conversation's message history. */
  isMessagesLoading?: boolean;
  title: string;
  conversationTitle?: string;
  files?: WorkspaceFile[];
  onNewChat: () => void;
  onRename?: (id: string, newTitle: string) => Promise<void>;
  messages: ChatMessage[];
  isLoading: boolean;
  contextMetrics?: ContextWindowMetrics | null;
  onOpenFile?: (fileId: string) => void;
  onSendMessage: (text: string, images?: ProcessedImage[], documents?: ProcessedDocument[]) => void;
  onTriggerCompaction?: () => void;
  onStop?: () => void;
  isCompacting?: boolean;
  model: string;
  thinkingLevel?: string;
  onModelSelect?: (modelId: string) => void;
  onThinkingLevelChange?: (level: string) => void;
  isContextWindowExhausted?: boolean;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Center column of the workspace: header, stick-to-bottom feed (hero or
 * messages), and the composer. Presentational — session hooks stay on the page.
 */
export default React.memo(function ChatPane({
  chatId,
  isNewChat,
  isMessagesLoading = false,
  title,
  conversationTitle,
  files,
  onNewChat,
  onRename,
  messages,
  isLoading,
  contextMetrics,
  onOpenFile,
  onSendMessage,
  onTriggerCompaction,
  onStop,
  isCompacting = false,
  model,
  thinkingLevel,
  onModelSelect,
  onThinkingLevelChange,
  isContextWindowExhausted = false,
}: ChatPaneProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef<StickToBottomContext | null>(null);

  const feedMode = isMessagesLoading ? 'loading' : isNewChat ? 'hero' : 'feed';
  const feedKey = `${chatId}:${feedMode}`;

  // Keep resize="instant" briefly on feed entry so post-mount Shiki/KaTeX
  // height growth snaps cleanly instead of spring-scrolling down the history.
  const [prevFeedKey, setPrevFeedKey] = useState(feedKey);
  const [isSettlingScroll, setIsSettlingScroll] = useState(feedMode === 'feed');
  if (prevFeedKey !== feedKey) {
    setPrevFeedKey(feedKey);
    setIsSettlingScroll(feedMode === 'feed');
  }

  useIsomorphicLayoutEffect(() => {
    if (feedMode !== 'feed') return;

    const ctx = stickToBottomRef.current;
    if (ctx?.scrollRef.current) {
      ctx.state.scrollTop = ctx.state.calculatedTargetScrollTop;
    }

    const timer = setTimeout(() => setIsSettlingScroll(false), 200);
    return () => clearTimeout(timer);
  }, [feedKey, feedMode]);

  const chatInputNode = (
    <ChatInput
      onSendMessage={onSendMessage}
      onTriggerCompaction={onTriggerCompaction}
      onStop={onStop}
      isLoading={isLoading}
      isCompacting={isCompacting}
      model={model}
      thinkingLevel={thinkingLevel}
      onModelSelect={onModelSelect}
      onThinkingLevelChange={onThinkingLevelChange}
      isContextWindowExhausted={isContextWindowExhausted}
    />
  );

  return (
    <ChatInputProvider>
      <div className="flex-1 flex flex-col h-dvh overflow-hidden min-w-0 relative">
        <ChatHeader
          title={title}
          files={files}
          onNewChat={onNewChat}
          isNewChat={isNewChat}
          conversationId={chatId}
          conversationTitle={conversationTitle}
          onRename={onRename}
        />

        {isMessagesLoading ? (
          <div
            className="flex-1 min-h-0 flex items-center justify-center p-6"
            role="status"
            aria-label="Loading conversation"
          >
            <div
              className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"
              aria-hidden="true"
            />
          </div>
        ) : (
          <StickToBottom
            key={feedKey}
            contextRef={stickToBottomRef}
            className="flex-1 min-h-0 relative overflow-hidden chat-scroll-container"
            resize={isSettlingScroll ? 'instant' : 'auto'}
            initial="instant"
          >
            {(context) => (
              <>
                <StickToBottom.Content
                  scrollClassName="chat-scroll-container"
                  className={`max-w-4xl w-full mx-auto px-4 ${
                    isNewChat ? 'min-h-full flex flex-col justify-center py-6' : 'pt-4 pb-3.5'
                  }`}
                >
                  {isNewChat ? (
                    <ChatHero chatId={chatId} chatInputNode={chatInputNode} />
                  ) : (
                    <MessageList
                      messages={messages}
                      isLoading={isLoading}
                      contextMetrics={contextMetrics}
                      messagesEndRef={messagesEndRef}
                      onOpenFile={onOpenFile}
                    />
                  )}
                </StickToBottom.Content>

                {!isNewChat && (
                  <AnimatePresence>
                    {!context.isAtBottom && (
                      <motion.div
                        key="scroll-to-bottom"
                        variants={pillFloatVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
                      >
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => context.scrollToBottom()}
                          className="flex items-center gap-1.5 rounded-full border border-edge-raised bg-surface-raised/95 dark:bg-surface-raised/90 px-3.5 py-1.5 text-caption font-semibold text-text-primary hover:text-text-bright shadow-card-lg backdrop-blur-md transition-colors cursor-pointer select-none"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-primary" />
                          <span>Scroll to bottom</span>
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </>
            )}
          </StickToBottom>
        )}

        {!isMessagesLoading && !isNewChat && (
          <div className="shrink-0 pt-0 pb-4 px-4 relative z-30">
            <div className="max-w-4xl mx-auto">{chatInputNode}</div>
          </div>
        )}
      </div>
    </ChatInputProvider>
  );
});
