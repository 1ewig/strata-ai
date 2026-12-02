# Strata AI — System Architecture

Strata AI is a local-first conversational workspace studio. A user prompts an autonomous
agent that runs multi-step tool loops, reading, writing, and editing a durable multi-file
workspace presented in a slide-over canvas drawer alongside the chat.

## 1. Core Architecture Principles

Three design principles explain nearly every architectural decision across the codebase:

- **Local-First Storage:** Conversations, messages, and workspace files live entirely in the
  user's browser via Dexie (IndexedDB). The server never stores user documents or message histories.
- **Stateless Gateway:** The backend is a lightweight gateway: session validation, an
  atomic Postgres rate-limit quota ledger, and streaming LLM inference via Vercel AI SDK 7.
- **Compaction over Truncation:** Context limits are managed via `/compact`, which distills
  preceding history into an anchor summary message. Server routes automatically prune turns
  prior to the latest anchor on subsequent interactions.

## 2. Tech Stack & Repository Map

- **Runtime & Toolchain:** Next.js 16.4.6 (App Router, Node runtime), React 19.2, TypeScript 7, Bun 1.4.4.
- **AI Layer:** Vercel AI SDK 7 with Google Generative AI and Fireworks providers, plus Tavily for web research.
- **Persistence & Auth:** Dexie 4 (browser IndexedDB), Supabase Postgres (`pg` Pool), Better Auth (Google OAuth).
- **Observability & Styling:** OpenTelemetry NodeSDK with Langfuse, Tailwind CSS v4 (`@theme`), Motion.

| Directory | Core Responsibilities |
|---|---|
| `src/agent/` | Server runner, stream responder, 8 agent tools, system prompts, error classifier |
| `src/app/` | Thin App Router shells, persistent `chat-id/layout.tsx` workspace, API route handlers (`/api/agent`, `/api/agent/compact`), root `loading.tsx` |
| `src/components/` | Presentational React: `chat/` (ChatShell, ChatPane, header, hero, input, message, work, tools), `workspace/`, `sidebar/`, `auth/`, `landing/`, `ui/` |
| `src/hooks/` | State & side-effect owners: chat session, transport, compaction, conversations, auth, common |
| `src/contexts/` | Scoped providers: `RateLimitContext` (app-wide), `ConversationsContext` (`/chat-id/*` sidebar list), `ChatUIContext`, `ChatInputContext` |
| `src/lib/` | AI catalog, Dexie database, syntax highlighters, limits, server quota ledger, chat hydration, sheet-gesture |
| `src/proxy.ts` | Edge middleware enforcing cookie validation and strict HTTP security headers |

## 3. End-to-End Request Lifecycle

1. **Compose:** `ChatInput` and `useChatInputController` gather text, images, and documents;
   `useChatSession` orders the typed message parts (images first, documents second, user text third)
   and pre-checks token limits and rate limits.
2. **Proxy Gate:** `src/proxy.ts` performs a cookie pre-check on protected routes, redirecting
   unauthenticated visitors to `/auth` (which forwards to `/auth/signin`) with security headers
   (`nosniff`, `DENY`, `strict-origin-when-cross-origin`).
   Private `/chat-id/*` paths drop the `callbackUrl` query parameter so chat IDs are not leaked across accounts.
3. **Route Guards:** `withAgentRouteGuards` validates the session against Postgres via Better Auth,
   parses request schemas, prunes compacted history, enforces semantic size bounds (message length,
   replayed-history budget, workspace file caps), and reserves quota in Postgres before inference begins.
4. **Stream Assembly:** `createUIStreamResponder` resolves the model, converts message history,
   strips image attachments when targeting text-only models, applies word-level `smoothStream`
   (25ms) and tool-delta coalescing, and initiates the `streamText` loop with tool execution.
5. **Client Application:** `useChat.onData` processes real-time workspace mutations. Messages are
   throttled to `requestAnimationFrame` before reaching React, keeping rendering synced to the display refresh rate.
6. **Reconciliation:** On stream completion, `reconcileFinishedStep` persists messages to Dexie,
   syncs file deltas, and automatically schedules continuation turns (capped at 2 per user turn)
   after 300ms whenever the model finishes on a `step-limit` reason.

## 4. The Autonomous Agent & Tool Loop

The agent loop runs up to `maxSteps` (default 25, clamped 1–30) with access to 8 tools sharing
a mutable workspace context:

- **6 Workspace Tools (`src/agent/tools/workspace-tools.ts`):** `listFiles`, `readFile`, `writeFile`,
  `editFile`, `renameFile`, `deleteFile`. Mutating operations emit SSE `data-workspace` events for
  live client drawer updates.
- **`StringEditEngine` (`src/agent/tools/edit-engine.ts`):** Multi-tier targeted editing using exact
  substring match, whitespace-normalized line matching, and anchor-line bounding. Ambiguous matches
  fail cleanly with an actionable error rather than guessing.
- **2 Tavily Tools (`src/agent/tools/tavily-tools.ts`):** `webSearch` and `extractUrl` for real-time
  web research, with native favicon extraction, word-boundary snippet truncation, and per-page content caps.
- **Dynamic Prompts (`src/agent/prompts/system.ts`):** Assembles disciplined system instructions
  embedding active file manifests (`name`, `language`, character count, `id`), temporal calendar
  context, dynamic token occupancy, and answer-first formatting guidelines without conversational fluff.

## 5. Streaming, Markdown & Reasoning Engine

The UI consumes a structured Server-Sent Events (SSE) stream:

| Part Type | Generator | Consumer Component |
|---|---|---|
| `text` | `smoothStream` word chunks | `MarkdownRenderer` (`assistant` variant) |
| `reasoning` | Model thinking stream | `ThoughtAccordion` (`thought` variant) |
| `tool-call` / `tool-result` | Tool execution pipeline | `ToolCallCard` (coalesced by callId) |
| `data-workspace` | Mutating workspace tools | `useChatSession.onData` $\rightarrow$ `useWorkspaceFiles` |
| `error` | Runner error handler | Client chat error banner (refunds quota except on user aborts) |

- **Streaming Thought Accordion:** `ThoughtAccordion` uses `useAccordionOpenState` to auto-expand
  while reasoning tokens stream, and auto-collapses on completion with user manual toggle override.
- **Live Markdown:** Built on `Streamdown` with incremental `remend` parsing and KaTeX math support.
  Settled blocks are memoized; incoming words animate smoothly without AST re-parsing freezes.
  Supports 4 variants (`assistant`, `user`, `thought`, `canvas`) with strict URL protocol sanitization.
- **Dual Highlighting:** Code blocks in chat use `Shiki` (zero-WASM JS engine, 120ms debounce during
  streams, 500-entry memory cache with oldest-entry eviction). The workspace file viewer uses
  synchronous `PrismJS`.
- **CodeMirror Edit Mode:** Editing a file swaps the viewer for a dynamically imported CodeMirror 6
  instance (`CodeMirrorEditor` → `CodeMirrorSurface`), so the editor bundle never ships with the
  initial drawer payload. Syntax colors come from `@theme` tokens via `src/lib/code/cm-theme.ts`.
  Shared gutter chrome (line height, gutter width, padding) lives in `CODE_SURFACE`
  (`src/lib/code/code-surface.ts`) as concrete rem strings so CodeMirror's constructable stylesheet
  and the viewer's inline table styles stay aligned — CSS variables do not resolve inside
  CodeMirror's adopted sheets. Grammar resolution is pure and unit-tested
  (`src/lib/code/editor-language.ts`); renaming a file reconfigures a language `Compartment` in
  place, and `useCodeMirror` enforces the character cap with a transaction filter.

## 6. Context Compaction Architecture

Rather than dropping old messages through naive sliding-window truncation, Strata AI preserves
long-running workspace memory through compaction:

- **Anchor Generation:** The user or agent triggers `/compact`, sending the conversation history
  to `/api/agent/compact`. The model distills the interaction history, decisions made, and active
  file contents into an anchor summary message with a 3,500-token output budget and `isCompactedSummary` metadata.
- **Server History Pruning:** `sliceMessagesAfterCompaction` identifies the latest anchor message
  in the message history and drops all preceding turns before handing off to the inference runner.
- **Metrics Reset:** `calculateTokenMetrics` resets measured active context usage back to a lean
  baseline as soon as the anchor message becomes the foundation of the active turn.

## 7. Persistence & Rate Limiting

- **Client Storage (Dexie 4, IndexedDB schema v5):**
  - `conversations`: Stores conversation metadata, pinned status, model settings, and embedded `files: WorkspaceFile[]`.
  - `messages`: Stores serialized AI SDK messages indexed by `chatId`, `userId`, and strictly monotonic timestamps.
  - *Single-Empty-Chat Invariant:* `findExistingEmptyConversation` and `pruneEmptyConversations` prevent
    orphaned chats by reusing existing empty states on "New Chat" clicks. Pinned chats partition into an upper tier.
- **Atomic Quota Ledger (Postgres):**
  - Enforces a sliding-window rate limit: 10 messages per 5 hours and 50 messages per 7 days.
  - Implemented in `src/lib/server/rate-limit.ts` using an atomic CTE query (purge, count,
    conditional insert) serialized by a per-user `pg_advisory_xact_lock` so concurrent requests
    cannot all reserve a slot from the same pre-insert window counts.
  - Failed inferences trigger `safeAsyncRefundRateLimit` to delete the reserved row; user-initiated
    aborts (stop button, disconnect) deliberately consume the slot, since provider tokens were spent.
  - Quota errors surface standard `Retry-After` and `X-RateLimit-Retry-After` response headers.
- **Server-Side Payload Bounds:** Route guards validate client-supplied state before reserving quota:
  `MAX_MESSAGE_CHARS` per message (enforced on parts-based messages), `MAX_HISTORY_CHARS` (200k)
  across the replayed history, and workspace file caps (`MAX_FILES_PER_WORKSPACE`,
  `MAX_FILE_CHARS`, `MAX_WORKSPACE_TOTAL_CHARS`). The compaction route is size-cap exempt — it is
  the recovery path for oversized histories and must always stay reachable.
- **Client-Side RLS:** Verifies `conversation.userId` matches the active session, instantly bouncing
  cross-account access attempts.

## 8. UI Shell & Auth Experience

- **Persistent Workspace Shell:** `src/app/chat-id/layout.tsx` wraps `/chat-id/*` in
  `ChatUIProvider`, `ConversationsProvider`, and `ChatShell`. `ChatShell` verifies the
  session once at the layout boundary and keeps `Sidebar` mounted across conversation
  switches so the Dexie conversation list never remounts. `ChatPageClient` is the
  per-conversation composer: Dexie RLS ownership, `useChatSession`, `ChatPane`, and
  `WorkspaceDrawer`.
- **3-Pillar Workspace:** Collapsible `Sidebar` (off-canvas on mobile), central `ChatPane`
  (header, `StickToBottom` feed, composer), and slide-over `WorkspaceDrawer`. `ChatPane`
  is presentational. Context-window metrics are derived once on the page
  (`useContextWindowMetrics`) and passed down through `ChatPane` → `MessageList` → the
  latest assistant message so bubbles stay presentational. Empty chats omit the header
  title; existing chats keep a click-to-rename title.
- **Chat Switch Hydration:** `resolveSessionMessages` (`src/lib/chat/hydration.ts`)
  bridges route change, Dexie resolution, and `useChat.setMessages` so an empty hero
  never flashes over an existing conversation. `ChatPane` shows a feed spinner while
  messages load, then holds `resize="instant"` for 200ms on feed entry so post-mount
  Shiki/KaTeX height growth does not spring-scroll the history.
- **Pre-Answer Folding:** `WorkTimeline` (`src/components/chat/work/`) renders process-timeline
  rows (folded work groups, live thoughts, tool cards, narration). Intermediate narration,
  reasoning accordions, and tool cards fold into a compact `WorkGroupCard` upon completion,
  keeping the chat feed focused on the final answer. Pre-tool/pre-reasoning text is classified
  as a first-class `narration` segment in `flattenMessageSegments` (no `isIntermediate` flag or
  last-segment heuristics) and rendered by a shared `NarrationText` component — non-italic,
  arrow-marked secondary prose — visually distinct from italic reasoning bodies and the 16px
  final response. `AssistantMessageItem` keeps the answer bubble and footer to itself.
  After inference finishes, `FileActivityCard` rows sit between the answer and the action
  bar for files the turn created or edited (renames and deletions are omitted).
- **Adaptive Compact Input:** `ChatInput` defaults to a single-row pill (`[Attach] [Input] [Model] [Send]`)
  and switches via CSS Grid + `useCompactInputExpansion` to a two-row card with an independent
  bottom toolbar row when text wraps, includes newlines, or holds attachments/status notices.
  On mobile the composer is always expanded (`forceExpanded: isMobile`), so tapping outside does
  not collapse the card or dismiss the keyboard — only the system back gesture does.
  `computeNextExpandedState` (`src/lib/chat/input-layout.ts`) applies a `0.85` width hysteresis
  ratio so desktop single-mount focus is preserved without boundary oscillation.
- **Responsive Overlays:** On mobile, model settings, slash commands, account, rename,
  cited sources, and usage all open `BottomSheet` (`src/components/ui/BottomSheet.tsx`) —
  a portal to `document.body` with a grab handle, centered title, keyboard-aware inset,
  and drag-to-dismiss (`shouldDismissSheet` in `src/lib/ui/sheet-gesture.ts`). Desktop
  keeps popovers and dropups. `MessageUsageDetails` ranks occupancy first, this-reply
  cost as the loud figure, and session totals as quiet meta. The sidebar account trigger
  shows avatar + given name (or "Account"/"Guest"); email stays inside the opened panel.
- **Single-Click Auth:** Streamlined Google OAuth login via Better Auth, automatically routing to
  preserved callback URLs.
- **Unified Page Loaders:** `LoadingScreen` is a minimal CSS-only spinner (no client JS) used by
  App Router `src/app/loading.tsx` and all auth, landing, and workspace surfaces. On refresh,
  `PageLoadGate` in `src/app/layout.tsx` overlays SSR'd children with the same loader until
  hydration completes (via `useHydrated`), holding a 300ms anti-flicker floor and fading out over
  300ms without delaying LCP.

## 9. Numeric Boundaries & Design System

- **Numeric Limits (`src/lib/limits.ts`):** Enforces strict guardrails across message length,
  attachment sizes, per-workspace file counts, and character budgets. `NEAR_LIMIT_PERCENT` (80%)
  signals the system prompt and tints the latest message's `MessageUsageButton` trigger to flip into
  concise, conservative operation. Every assistant turn exposes per-reply token/cost stats; the
  latest turn also shows the conversation occupancy bar, ranked above reply cost, with session
  totals demoted to quiet meta.
- **Semantic Tokens:** Built entirely with Tailwind CSS v4 `@theme` design tokens (`surface-base`,
  `surface-elevated`, `text-primary`, `edge-raised`, `accent`). No hardcoded colors or raw utility
  palettes exist in views, ensuring consistent theme adaptation.

## 10. Observability & Testing

- **Telemetry:** OpenTelemetry NodeSDK (`src/instrumentation.ts`) streams structured Langfuse traces
  carrying model ID, thinking level, and provider for all agent runs and compactions.
- **Error Classifier:** `classifyProviderError` maps vendor exceptions (safety, rate limit, context
  length, network) to actionable client alerts without leaking raw backend payloads.
- **Test Suite:** 551 isolated tests across 46 files in `__tests__/` covering routes, tools, engines,
  rate-limiting, input layout, hydration, sheet-gesture, and utilities, run via `bun test --isolate`.
