# Strata AI

Strata AI is a conversational workspace studio. You talk to an autonomous
agent that can search the live web, read and edit files, and leave durable
documents in a canvas drawer beside the chat. The point is not a disposable
reply. It is a thread of work that keeps its files, its decisions, and its
shape.

Conversations, messages, and workspace files live in the browser, in Dexie
on IndexedDB. The server never keeps user documents or chat history. It is a
gateway: Google sign-in through Better Auth, an atomic quota ledger in
Postgres, and streaming inference through Vercel AI SDK 7. OpenTelemetry
sends traces to Langfuse. The app runs on Next.js 16.4.6 with the App Router,
React 19.2, TypeScript 7, and Bun 1.4.4. The visual language is the Milo
tokens in Tailwind CSS v4, with Motion for the overlays and the feed.

## The room

Auth is a single Google OAuth click. Once you are in, the workspace lives at
`/chat-id/*`. The layout there mounts ChatShell, which verifies the session
once and keeps the sidebar mounted as you move between conversations, so the
Dexie list does not remount or flicker. ConversationsProvider owns that list.
ChatPageClient is the composer for the open chat: it loads the session, checks
that the conversation belongs to you, and renders ChatPane beside
WorkspaceDrawer.

ChatPane is the center column, and it is presentational. It holds the header,
a stick-to-bottom feed, and the composer. A new chat hides the header title
and shows ChatHero, with the input among suggestion chips. An existing chat
shows a title you can click to rename. The header files button opens the
canvas. When you have scrolled up, a small pill returns you to the bottom.
Switching chats hydrates through resolveSessionMessages so an empty hero does
not flash over a thread that already has messages. While IndexedDB is still
resolving, the feed shows a spinner. After it mounts, scroll stays instant for
a short beat so Shiki and KaTeX height growth do not spring the history down.

The sidebar collapses, and on a phone it is off-canvas. Its footer trigger is
an avatar and a given name, or Account, or Guest. The email, quota, theme
switch, and sign-out wait inside the opened panel. Quota is a rolling ten
messages per five hours and fifty per seven days, with reset countdowns. On a
phone the panel is a bottom sheet. On desktop it is a dropup.

The composer begins as a single-row pill: attach, input, model, send. When
the text wraps, or there is a newline, an attachment, or a status notice, it
becomes a two-row card with its own toolbar. On mobile it stays expanded, so
tapping outside does not collapse it or dismiss the keyboard. You can switch
between Gemini, GLM, and DeepSeek, and you can dial thinking effort up or
down. Images and documents attach into the prompt. The agent reads them
natively.

On a phone, model settings, slash commands, account, rename, create file,
cited sources, and usage all open the same BottomSheet: a portal on the
document body, a grab handle, a centered title, lifted above the keyboard,
and dismissed by the backdrop, Escape, or a downward drag. Desktop keeps
popovers and dropups. Creating a file and renaming a file share that overlay.
A name without an extension becomes `.md`. A collision against the resolved
name is rejected before anything is written.

## A turn

Sending a message hits the edge proxy first. It checks the session cookie,
sets the security headers, and keeps chat IDs out of auth callback URLs. The
agent route then validates the session against Postgres, parses the body,
drops turns before the latest compaction anchor, enforces size bounds, and
reserves a quota slot before the model starts. Concurrent requests cannot
all take the same remaining slot; a per-user advisory lock serializes the
ledger. If inference fails, the slot is refunded. If you hit stop or
disconnect, it is not, because provider tokens were already spent.

The agent may take up to twenty-five steps, clamped between one and thirty.
Eight tools share one mutable workspace. Six of them list, read, write, edit,
rename, and delete files. Writes and edits stream into the drawer while the
turn is still live. Targeted edits go through a string engine that tries an
exact match, then whitespace-normalized lines, then an anchor-bounded window,
and fails with a useful error instead of guessing. Two Tavily tools search
the web and extract a page, with favicons and capped snippets. The system
prompt carries the file manifest, a calendar context, current occupancy, and
a preference for answering first.

A send is assembled on the client first. Images go before documents, and
documents before the user's text. Token and quota checks happen before the
request leaves. The stream responder resolves the model, strips image
attachments when the target is text-only, and emits word-level chunks with
coalesced tool deltas. There are no server actions. The whole turn is one
SSE conversation.

The UI consumes that stream. Words arrive smoothly. Reasoning opens an
accordion while it is live and folds when it is done. Tool calls coalesce
into cards. Workspace events land in the file hook. Errors become a banner.
Messages throttle to the display refresh so React does not paint ahead of
the screen. If the model hits the step limit, a continuation can fire, at
most twice per user message, after a short pause.

On the feed, process is a timeline. Narration, thoughts, and tools fold into
a work group when they finish. Narration is secondary prose with an arrow,
not italic like reasoning, and not the sixteen-pixel answer. After inference,
file cards sit between the answer and the action bar for anything the turn
created or edited. Renames and deletions stay out of that row. The footer
holds sources, usage, and copy. Usage leads with how full the context window
is on the latest turn, then the cost of this reply, then quiet session
totals. Around eighty percent occupancy the trigger tints, and the prompt
asks the model to be concise.

Long threads compact rather than truncate. `/compact` sends the history to a
dedicated route. The model writes an anchor summary with a thirty-five hundred
token budget. Later turns drop everything before that anchor. Token metrics
reset to the lean baseline the summary leaves. Compaction is the recovery
path when a thread has grown past the history budget, so that route stays
reachable even when ordinary sends would be too large.

## Files

The workspace is a slide-over canvas. Markdown renders inline, with a source
toggle for the raw text. Code in the viewer uses Prism, with line numbers and
a live character count, across the languages the catalog knows. Editing swaps
in a lazily loaded CodeMirror 6 surface, so the editor is not in the first
drawer payload. Chat code blocks use Shiki, with a short debounce while a
stream is still running. Gutter width, line height, and padding are shared as
concrete rem values, because CodeMirror's adopted stylesheet cannot see CSS
variables. Language follows the file name. Renaming reconfigures it in place.
A transaction filter enforces the character cap.

A workspace holds up to ten files, each with its own budget, and a combined
budget across the set. You can create, rename, edit, download, or delete from
the drawer. Create and rename use the overlay already described. Ordinary
sends are bounded on message length, replayed history, and those file caps.
Compaction is the exception, because it is how an oversized thread gets
small again.

Dexie schema version five stores conversations and messages. A conversation
row holds the title, pin state, model settings, and the embedded files.
Messages are indexed by chat, user, and a monotonic timestamp. New Chat
reuses an existing empty conversation rather than leaving orphans. Pinned
chats sit in an upper tier. If a conversation's user does not match the
session, the client bounces immediately.

Refresh uses a CSS-only spinner. A page gate covers server-rendered children
until hydration, with a short anti-flicker floor and a fade that does not
delay first paint.

Quota exhaustion returns the usual retry headers. Provider exceptions are
classified into safety, rate limit, context length, and network, without
leaking the raw payload. The isolated Bun suite is five hundred fifty-six
tests across forty-six files. It covers routes, tools, the edit engine,
quotas, input layout, hydration, sheet gestures, and the helpers around them.

Markdown in the chat and on the canvas is the same renderer, with math, and
with URLs kept to safe protocols. Settled blocks stay memoized so a live
answer can keep growing without freezing the rest of the thread.

The public face of the product is a landing page. The private face is this
workspace. Both share the same spinner on first paint, so a refresh does not
feel like a different app.
