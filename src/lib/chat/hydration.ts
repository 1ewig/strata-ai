/**
 * Resolves the effective message list and hydration-loading state during initial
 * Dexie load or client-side chat switching, preventing an empty-state flash
 * between route change, IndexedDB resolution, and `useChat.setMessages`.
 */
export function resolveSessionMessages<T>(params: {
  chatId: string;
  loadedChatId: string | null;
  chatMessages: T[];
  dexieMessages: T[] | undefined;
  isUnauthorized: boolean;
}): {
  messages: T[];
  isMessagesLoading: boolean;
} {
  const { chatId, loadedChatId, chatMessages, dexieMessages, isUnauthorized } = params;

  if (isUnauthorized) {
    return { messages: [], isMessagesLoading: false };
  }

  if (loadedChatId === chatId) {
    return { messages: chatMessages, isMessagesLoading: false };
  }

  if (dexieMessages !== undefined) {
    return { messages: dexieMessages, isMessagesLoading: false };
  }

  return { messages: [], isMessagesLoading: true };
}
