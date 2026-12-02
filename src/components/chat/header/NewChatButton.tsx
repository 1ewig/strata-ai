'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import { motion } from 'motion/react';

/** Props for the NewChatButton component. */
export interface NewChatButtonProps {
  onNewChat: () => void;
  /** Whether the active conversation is already an unstarted/new chat. */
  isNewChat: boolean;
}

/**
 * Mobile-only new chat button. Hidden while already viewing an unstarted chat.
 */
export default function NewChatButton({ onNewChat, isNewChat }: NewChatButtonProps) {
  if (isNewChat) return null;

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 450, damping: 25 }}
      onClick={onNewChat}
      className="group md:hidden flex items-center justify-center p-2 rounded-xl border border-edge-raised hover:border-edge-hover bg-surface-raised/80 hover:bg-surface-hover text-text-primary shadow-button transition-all duration-150 shrink-0 select-none cursor-pointer"
      title="New chat"
      aria-label="New chat"
    >
      <Plus className="w-4 h-4 text-text-muted group-hover:text-text-primary group-hover:rotate-90 transition-transform duration-200" />
    </motion.button>
  );
}
