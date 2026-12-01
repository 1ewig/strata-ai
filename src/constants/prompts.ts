import { Globe, FileText, Compass, type LucideIcon } from 'lucide-react';

/** Quick-action suggestion chips for the Dribbble-style hero empty state. */
export interface SuggestionChip {
  icon: LucideIcon;
  label: string;
  prompt: string;
}

/**
 * Open-ended prompt seeds injected into the chat input when a chip is clicked.
 * Intentionally incomplete so the user finishes the thought themselves rather
 * than sending a pre-written end-to-end message.
 */
export const SUGGESTION_CHIPS: SuggestionChip[] = [
  {
    icon: Globe,
    label: 'Web Research',
    prompt: 'Search the web for ',
  },
  {
    icon: FileText,
    label: 'Draft Document',
    prompt: 'Draft a document about ',
  },
  {
    icon: Compass,
    label: 'Analyze Workspace',
    prompt: 'Analyze my workspace and ',
  },
];

/** Pool of short, engaging welcome greetings for new chats. */
export const WELCOME_MESSAGES: readonly string[] = [
  'Ready when you are',
  "Let's make something great",
  'Pick a place to start',
  'How can I help you today',
  "What's on your mind today",

];

/** Default placeholder prompt for the chat input. */
export const CHAT_INPUT_PLACEHOLDER = 'Ask Strata';

/**
 * Returns a stable welcome greeting for a given conversation ID using deterministic hashing.
 *
 * @param chatId - Optional unique conversation ID
 * @returns Welcome greeting string
 */
export function getWelcomeMessage(chatId?: string): string {
  if (!chatId) return WELCOME_MESSAGES[0];
  let hash = 0;
  for (let i = 0; i < chatId.length; i++) {
    hash = (hash << 5) - hash + chatId.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % WELCOME_MESSAGES.length;
  return WELCOME_MESSAGES[index];
}
