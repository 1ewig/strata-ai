# Strata AI

This repository is a Next.js 16 App Router codebase (React 19.2, TypeScript 7,
Bun 1.4.4). It implements a local-first chat workspace: Dexie holds
conversations, messages, and files in the browser; the Node server is a
gateway for Better Auth sessions, a Postgres quota ledger, and Vercel AI SDK 7
streaming. There are no server actions. Inference and compaction are App
Router handlers. Styling is Tailwind CSS v4 `@theme` tokens in
`src/app/globals.css`. Motion handles overlay and feed animation.
OpenTelemetry in `src/instrumentation.ts` traces runs into Langfuse.

Code is split by layer, not by page. `src/app/` is thin route shells and API
handlers. `src/proxy.ts` is the edge middleware. `src/agent/` is the server
runner, stream responder, tools, prompts, and error classifier, plus a small
`src/agent/client/` set of pure helpers the UI shares. `src/components/` is
presentational React, co-located by domain. `src/hooks/` owns Dexie, fetching,
auth, and session orchestration. `src/lib/` is shared pure helpers.
`src/contexts/` is scoped providers. `src/constants/` is animation variants
and prompt copy. `__tests__/` follows the same cuts.

## Routes and the server

`src/app/layout.tsx` mounts `PageLoadGate` and `RateLimitProvider`.
`src/app/loading.tsx` and `LoadingScreen` are CSS-only. Auth lives under
`src/app/auth/`. The workspace is `src/app/chat-id/layout.tsx` wrapping
`src/app/chat-id/[id]/page.tsx`. That page only unwraps the id and renders
`ChatPageClient`. Landing, robots, and sitemap sit beside those routes.

`src/proxy.ts` cookie-checks protected paths, drops `callbackUrl` on
`/chat-id/*` so ids are not leaked, and sets the security headers.
Unauthenticated requests go to `/auth/signin`.

`POST /api/agent` and `POST /api/agent/compact` are the inference entries.
Both run `withAgentRouteGuards` in `src/agent/guards/route-guards.ts`: session
against Postgres, parsed bodies, compaction pruning, payload bounds from
`src/lib/limits.ts`, then a quota reserve in `src/lib/server/rate-limit.ts`.
The ledger is an atomic CTE serialized by a per-user advisory lock. Failed
inference refunds the row. A client abort does not. Exhaustion returns
`Retry-After`. Quota windows are ten messages per five hours and fifty per
seven days.

`createUIStreamResponder` in `src/agent/core/stream-responder.ts` resolves
the model, converts history, strips images for text-only models, applies
word-level `smoothStream` and coalesced tool deltas, and starts `streamText`.
`src/agent/core/runner.ts` owns the tool loop (default twenty-five steps,
clamped one to thirty). Workspace tools are
`src/agent/tools/workspace-tools.ts`; mutating ones emit `data-workspace`
events. Targeted edits go through `src/agent/tools/edit-engine.ts`. Tavily
search and extract are `src/agent/tools/tavily-tools.ts`. Prompt assembly is
`src/agent/prompts/system.ts`; compaction copy is
`src/agent/prompts/compaction.ts`. Provider wiring is `src/agent/providers/`.
Request Zod lives in `src/agent/guards/schemas.ts`. Token budgets and
history transforms sit in `src/agent/core/token-budget.ts` and
`src/agent/core/transforms.ts`. Provider mapping is
`src/agent/core/error-classifier.ts`; the client counterpart is
`src/agent/client/error-handler.ts`. Compaction uses the same stack on
`/api/agent/compact`; `sliceMessagesAfterCompaction` in
`src/agent/client/extractor.ts` drops turns before the latest anchor. That
route is exempt from the history size cap because it is how an oversized
thread is recovered. Mutable workspace state for a run is
`src/agent/workspace/`. Output sanitization is `src/agent/sanitization/`.
The model catalog is `src/lib/ai/models.ts`. Token math is
`src/lib/ai/token-usage.ts`.

## The client tree

`src/app/chat-id/layout.tsx` wraps `/chat-id/*` in `ChatUIProvider`,
`ConversationsProvider`, and `ChatShell`. `ChatShell`
(`src/components/chat/ChatShell.tsx`) verifies the session once and keeps
`Sidebar` mounted across conversation switches.
`src/contexts/ConversationsContext.tsx` owns the Dexie conversation list and
new-chat, rename, pin, and delete actions so the sidebar does not remount or
re-query. `ChatUIContext` owns drawer and sidebar chrome.

`ChatPageClient` is the per-chat composer. It live-queries the conversation
row, bounces a mismatched `userId`, binds `useChatSession`, derives
`useContextWindowMetrics`, and renders `ChatPane` beside `WorkspaceDrawer`.
Session hooks stay here. The pane does not fetch.

`ChatPane` (`src/components/chat/ChatPane.tsx`) is header, stick-to-bottom
feed, and composer. `isNewChat` hides the title and mounts `ChatHero`;
otherwise `MessageList` renders. `useChatSession` hydrates through
`resolveSessionMessages` in `src/lib/chat/hydration.ts` so Dexie and
`useChat.setMessages` do not flash an empty hero over existing history. The
pane shows a spinner until that resolves, then holds instant resize briefly
so highlighter height does not spring the scroll.

Chat UI is grouped under `src/components/chat/`. `header/` is the sticky bar,
new-chat, and files trigger. `input/` is the composer, model menu, slash
commands, and attachments. `message/` is user and assistant bubbles, sources,
usage, and `FileActivityCard`. `work/` is the process timeline:
`WorkTimeline`, `WorkGroupCard`, `ThoughtAccordion`, `ToolCallCard`,
`NarrationText`. `tools/` maps tool results to summaries.
`src/agent/client/segments.ts` flattens a message into the segments the
timeline consumes. `src/agent/client/file-activity.ts` collects created and
edited files for the post-inference cards. `src/agent/client/reconciler.ts`
persists a finished step and may schedule a continuation after a step-limit.

Hooks follow the same domain folders. `src/hooks/chat/` is session, transport,
compaction, input controller, model settings, and rAF throttling.
`src/hooks/workspace/` is files, editor, CodeMirror, create, and rename.
`src/hooks/conversations/` is the list and rename flow.
`src/hooks/auth/` and `src/hooks/common/` are session, theme, media, hydration,
clipboard, and sheet helpers (`useBodyScrollLock`, `useKeyboardInset`).
`useChatSession` is the orchestrator. `useChatTransport` builds the request.
`useThrottledMessages` syncs to `requestAnimationFrame`. `useWorkspaceFiles`
writes the embedded file array on the conversation row. `useCompaction` calls
`/api/agent/compact`. Context metrics are computed once on the page and passed
down into the latest assistant bubble so message components stay
presentational. Attachments are prepared in `src/lib/attachments/` before
`useChatSession` orders parts: images, then documents, then user text.

`src/components/workspace/` is the canvas drawer: file selector, Prism
viewer, lazy CodeMirror editor (`CodeMirrorEditor` → `CodeMirrorSurface`),
empty states, overflow menu, footer. `src/lib/code/code-surface.ts` keeps
gutter chrome as rem strings so the viewer table and CodeMirror's adopted
stylesheet stay aligned. `src/lib/code/editor-language.ts` is the grammar
map. `src/lib/code/shiki-highlighter.ts` is chat highlighting. Create and
rename both use `RenamePrompt` in `src/components/ui/RenamePrompt.tsx`,
backed by `useWorkspaceFileCreate` and `useWorkspaceFileRename`. Name
resolution and collision checks are `src/lib/workspace/file-name.ts`.

Mobile overlays go through `BottomSheet` (`src/components/ui/BottomSheet.tsx`):
portal to `document.body`, grab handle, centered title, keyboard inset,
drag-to-dismiss via `src/lib/ui/sheet-gesture.ts`. Model, slash commands,
account, rename, create file, sources, and usage all use it. Desktop keeps
popovers and dropups. Account UI is `src/components/sidebar/`. Composer
expansion is `useCompactInputExpansion` plus `src/lib/chat/input-layout.ts`;
on mobile the composer stays expanded.

## Data, chrome, tests

Dexie lives in `src/lib/db/`. Schema version five stores `conversations`
(title, pin, model settings, embedded `files`) and `messages` (indexed by
chat, user, and monotonic timestamp). Empty-chat reuse and prune helpers
live next to the conversation store. Client code checks `conversation.userId`
against the session before rendering. Auth helpers are `src/lib/auth/`.

`src/components/ui/` is shared chrome: `BottomSheet`, `RenamePrompt`,
`ConfirmDialog`, `MarkdownRenderer`, `LoadingScreen`, `PageLoadGate`. Landing
and auth screens live in `src/components/landing/` and `src/components/auth/`.
`MarkdownRenderer` wraps Streamdown with KaTeX and protocol sanitization, in
assistant, user, thought, and canvas variants. Settled blocks are memoized.
`RateLimitContext` is app-wide; chat-id state stays in `ChatUIContext`,
`ConversationsContext`, and `ChatInputContext`.

`__tests__/` is 556 isolated Bun tests across 46 files. They cover route
guards, the runner and stream responder, workspace and Tavily tools, the
edit engine, rate-limit SQL, input layout, hydration, sheet gestures,
code-surface, and the rest of `src/lib/`. The suite runs under
`bun test --isolate`.
