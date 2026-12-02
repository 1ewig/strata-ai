'use client';

import React, { useCallback } from 'react';
import type { WorkspaceFile } from '@/lib/db/schemas';
import HeaderSidebarToggles from './HeaderSidebarToggles';
import NewChatButton from './NewChatButton';
import FilesButton from './FilesButton';
import ChatRenamePrompt from '@/components/ui/ChatRenamePrompt';
import { useChatUI } from '@/contexts/ChatUIContext';
import { useConversationRename } from '@/hooks/conversations/useConversationRename';

/** Props for the ChatHeader component. */
export interface ChatHeaderProps {
  title?: string;
  files?: WorkspaceFile[];
  onOpenDrawer?: () => void;
  onNewChat: () => void;
  /** Whether the active conversation is already an unstarted/new chat. */
  isNewChat?: boolean;
  /** Id of the open conversation; required to rename from the header title. */
  conversationId?: string;
  /** Current persisted title used to prefill the rename prompt. */
  conversationTitle?: string;
  /** Renames the open conversation. */
  onRename?: (id: string, newTitle: string) => Promise<void>;
}

/**
 * Sticky chat header with conversation title (click to rename), workspace
 * files button, mobile sidebar toggle, and mobile new chat button.
 * Acts as the parent orchestrator for header elements.
 */
export default React.memo(function ChatHeader({
  title,
  files,
  onOpenDrawer,
  onNewChat,
  isNewChat = false,
  conversationId,
  conversationTitle,
  onRename,
}: ChatHeaderProps) {
  const { openSidebar, isSidebarCollapsed, expandSidebar, openWorkspaceDrawer } = useChatUI();
  const handleOpenDrawer = onOpenDrawer ?? openWorkspaceDrawer;
  const { renamingChat, renameError, startRename, cancelRename, submitRename } =
    useConversationRename(onRename);

  const canRename = Boolean(conversationId && onRename && !isNewChat);
  const handleTitleClick = useCallback(() => {
    if (!conversationId) return;
    startRename({ id: conversationId, title: conversationTitle || 'Untitled Chat' });
  }, [conversationId, conversationTitle, startRename]);

  const displayTitle = title || 'Chat Workspace';
  const titleClassName =
    'text-label font-semibold text-text-primary truncate w-fit max-w-[160px] sm:max-w-md';

  return (
    <header className={`h-14 border-b ${isNewChat ? 'border-transparent' : 'border-edge-default'} bg-surface-base/80 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between shrink-0 z-40 relative`}>
      <div className="flex items-center gap-2 min-w-0">
        <HeaderSidebarToggles
          onOpenSidebar={openSidebar}
          isSidebarCollapsed={isSidebarCollapsed}
          onExpandSidebar={expandSidebar}
        />
        {!isNewChat &&
          (canRename ? (
            <button
              type="button"
              onClick={handleTitleClick}
              className={`${titleClassName} min-w-0 text-left rounded-lg hover:text-text-bright transition-colors duration-150 cursor-pointer`}
              title="Rename chat"
              aria-label="Rename chat"
            >
              {displayTitle}
            </button>
          ) : (
            <span className={titleClassName}>{displayTitle}</span>
          ))}
      </div>

      {/* Right Side Buttons */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <NewChatButton onNewChat={onNewChat} isNewChat={isNewChat} />

        {/* Workspace Files Drawer Button (Visible on all viewports) */}
        <FilesButton files={files} onOpenDrawer={handleOpenDrawer} />
      </div>

      <ChatRenamePrompt
        renamingChat={renamingChat}
        error={renameError}
        onSubmit={submitRename}
        onCancel={cancelRename}
      />
    </header>
  );
});
