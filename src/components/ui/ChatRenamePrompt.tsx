'use client';

import RenamePrompt from '@/components/ui/RenamePrompt';

interface ChatRenamePromptProps {
  /** Chat currently being renamed; `null` keeps the prompt closed. */
  renamingChat: { title: string } | null;
  /** Validation error from the last save attempt. */
  error: string | null;
  /** Callback fired with the current input value. */
  onSubmit: (value: string) => void;
  /** Callback fired when the prompt is dismissed. */
  onCancel: () => void;
}

/**
 * RenamePrompt preconfigured for conversation titles so the sidebar and chat
 * header share one overlay.
 */
export default function ChatRenamePrompt({
  renamingChat,
  error,
  onSubmit,
  onCancel,
}: ChatRenamePromptProps) {
  return (
    <RenamePrompt
      isOpen={Boolean(renamingChat)}
      title="Rename Chat"
      label="Chat title"
      initialValue={renamingChat?.title || 'Untitled Chat'}
      error={error}
      onSubmit={onSubmit}
      onCancel={onCancel}
      selectOnOpen={false}
    />
  );
}
