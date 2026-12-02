'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useParams } from 'next/navigation';
import { useSession } from '@/lib/auth/client';
import { useConversations } from '@/hooks/conversations/useConversations';
import type { Conversation } from '@/lib/db/database';

interface ConversationsContextType {
  conversations: Conversation[] | undefined;
  conversationCount: number;
  activeConversationId: string;
  isCurrentChatEmpty: boolean;
  setChatEmptyState: (chatId: string, isEmpty: boolean) => void;
  handleNewChat: () => Promise<void>;
  handleDeleteConversation: (id: string) => Promise<void>;
  handleRenameConversation: (id: string, newTitle: string) => Promise<void>;
  handleTogglePinConversation: (id: string) => Promise<void>;
}

const ConversationsContext = createContext<ConversationsContextType | undefined>(undefined);

/**
 * Owns the shared Dexie conversation list and actions across `/chat-id/*`
 * navigations so the sidebar never remounts or re-queries when switching chats.
 */
export function ConversationsProvider({ children }: { children: React.ReactNode }) {
  const params = useParams<{ id?: string }>();
  const activeConversationId = typeof params?.id === 'string' ? params.id : '';

  const { data: session } = useSession();
  const userId = session?.user?.id;

  const [emptyState, setEmptyState] = useState<{ chatId: string; isEmpty: boolean }>({
    chatId: '',
    isEmpty: false,
  });

  const setChatEmptyState = useCallback((chatId: string, isEmpty: boolean) => {
    setEmptyState((prev) =>
      prev.chatId === chatId && prev.isEmpty === isEmpty ? prev : { chatId, isEmpty },
    );
  }, []);

  const isCurrentChatEmpty = Boolean(
    activeConversationId &&
      emptyState.chatId === activeConversationId &&
      emptyState.isEmpty,
  );

  const {
    conversations,
    conversationCount,
    handleNewChat,
    handleDeleteConversation,
    handleRenameConversation,
    handleTogglePinConversation,
  } = useConversations(userId, activeConversationId || undefined, isCurrentChatEmpty);

  const value = useMemo<ConversationsContextType>(
    () => ({
      conversations,
      conversationCount,
      activeConversationId,
      isCurrentChatEmpty,
      setChatEmptyState,
      handleNewChat,
      handleDeleteConversation,
      handleRenameConversation,
      handleTogglePinConversation,
    }),
    [
      conversations,
      conversationCount,
      activeConversationId,
      isCurrentChatEmpty,
      setChatEmptyState,
      handleNewChat,
      handleDeleteConversation,
      handleRenameConversation,
      handleTogglePinConversation,
    ],
  );

  return (
    <ConversationsContext.Provider value={value}>
      {children}
    </ConversationsContext.Provider>
  );
}

/** Reads the shared conversation list and actions from the nearest ConversationsProvider. */
export function useConversationsContext() {
  const context = useContext(ConversationsContext);
  if (!context) {
    throw new Error('useConversationsContext must be used within a ConversationsProvider');
  }
  return context;
}
