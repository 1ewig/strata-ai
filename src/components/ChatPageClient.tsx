'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/client';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import { useChatSession } from '@/hooks/chat/useChatSession';
import { useContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';
import { useConversations } from '@/hooks/conversations/useConversations';
import { useSignOut } from '@/hooks/auth/useAuth';
import { useTheme } from '@/hooks/common/useTheme';
import { useChatUI } from '@/contexts/ChatUIContext';
import Sidebar from '@/components/sidebar/Sidebar';
import WorkspaceDrawer from '@/components/workspace/WorkspaceDrawer';
import ChatPane from '@/components/chat/ChatPane';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { prewarmHighlighter } from '@/lib/code/shiki-highlighter';

export interface ChatPageClientProps {
  chatId: string;
}

/**
 * Workspace page composer: auth/RLS, session hooks, and the 3-pillar shell.
 * The center column lives in `ChatPane`.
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
    currentConv.userId &&
    currentConv.userId !== userId
  );

  const { isPending: isSigningOut, handleSignOut } = useSignOut();
  const { isDark, toggle: toggleTheme } = useTheme();

  React.useEffect(() => {
    if (!isSessionPending && !session?.user) {
      router.replace('/auth/signin');
    }
  }, [session, isSessionPending, router]);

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
    conversationCount,
    handleNewChat,
    handleDeleteConversation,
    handleRenameConversation,
    handleTogglePinConversation,
  } = useConversations(userId, chatId, isNewChat);

  const handleOpenFile = React.useCallback(
    (fileId: string) => {
      handleSelectFile(fileId);
      openWorkspaceDrawer();
    },
    [handleSelectFile, openWorkspaceDrawer],
  );

  if (isSessionPending || !session?.user || isUnauthorized) {
    return (
      <LoadingScreen
        message={isUnauthorized ? 'Redirecting to your workspace...' : 'Verifying session...'}
      />
    );
  }

  const activeConversation = conversations?.find((c) => c.id === chatId);
  const headerTitle = isNewChat
    ? 'Chat Workspace'
    : activeConversation?.title || 'Chat Workspace';

  return (
    <main className="h-dvh max-h-dvh bg-surface-base text-text-primary flex overflow-hidden font-sans">
      <Sidebar
        conversations={conversations}
        conversationCount={conversationCount}
        activeConversationId={chatId}
        onNewChat={handleNewChat}
        isCurrentChatEmpty={isNewChat}
        onDelete={handleDeleteConversation}
        onRename={handleRenameConversation}
        onTogglePin={handleTogglePinConversation}
        session={session}
        isSigningOut={isSigningOut}
        onSignOut={handleSignOut}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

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
    </main>
  );
}
