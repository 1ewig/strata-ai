'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/client';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import { useChatSession } from '@/hooks/chat/useChatSession';
import { useContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';
import { useConversationsContext } from '@/contexts/ConversationsContext';
import { useChatUI } from '@/contexts/ChatUIContext';
import WorkspaceDrawer from '@/components/workspace/WorkspaceDrawer';
import ChatPane from '@/components/chat/ChatPane';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { prewarmHighlighter } from '@/lib/code/shiki-highlighter';

export interface ChatPageClientProps {
  chatId: string;
}

/**
 * Conversation workspace composer: verifies Dexie RLS ownership, binds
 * `useChatSession` to the active chat, and renders `ChatPane` + `WorkspaceDrawer`
 * inside the persistent `ChatShell`.
 */
export default function ChatPageClient({ chatId }: ChatPageClientProps) {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const userId = session?.user?.id;

  const currentConv = useLiveQuery(() => db.conversations.get(chatId), [chatId]);
  const isUnauthorized = Boolean(
    !isSessionPending &&
    userId &&
    currentConv &&
    currentConv.id === chatId &&
    currentConv.userId &&
    currentConv.userId !== userId
  );

  React.useEffect(() => {
    if (isUnauthorized) {
      router.replace('/');
    }
  }, [isUnauthorized, router]);

  React.useEffect(() => {
    prewarmHighlighter();
  }, []);

  const { openWorkspaceDrawer } = useChatUI();

  const {
    model,
    thinkingLevel,
    files,
    activeFileId,
    displayMessages,
    isMessagesLoading,
    tokenUsage,
    isContextWindowExhausted,
    isLoading,
    isCompacting,
    handleSendMessage,
    handleTriggerCompaction,
    handleStop,
    handleSelectFile,
    handleCreateFile,
    handleUpdateFile,
    handleDeleteFile,
    handleModelSelect,
    handleThinkingLevelChange,
  } = useChatSession(chatId);

  const contextMetrics = useContextWindowMetrics(model, tokenUsage);

  const isNewChat = !isMessagesLoading && displayMessages.length === 0 && !isLoading;

  const {
    conversations,
    setChatEmptyState,
    handleNewChat,
    handleRenameConversation,
  } = useConversationsContext();

  React.useEffect(() => {
    setChatEmptyState(chatId, isNewChat);
  }, [chatId, isNewChat, setChatEmptyState]);

  const handleOpenFile = React.useCallback(
    (fileId: string) => {
      handleSelectFile(fileId);
      openWorkspaceDrawer();
    },
    [handleSelectFile, openWorkspaceDrawer],
  );

  if (isUnauthorized) {
    return (
      <LoadingScreen
        className="min-h-0 flex-1"
        message="Redirecting to your workspace..."
      />
    );
  }

  const activeConversation = conversations?.find((c) => c.id === chatId);
  const headerTitle = isNewChat
    ? 'Chat Workspace'
    : activeConversation?.title || 'Chat Workspace';

  return (
    <>
      <ChatPane
        chatId={chatId}
        isNewChat={isNewChat}
        isMessagesLoading={isMessagesLoading}
        title={headerTitle}
        conversationTitle={activeConversation?.title}
        files={files}
        onNewChat={handleNewChat}
        onRename={handleRenameConversation}
        messages={displayMessages}
        isLoading={isLoading}
        contextMetrics={contextMetrics}
        onOpenFile={handleOpenFile}
        onSendMessage={handleSendMessage}
        onTriggerCompaction={handleTriggerCompaction}
        onStop={handleStop}
        isCompacting={isCompacting}
        model={model}
        thinkingLevel={thinkingLevel}
        onModelSelect={handleModelSelect}
        onThinkingLevelChange={handleThinkingLevelChange}
        isContextWindowExhausted={isContextWindowExhausted}
      />

      <WorkspaceDrawer
        files={files}
        activeFileId={activeFileId}
        onSelectFile={handleSelectFile}
        onUpdateFile={handleUpdateFile}
        onCreateFile={handleCreateFile}
        onDeleteFile={handleDeleteFile}
        isLoading={isLoading}
      />
    </>
  );
}
