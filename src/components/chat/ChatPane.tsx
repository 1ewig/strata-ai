'use client';

import React, { useRef } from 'react';
import { StickToBottom } from 'use-stick-to-bottom';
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

/**
 * Center column of the workspace: header, stick-to-bottom feed (hero or
 * messages), and the composer. Presentational — session hooks stay on the page.
 */
export default React.memo(function ChatPane({
  chatId,
  isNewChat,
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

        <StickToBottom
          className="flex-1 min-h-0 relative overflow-hidden chat-scroll-container"
          resize="auto"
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

        {!isNewChat && (
          <div className="shrink-0 pt-0 pb-4 px-4 animate-slide-up relative z-30">
            <div className="max-w-4xl mx-auto">{chatInputNode}</div>
          </div>
        )}
      </div>
    </ChatInputProvider>
  );
});
