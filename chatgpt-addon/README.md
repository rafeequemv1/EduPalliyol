# 100xChatGPT

A Chrome extension that adds a side panel to ChatGPT (chatgpt.com) to fix the most common complaints from
ChatGPT users, with extra tools for students and teachers.

No build step, no server and no account: everything you save (folders, tags, prompts, rules, notes,
bookmarks, drafts, saved chat copies) stays in your browser.

## Install (developer mode)

1. Open `chrome://extensions` (also works in Edge, Brave and other Chromium browsers).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this `chatgpt-addon` folder.
4. Open https://chatgpt.com and click the blue tab on the right edge, the toolbar icon, or press **Alt+Shift+G**.

## What it fixes

The panel has four tabs: **This chat** (one-click actions such as Copy for Word, Export, Check sources, Flashcards, Quiz me and New chat with context, with more tools folded below), **All chats** (folders, tags, search, bulk actions), **Prompts** (saved prompts, rules, queue) and **Settings**.

| Pain point | What the extension does | Where |
|---|---|---|
| Long prompts and answers lost to "network error", refreshes or vanished messages | **Never lose your work**: the message box autosaves as you type (restore after a reload), recent sent messages can be resent, and every chat you open is saved locally while answers stream. It warns when saved messages are no longer on the page | Settings → Recover lost work |
| ChatGPT forgets your instructions in long chats | **Pinned rules** for every chat, a folder or one chat, added to your messages automatically (every message, every Nth, or first only), with a "Rules on" indicator and a "check last answer against rules" button | Prompts → Rules |
| Pasting into Word / Google Docs breaks bold, tables and equations | Hover any answer → **Copy for Word** or **Copy for Docs** with formatting intact (equations editable in Word, LaTeX in Docs); also for whole chats | Any answer, This chat → Export |
| Hundreds of chats in one long list | Folders with subfolders, colours and pinning; drag chats onto folders; tags; keyword auto-sort | All chats |
| Search only finds chat titles | **Search inside messages** across the saved copies of your chats; click a result to jump to that message | All chats |
| Waiting to type the next question | **Prompt queue**: line up prompts, each sends when the last answer finishes. **Chains**: saved multi-step prompts (steps separated by `---`) run in one click | Prompts |
| Retyping what you just sent | **↑ / ↓** in an empty message box cycles through your past prompts | Message box |
| No way to mark important parts | **Highlights** in four colours with notes, drawn with the CSS Highlight API (nothing added to ChatGPT's page), listed under This chat | Select text |
| Not knowing when something was said | **Timestamps** on every message, from ChatGPT's own data | Every chat |
| Cramped answers | **Chat width**: default, wide or full | Settings |
| A sidebar full of old chats | **Automatic clean-up**: archive or delete chats older than 1, 3, 6 or 12 months, at most once a day; chats in a folder, tagged or bookmarked are never touched | Settings → Clean-up |
| Copy-pasting from other websites | **Right-click prompts**: select text anywhere → right-click → 100xChatGPT → a built-in or saved prompt | Any website |
| No bulk actions | Select many chats (or **select all** search results, filter **by date** such as "older than 6 months") → move, tag, export, archive or delete | All chats |
| Sidebar only shows recent chats | **Load all chats** fetches your whole history | All chats |
| Exporting is all-or-nothing by email | Export one chat (or chosen messages) to Markdown, PDF, Word, text or JSON; export many chats into one file | This chat → Export, All chats |
| Equations break when copied into Word | Hover an equation → **Copy for Word** (pastes as an editable Word equation) or **Copy LaTeX** | Any answer |
| Retyping the same prompts | Prompt library with `{{variables}}`, 13 starter prompts for students and teachers, import/export. Type `//` in the message box or press **Alt+Shift+P** | Prompts |
| Made-up references | **Check sources**: looks up every reference and DOI in Crossref and flags ones that don't exist or point to a different paper | This chat → Study |
| Confident wrong answers | **Notes-only mode** (answers only from your files) and **double-check** prompt that lists each claim with a confidence level | This chat → Study |
| Flashcards are a pain to move | Ask for cards in one click, then export to **Anki**, **Quizlet** or CSV | This chat → Study |
| Long chats get slow | **Speed mode**, **show only the last N messages**, and a list of your questions to jump around | This chat → Long chats |
| "Start a new chat" loses context | **Continue in a new chat**: carries your questions and latest answers (or a ChatGPT-written summary) into a fresh chat | This chat (quick action) |
| Hitting usage limits without warning | Local counter of messages per model (3 h, today, 7 days) with a warning at your own limit | Settings → Usage |
| Enter sends half-written messages | Optional: Enter adds a line, Ctrl/⌘+Enter sends | Settings |
| Can't mark important messages | Bookmark questions (across chats) and keep private notes per chat | This chat / Settings |

## Built to be trusted

Reviews of the best-known ChatGPT extension complain about upgrade pop-ups that can't be turned off, basic
features moved behind a paywall, account emails collected without asking, and messages that fail to send.
This extension is built the other way:

- No pop-ups, no paywall, no account.
- No analytics, no tracking, no email collection.
- It never inserts anything into ChatGPT's own page. If adding notes-only text or rules to a message fails, the
  message is still sent as you wrote it.

## Privacy

- Folders, tags, prompts, rules, notes, bookmarks, drafts, saved chat copies and usage counts are stored in
  `chrome.storage.local` on your computer only. Use **Settings → Back up my data** to move settings to another computer,
  and **Settings → Recover lost work → Download all** for saved chat copies. Saving chat copies can be turned off.
- Listing, archiving, deleting and bulk-exporting chats use ChatGPT's own web API with your existing ChatGPT login,
  the same requests chatgpt.com makes. Nothing is sent anywhere else.
- **Check sources** sends only the reference text or DOI to `api.crossref.org` (and `doi.org` for DOIs not in Crossref).
- No analytics or tracking, and no other servers.

## Project layout

```
manifest.json              Chrome extension manifest (MV3)
src/background.js          toolbar button, shortcuts, Crossref/doi.org lookups
src/content/core.js        storage, settings, helpers
src/content/dom.js         every ChatGPT page selector, in one place
src/content/markdown.js    HTML → Markdown / PDF / Word, equations
src/content/api.js         ChatGPT web API (list, archive, delete, fetch chats)
src/content/prompts.js     starter prompt library and {{variable}} filling
src/content/study.js       flashcard parsing/export, source checking, study prompts
src/content/rules.js       pinned rules (global, folder, chat)
src/content/safety.js      draft autosave, sent-message history, local chat copies
src/content/usage.js       message counter
src/content/composer.js    Enter behaviour, ↑/↓ history, adding notes-only text and rules on send, // trigger, carry-over
src/content/queue.js       prompt queue and chains
src/content/marks.js       highlights (CSS Highlight API) and timestamps
src/content/clean.js       automatic clean-up of old chats
src/content/panel.js       the side panel UI (shadow DOM)
src/content/main.js        start-up, navigation and new-message handling
tests/e2e.js               end-to-end test with a mock ChatGPT page
tests/e2e-more.js          tests for the queue, chains, history, search, highlights, timestamps, folders, width, clean-up, right-click
STORE_LISTING.md           draft Chrome Web Store listing and privacy answers
website/                   landing page, features page and privacy policy (see website/README.md)
tests/make-screenshots.js  regenerates the website screenshots from the real extension
```

## Testing

```
node chatgpt-addon/tests/e2e.js
```

This loads the real extension into Chromium (Playwright) and serves a mock ChatGPT page and mock ChatGPT API at
`https://chatgpt.com`. It runs 66 checks across folders, bulk actions (select all, date filters), every export format,
Copy for Word/Docs, prompts, pinned rules, Enter behaviour, notes-only mode, flashcards, source checks (against
live Crossref when reachable), the equation copy bar, the navigator, collapsing, usage counting, carry-over, saved
chat copies, vanished-message detection and draft restore after a reload.

## Known limits

- **ChatGPT changes its page often.** All page selectors live in `src/content/dom.js` so a break is a one-file fix.
  The extension never inserts elements into ChatGPT's own page tree (only its own panel), so a change on
  ChatGPT's side should break one feature, not the page.
- **Chat listing, archive, delete and bulk export use ChatGPT's private web API**, which OpenAI can change without
  notice. If it stops working, the Chats tab falls back to the chats visible in the sidebar, and folders and tags
  keep working.
- The automated test uses a mock page. Try it on the live site before giving it to students.
- Word export is an HTML-based `.doc` (opens in Word and LibreOffice). Equations in it are LaTeX text; use
  **Copy for Word** for individual equations.
- The usage counter only sees messages sent from this browser.
- Saved chat copies only include chats you have opened in this browser since installing, and only the messages
  that were on the page. ChatGPT loads very long chats in pieces, so scroll through once to save all of it.
- Pinned rules are visible in your messages (ChatGPT has no hidden channel for them), and use a little of the
  chat's context each time. Use "every Nth message" to cut that down.
