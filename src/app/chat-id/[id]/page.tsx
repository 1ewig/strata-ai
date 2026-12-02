import type { Metadata } from 'next';
import ChatPageClient from '@/components/ChatPageClient';

/**
 * Auth-gated workspace URLs must never surface in search results: noindex
 * overrides the permissive robots default inherited from the root layout,
 * while robots.ts disallows crawling the path entirely.
 */
export const metadata: Metadata = {
  title: 'Chat',
  robots: { index: false, follow: false },
};

/**
 * Dynamic chat workspace route: resolves route params on the server and
 * delegates chat state & workspace rendering to ChatPageClient inside the
 * persistent `ChatLayout`.
 */
export default async function ChatIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: chatId } = await params;
  return <ChatPageClient chatId={chatId} />;
}
