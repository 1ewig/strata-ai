'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useChat } from '@ai-sdk/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import { createConversation, updateConversationTitle } from '@/lib/db/conversations';
import { useModelSettings } from './useModelSettings';
import { useWorkspaceFiles } from '../workspace/useWorkspaceFiles';
import { useChatTransport } from './useChatTransport';
import { useCompaction } from './useCompaction';
import { handleChatError } from '@/agent/client/error-handler';
import { reconcileFinishedStep } from '@/agent/client/reconciler';
import { useThrottledMessages } from './useThrottledMessages';
import { resolveSessionMessages } from '@/lib/chat/hydration';
import { calculateTokenMetrics, ChatMetadata } from '@/lib/ai/token-usage';
import { getModelContextWindow } from '@/lib/ai/models';
import { buildQuotaError } from '@/lib/limits';
import type { ProcessedImage } from '@/lib/attachments/images';
import type { ProcessedDocument } from '@/lib/attachments/documents';
import { useRateLimit } from '@/contexts/RateLimitContext';
import { useSession } from '@/lib/auth/client';

/**
 * Structural message type carrying provider-reported usage metadata. Kept loose
 * (role + metadata only) so it stays compatible with the SDK version nested
 * under @ai-sdk/react without coupling to a specific `UIMessage` generic.
 */
export interface UsageMessage {
  role?: string;
  metadata?: ChatMetadata;
}

/**
 * Orchestrator hook for a single chat session.
 * Owns the AI chat stream, model/workspace sub-hooks, Dexie persistence, and
 * quota gating, returning everything a chat page needs to render and send.
 * @param chatId - The Dexie id of the active conversation.
 * @returns Chat state, workspace/model controls, and send/quota helpers.
 */
export function useChatSession(chatId: string) {
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const {
    rateLimitData,
    quotaError,
    updateRateLimitData,
    setQuotaError,
    clearQuotaError,
    checkQuotaStatus,
  } = useRateLimit();

  const dexieMessagesQuery = useLiveQuery(
    () =>
      db.messages
        .where('chatId')
        .equals(chatId)
        .sortBy('timestamp')
        .then((messages) => ({ chatId, messages })),
    [chatId],
  );
  const dexieMessages =
    dexieMessagesQuery?.chatId === chatId ? dexieMessagesQuery.messages : undefined;

  const rawCurrentConv = useLiveQuery(
    () => db.conversations.get(chatId),
    [chatId],
  );
  const currentConv = rawCurrentConv?.id === chatId ? rawCurrentConv : undefined;

  // Modular specialized sub-hooks
  const modelSettings = useModelSettings(chatId, currentConv);
  const workspace = useWorkspaceFiles(chatId, currentConv);

  // Refs mirror sub-hook values so the memoized transport always reads current state
  const filesRef = useRef(workspace.files);
  const modelRef = useRef(modelSettings.model);
  const thinkingLevelRef = useRef(modelSettings.thinkingLevel);

  useEffect(() => {
    filesRef.current = workspace.files;
  }, [workspace.files]);

  useEffect(() => {
    modelRef.current = modelSettings.model;
  }, [modelSettings.model]);

  useEffect(() => {
    thinkingLevelRef.current = modelSettings.thinkingLevel;
  }, [modelSettings.thinkingLevel]);

  const isUnauthorized = Boolean(
    userId && currentConv && currentConv.userId && currentConv.userId !== userId
  );

  // Ensure conversation exists in DB
  useEffect(() => {
    if (!chatId || !userId) return;
    db.conversations.get(chatId).then((existing) => {
      if (!existing) {
        createConversation(chatId, 'New Chat', modelSettings.model, modelSettings.thinkingLevel, userId);
      }
    });
  }, [chatId, modelSettings.model, modelSettings.thinkingLevel, userId]);

  // Tracks how many times the assistant has been re-invoked for a single user turn
  const continuationCountRef = useRef<number>(0);
  const sendMessageRef = useRef<((msg: { text: string }) => void) | null>(null);
  const chatRef = useRef<any>(null);
  const chatIdRef = useRef(chatId);

  useEffect(() => {
    chatIdRef.current = chatId;
  }, [chatId]);

  // Modular transport creation hook
  const transport = useChatTransport({
    filesRef,
    modelRef,
    thinkingLevelRef,
    chatIdRef,
    chatRef,
    updateRateLimitData,
    setQuotaError,
    checkQuotaStatus,
  });

  // Modular context compaction hook
  const { isCompacting, triggerCompaction } = useCompaction({
    chatId,
    userId,
    filesRef,
    chatRef,
    continuationCountRef,
    sendMessageRef,
    updateRateLimitData,
    setQuotaError,
    checkQuotaStatus,
  });

  const chat = useChat({
    id: chatId,
    transport: transport as any,
    onData: useCallback(
      (dataPart: any) => {
        if (dataPart?.type === 'data-workspace' && dataPart.data) {
          const { event, file, fileId } = dataPart.data;
          if (event === 'file-updated' && file) {
            workspace.handleUpdateFile(file);
          } else if (event === 'file-deleted' && fileId) {
            workspace.handleDeleteFile(fileId);
          }
        }
      },
      [workspace],
    ),
    onError: useCallback(
      (err: Error) => {
        handleChatError({
          err,
          chatId,
          userId,
          chatRef,
          setQuotaError,
        });
        void checkQuotaStatus();
      },
      [chatId, userId, setQuotaError, checkQuotaStatus],
    ),
    onFinish: useCallback(
      async ({
        message,
        messages: allMessages,
        finishReason,
      }: {
        message: unknown;
        messages: unknown[];
        finishReason?: string;
      }) => {
        // Ensure allMessages includes the latest finished message's metadata
        const lastFinishedMsg = message as any;
        const fullMessages = (allMessages as any[]).map((m) =>
          m.id === lastFinishedMsg?.id ? { ...m, ...lastFinishedMsg } : m
        );
        if (lastFinishedMsg && !fullMessages.some((m) => m.id === lastFinishedMsg.id)) {
          fullMessages.push(lastFinishedMsg);
        }

        await reconcileFinishedStep({
          chatId,
          userId,
          message: lastFinishedMsg,
          allMessages: fullMessages,
          finishReason,
          continuationCountRef,
          sendMessageRef,
        });
      },
      [chatId, userId],
    ),
  });

  useEffect(() => {
    chatRef.current = chat;
    sendMessageRef.current = chat.sendMessage;
  }, [chat]);

  // Drop the trailing empty assistant message produced when the stream was cut off by a quota error
  useEffect(() => {
    if (quotaError && chat.messages.length > 0) {
      const lastMsg: any = chat.messages[chat.messages.length - 1];
      const isPartless = !lastMsg.parts || lastMsg.parts.length === 0;
      const isTextEmpty = lastMsg.parts?.every((p: any) => p.type === 'text' && (!p.text || p.text.trim() === ''));
      if (lastMsg.role === 'assistant' && (isPartless || isTextEmpty)) {
        chat.setMessages(chat.messages.slice(0, -1));
      }
    }
  }, [quotaError, chat]);

  const [hydratedChatId, setHydratedChatId] = useState<string | null>(null);

  // Hydrate chat messages from Dexie on mount or chat switch
  useEffect(() => {
    if (isUnauthorized) {
      setHydratedChatId(chatId);
      chat.setMessages([]);
      return;
    }

    if (dexieMessages !== undefined && hydratedChatId !== chatId) {
      setHydratedChatId(chatId);
      chat.setMessages(dexieMessages as any);
    }
  }, [chatId, dexieMessages, hydratedChatId, chat, isUnauthorized]);

  const { messages: resolvedMessages, isMessagesLoading } = resolveSessionMessages({
    chatId,
    loadedChatId: hydratedChatId,
    chatMessages: chat.messages,
    dexieMessages: dexieMessages as typeof chat.messages | undefined,
    isUnauthorized,
  });

  const currentConvTitle = currentConv?.title;

  // The active model's context window in tokens.
  const contextWindow = getModelContextWindow(modelSettings.model);

  // Accurate active context window metrics and session totals (Claude Code / OpenCode / Codex standard).
  const tokenMetrics = useMemo(
    () => calculateTokenMetrics(resolvedMessages as UsageMessage[], contextWindow),
    [resolvedMessages, contextWindow],
  );

  // Refuse further sends in this conversation once active context usage has crossed the model window.
  const isContextWindowExhausted = tokenMetrics != null && tokenMetrics.active.totalTokens >= contextWindow;

  /**
   * Sends a user message after validating quota, auto-titling the conversation on its first message.
   * Image and document attachments ride along as AI SDK `file` UI parts (data URLs).
   * @param text - The raw message text to send.
   * @param images - Optional processed image attachments to include.
   * @param documents - Optional processed document attachments to include.
   */
  const handleSendMessage = useCallback(
    (text: string, images?: ProcessedImage[], documents?: ProcessedDocument[]) => {
      continuationCountRef.current = 0;
      const trimmed = text.trim();
      const canSend = (chat.status === 'ready' || chat.status === 'error' || chat.status !== 'streaming') && !isCompacting;
      const hasImages = Array.isArray(images) && images.length > 0;
      const hasDocs = Array.isArray(documents) && documents.length > 0;
      if ((trimmed || hasImages || hasDocs) && canSend) {
        if (chat.status !== 'ready' && chat.stop) {
          chat.stop();
        }
        if (rateLimitData && (rateLimitData.remaining5h <= 0 || rateLimitData.remainingWeek <= 0)) {
          const err = buildQuotaError(rateLimitData.remaining5h, rateLimitData.remainingWeek, rateLimitData.retryAfter);
          if (err) { setQuotaError(err); }
          return;
        }
        if (isContextWindowExhausted) {
          setQuotaError({
            message:
              contextWindow > 0
                ? `Context window reached (${contextWindow.toLocaleString()} tokens). Compact history or start a new chat to continue.`
                : 'Context window reached. Compact history or start a new chat to continue.',
          });
          return;
        }
        setQuotaError(null);
        if (!currentConvTitle || currentConvTitle === 'New Chat') {
          const titleSource = trimmed || images?.[0]?.filename || documents?.[0]?.filename || 'New Chat';
          const autoTitle = titleSource.length > 40 ? `${titleSource.slice(0, 40)}...` : titleSource;
          updateConversationTitle(chatId, autoTitle);
        }
        // Build the UI-message parts: file parts (data URLs) first, then the text.
        // convertToModelMessages turns these into multimodal model content on the server.
        const parts: any[] = [];
        if (hasImages) {
          images.forEach((image) => {
            parts.push({
              type: 'file',
              mediaType: image.mediaType,
              filename: image.filename,
              url: image.dataUrl,
            });
          });
        }
        if (hasDocs) {
          documents.forEach((doc) => {
            parts.push({
              type: 'file',
              mediaType: doc.mediaType,
              filename: doc.filename,
              url: doc.dataUrl,
              size: doc.size,
            });
          });
        }
        if (trimmed) {
          parts.push({ type: 'text', text: trimmed });
        }
        chat.sendMessage({ parts });
      }
    },
    [chat, chatId, currentConvTitle, rateLimitData, setQuotaError, isContextWindowExhausted, contextWindow, isCompacting],
  );

  const handleStop = useCallback(() => {
    if (chat.stop) {
      chat.stop();
    }
  }, [chat]);

  const isLoading = ((chat.status === 'streaming' || chat.status === 'submitted') && !quotaError) || isCompacting;

  const handleTriggerCompaction = useCallback(() => {
    if (chat.messages.length > 0 && !isCompacting && !isLoading) {
      setQuotaError(null);
      triggerCompaction(chat.messages);
    }
  }, [chat.messages, isCompacting, isLoading, setQuotaError, triggerCompaction]);

  const isStreaming = chat.status === 'streaming' || isCompacting;
  const throttledMessages = useThrottledMessages(resolvedMessages, isStreaming);

  return {
    model: modelSettings.model,
    thinkingLevel: modelSettings.thinkingLevel,
    files: workspace.files,
    activeFileId: workspace.activeFileId,
    displayMessages: throttledMessages,
    isMessagesLoading,
    tokenUsage: tokenMetrics,
    tokenMetrics,
    isContextWindowExhausted,
    contextWindow,
    status: chat.status,
    isLoading,
    isCompacting,
    rateLimitData,
    quotaError,
    clearQuotaError,
    handleSendMessage,
    handleTriggerCompaction,
    handleStop,
    handleSelectFile: workspace.handleSelectFile,
    handleCreateFile: workspace.handleCreateFile,
    handleUpdateFile: workspace.handleUpdateFile,
    handleDeleteFile: workspace.handleDeleteFile,
    handleModelSelect: modelSettings.handleModelSelect,
    handleThinkingLevelChange: modelSettings.handleThinkingLevelChange,
  };
}
