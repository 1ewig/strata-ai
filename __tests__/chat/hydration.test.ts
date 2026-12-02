import { describe, it, expect } from "bun:test";
import { resolveSessionMessages } from "@/lib/chat/hydration";

describe("resolveSessionMessages", () => {
  const msgA = { id: "a1" };
  const msgB = { id: "b1" };

  it("reports loading before Dexie resolves for an unhydrated chat", () => {
    const result = resolveSessionMessages({
      chatId: "chat-b",
      loadedChatId: null,
      chatMessages: [],
      dexieMessages: undefined,
      isUnauthorized: false,
    });

    expect(result).toEqual({ messages: [], isMessagesLoading: true });
  });

  it("uses Dexie messages immediately once resolved before setMessages effect commits", () => {
    const result = resolveSessionMessages({
      chatId: "chat-b",
      loadedChatId: null,
      chatMessages: [],
      dexieMessages: [msgB],
      isUnauthorized: false,
    });

    expect(result).toEqual({ messages: [msgB], isMessagesLoading: false });
  });

  it("stops loading when Dexie resolves an empty new chat", () => {
    const result = resolveSessionMessages({
      chatId: "chat-new",
      loadedChatId: null,
      chatMessages: [],
      dexieMessages: [],
      isUnauthorized: false,
    });

    expect(result).toEqual({ messages: [], isMessagesLoading: false });
  });

  it("ignores stale chatMessages when switching to a new chatId", () => {
    const result = resolveSessionMessages({
      chatId: "chat-b",
      loadedChatId: "chat-a",
      chatMessages: [msgA],
      dexieMessages: undefined,
      isUnauthorized: false,
    });

    expect(result).toEqual({ messages: [], isMessagesLoading: true });
  });

  it("reads live chatMessages once hydrated for the active chatId", () => {
    const streamed = [msgB, { id: "b2" }];
    const result = resolveSessionMessages({
      chatId: "chat-b",
      loadedChatId: "chat-b",
      chatMessages: streamed,
      dexieMessages: [msgB],
      isUnauthorized: false,
    });

    expect(result).toEqual({ messages: streamed, isMessagesLoading: false });
  });

  it("returns empty non-loading state when unauthorized", () => {
    const result = resolveSessionMessages({
      chatId: "chat-b",
      loadedChatId: "chat-b",
      chatMessages: [msgB],
      dexieMessages: [msgB],
      isUnauthorized: true,
    });

    expect(result).toEqual({ messages: [], isMessagesLoading: false });
  });
});
