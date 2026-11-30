# EduPalliyol Companion for ChatGPT

A Chrome extension that adds a side panel to ChatGPT (chatgpt.com) to fix the most common complaints from
ChatGPT users, with extra tools for students and teachers.

No build step, no server and no account: everything you save (folders, tags, prompts, notes, bookmarks)
stays in your browser.

## Install (developer mode)

1. Open `chrome://extensions` (also works in Edge, Brave and other Chromium browsers).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this `chatgpt-addon` folder.
4. Open https://chatgpt.com and click the blue tab on the right edge, the toolbar icon, or press **Alt+Shift+G**.

## What it fixes

| Pain point | What the extension does | Where |
|---|---|---|
| Hundreds of chats in one long list | Folders with subfolders, tags, search, keyword auto-sort | Chats tab |
| No bulk actions | Select many chats → move, tag, export, archive or delete | Chats tab |
| Sidebar only shows recent chats | **Load all chats** fetches your whole history | Chats tab |
| Exporting is all-or-nothing by email | Export one chat (or chosen messages) to Markdown, PDF, Word, text or JSON; export many chats into one file | Export tab, Chats tab |
| Equations break when copied into Word | Hover an equation → **Copy for Word** (pastes as an editable Word equation) or **Copy LaTeX** | Any answer |
| Retyping the same prompts | Prompt library with `{{variables}}`, 13 starter prompts for students and teachers, import/export. Type `//` in the message box or press **Alt+Shift+P** | Prompts tab |
| Made-up references | **Check sources**: looks up every reference and DOI in Crossref and flags ones that don't exist or point to a different paper | Study tab |
| Confident wrong answers | **Notes-only mode** (answers only from your files) and **double-check** prompt that lists each claim with a confidence level | Study tab |
| Flashcards are a pain to move | Ask for cards in one click, then export to **Anki**, **Quizlet** or CSV | Study tab |
| Long chats get slow | **Speed mode**, **show only the last N messages**, and a list of your questions to jump around | Tools tab |
| "Start a new chat" loses context | **Continue in a new chat**: carries your questions and latest answers (or a ChatGPT-written summary) into a fresh chat | Tools tab |
| Hitting usage limits without warning | Local counter of messages per model (3 h, today, 7 days) with a warning at your own limit | Tools tab |
| Enter sends half-written messages | Optional: Enter adds a line, Ctrl/⌘+Enter sends | Tools tab → Settings |
| Can't mark important messages | Bookmark questions (across chats) and keep private notes per chat | Tools tab |

## Privacy

- Folders, tags, prompts, notes, bookmarks and usage counts are stored in `chrome.storage.local` on your computer only.
  Use **Tools → Back up my data** to move them to another computer.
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
src/content/usage.js       message counter
src/content/composer.js    Enter behaviour, notes-only mode, // trigger, carry-over
src/content/panel.js       the side panel UI (shadow DOM)
src/content/main.js        start-up, navigation and new-message handling
tests/e2e.js               end-to-end test with a mock ChatGPT page
```

## Testing

```
node chatgpt-addon/tests/e2e.js
```

This loads the real extension into Chromium (Playwright) and serves a mock ChatGPT page and mock ChatGPT API at
`https://chatgpt.com`. It runs 47 checks across folders, bulk actions, every export format, prompts, Enter
behaviour, notes-only mode, flashcards, source checks (against live Crossref when reachable), the equation copy
bar, the navigator, collapsing, usage counting and carry-over.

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
