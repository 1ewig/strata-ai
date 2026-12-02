'use client';

import { useState, useCallback } from 'react';
import { validateChatTitle } from '@/lib/chat/title';

export interface RenamingChat {
  id: string;
  title: string;
}

/**
 * Owns conversation-rename state for the shared RenamePrompt: which chat is
 * being renamed, validation errors, and applying the new title.
 */
export function useConversationRename(
  onRename?: (id: string, newTitle: string) => Promise<void>,
) {
  const [renamingChat, setRenamingChat] = useState<RenamingChat | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);

  const startRename = useCallback((chat: RenamingChat) => {
    setRenameError(null);
    setRenamingChat(chat);
  }, []);

  const cancelRename = useCallback(() => {
    setRenamingChat(null);
    setRenameError(null);
  }, []);

  const submitRename = useCallback(
    (rawTitle: string) => {
      if (!renamingChat) return;
      const result = validateChatTitle(rawTitle);
      if (!result.ok) {
        setRenameError(result.error);
        return;
      }
      void onRename?.(renamingChat.id, result.title);
      cancelRename();
    },
    [renamingChat, onRename, cancelRename],
  );

  return { renamingChat, renameError, startRename, cancelRename, submitRename };
}
