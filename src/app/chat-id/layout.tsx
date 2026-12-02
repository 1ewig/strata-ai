import { ChatUIProvider } from '@/contexts/ChatUIContext';
import { ConversationsProvider } from '@/contexts/ConversationsContext';
import ChatShell from '@/components/chat/ChatShell';

/**
 * Persistent layout for `/chat-id/*` routes: keeps shell UI state, the
 * conversation list subscription, and `Sidebar` mounted across chat switches.
 */
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChatUIProvider>
      <ConversationsProvider>
        <ChatShell>{children}</ChatShell>
      </ConversationsProvider>
    </ChatUIProvider>
  );
}
