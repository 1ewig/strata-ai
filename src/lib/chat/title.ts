export type ChatTitleResult = { ok: true; title: string } | { ok: false; error: string };

/**
 * Validates a user-entered conversation title.
 * Rejects empty or whitespace-only values and returns the trimmed title.
 */
export function validateChatTitle(rawTitle: string): ChatTitleResult {
  const title = rawTitle.trim();
  if (!title) return { ok: false, error: 'Chat title cannot be empty.' };
  return { ok: true, title };
}
