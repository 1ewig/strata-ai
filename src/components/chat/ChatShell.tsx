'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/client';
import { useSignOut } from '@/hooks/auth/useAuth';
import { useTheme } from '@/hooks/common/useTheme';
import { useConversationsContext } from '@/contexts/ConversationsContext';
import Sidebar from '@/components/sidebar/Sidebar';
import { LoadingScreen } from '@/components/ui/LoadingScreen';

/**
 * Persistent `/chat-id/*` workspace shell: verifies the session once at the
 * layout boundary and keeps `Sidebar` mounted across conversation switches.
 */
export default function ChatShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const { isPending: isSigningOut, handleSignOut } = useSignOut();
  const { isDark, toggle: toggleTheme } = useTheme();
  const {
    conversations,
    conversationCount,
    activeConversationId,
    isCurrentChatEmpty,
    handleNewChat,
    handleDeleteConversation,
    handleRenameConversation,
    handleTogglePinConversation,
  } = useConversationsContext();

  useEffect(() => {
    if (!isSessionPending && !session?.user) {
      router.replace('/auth/signin');
    }
  }, [session, isSessionPending, router]);

  if (isSessionPending || !session?.user) {
    return <LoadingScreen message="Verifying session..." />;
  }

  return (
    <main className="h-dvh max-h-dvh bg-surface-base text-text-primary flex overflow-hidden font-sans">
      <Sidebar
        conversations={conversations}
        conversationCount={conversationCount}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        isCurrentChatEmpty={isCurrentChatEmpty}
        onDelete={handleDeleteConversation}
        onRename={handleRenameConversation}
        onTogglePin={handleTogglePinConversation}
        session={session}
        isSigningOut={isSigningOut}
        onSignOut={handleSignOut}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
      {children}
    </main>
  );
}
