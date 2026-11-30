"""Builds features/index.html and privacy.html, reusing the header and footer
from index.html so every page shares the same site chrome.
Run: python3 chatgpt-addon/website/tools/build_features.py"""
import html, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
home = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
HEADER = home[home.index('    <header class="site-header">'):home.index('    <main>')]
FOOTER = home[home.index('    <footer class="site-footer">'):home.index('    <script src="/site.js"')]
FONTS = re.search(r'(    <link rel="preconnect".*?rel="stylesheet">\n)', home, re.S).group(1)
CHROME = re.search(r'(<svg class="chrome-icon" viewBox="0 0 24 24" width="16".*?</svg>)', home, re.S).group(1)

def head(title, desc, css, body_attrs=''):
    return f'''<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{html.escape(title)}</title>
    <meta name="description" content="{html.escape(desc)}">
    <meta name="robots" content="index, follow">
    <meta property="og:title" content="{html.escape(title)}">
    <meta property="og:description" content="{html.escape(desc)}">
    <meta property="og:image" content="/assets/og-image.png">
    <meta name="theme-color" content="#ffffff">
    <link rel="icon" href="/assets/favicon.png" type="image/png">
{FONTS}    <link rel="stylesheet" href="/styles.css">
{css}    <link rel="stylesheet" href="/theme.css">
    <link rel="stylesheet" href="/site-extra.css">
    <link rel="stylesheet" href="/theme-chatgpt.css">
  </head>
  <body{body_attrs}>
'''

ICONS = {
  'overview': '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v4l3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  'recover': '<path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6l-8-3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  'rules': '<rect x="4" y="3" width="16" height="18" rx="2.5" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  'copy': '<rect x="8" y="8" width="12" height="13" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2" stroke="currentColor" stroke-width="1.8"/>',
  'chats': '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h5l2 2h8A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  'study': '<path d="M3 9l9-5 9 5-9 5-9-5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 11.5V16c0 1.4 2.2 3 5 3s5-1.6 5-3v-4.5" stroke="currentColor" stroke-width="1.8"/>',
  'prompts': '<path d="M7 8h10M7 12h7M7 16h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M17 15.5l4 2.5v-9l-4 2.5" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  'export': '<path d="M12 3v12m0 0-4-4m4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  'longchats': '<path d="M13 2 4 14h7l-1 8 9-12h-7z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  'tools': '<path d="M4 19h16M6 16V9M11 16V4M16 16v-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  'queue': '<path d="M4 6h11M4 12h11M4 18h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M17 15l4 3-4 3z" fill="currentColor"/>',
  'highlights': '<path d="M4 20h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="m14.5 4.5 4 4L10 17H6v-4z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
}
ICON_CLASS = {'overview': 'md-icon-overview', 'recover': 'md-icon-manage', 'rules': 'md-icon-prompts', 'copy': 'md-icon-chatexport',
              'chats': 'md-icon-hub', 'study': 'md-icon-studio', 'prompts': 'md-icon-prompts', 'export': 'md-icon-chatexport',
              'longchats': 'md-icon-ribbon', 'tools': 'md-icon-drive', 'queue': 'md-icon-prompts', 'highlights': 'md-icon-highlights'}
def icon(k): return f'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">{ICONS[k]}</svg>'

F = [
  dict(id='recover', name='Never lose your work', short='Drafts, sent prompts and saved chat copies.',
       h1='Never lose a prompt or an answer again',
       lead='Whatever you type is saved as you type, every chat you open is copied into your browser, and recent prompts can be resent in one click.',
       why='Long answers die with "network error" mid-reply, chats sometimes fail to load or lose messages, and a refresh wipes a half-written prompt. The usual advice is "copy your prompt before you send it".',
       shots=[('show-recover.webp', 1360, 1440, 'Recover section with a vanished-message warning, an unsent message, recently sent prompts and saved chat copies')],
       does=['Saves the message box every time you pause typing, separately for each chat', 'Offers a Restore button when you come back to a chat with unsent text', 'Keeps your last 50 sent prompts so you can resend one after an error', 'Copies every chat you open into your browser while answers stream, including half-finished ones', 'Warns when saved messages are no longer on the page and lets you download or copy them'],
       how=['Just use ChatGPT — saving is automatic', 'Open the panel → <b>Settings</b> → <b>Recover lost work</b>', 'Click <b>Insert</b> on a draft or prompt, or <b>Download</b> a saved copy']),
  dict(id='rules', name='Pinned rules', short='Instructions ChatGPT won\'t forget.',
       h1='Rules that stick, even in long chats',
       lead='Write your rules once — for every chat, a folder or a single chat — and they ride along with your messages automatically.',
       why='Users report that ChatGPT follows custom instructions for the first few replies, then drifts back to old habits, and that memory sometimes says it saved a rule when it didn\'t. The common workaround is pasting instructions into every chat.',
       shots=[('show-rules.webp', 1360, 1440, 'Rules tab with rules for every chat, rules for this chat and a preview of what gets added')],
       does=['Rules at three levels: everywhere, per folder (subfolders inherit) and per chat', 'Added to every message, every 2nd, 3rd or 5th, or only the first', 'A green "Rules on" badge while rules are active', 'A preview of exactly what will be added to your next message', '"Check last answer against rules" asks ChatGPT to list any rule it broke and fix it'],
       how=['Open the panel → <b>Rules</b>', 'Type one rule per line', 'Send messages as usual — rules are added for you']),
  dict(id='copy', name='Copy for Word & Docs', short='Formatting, tables and equations intact.',
       h1='Paste into Word and Google Docs without the mess',
       lead='Hover any answer to copy it with its headings, bold text, tables and code — and equations that stay editable in Word.',
       why='Pasting ChatGPT answers into Word or Google Docs often drops bold and italics and turns tables into lines of pipes and dashes. A whole category of single-purpose tools exists just to fix this.',
       shots=[('show-copy.webp', 1880, 1280, 'Copy for Word, Copy for Docs and Markdown buttons over a ChatGPT answer'), ('show-math.webp', 1880, 1280, 'Copy for Word and Copy LaTeX buttons over an equation')],
       does=['Copy for Word: real Word tables, headings and code blocks, equations as editable Word equations', 'Copy for Docs: the same formatting, with equations as LaTeX (Google Docs can\'t take Word equations)', 'Markdown copy for notes apps and websites', 'Hover a single equation to copy it for Word or as LaTeX', 'Copy a whole chat, or chosen messages, from the Export tab'],
       how=['Hover over an answer', 'Click <b>Copy for Word</b> or <b>Copy for Docs</b>', 'Paste into your document']),
  dict(id='chats', name='Folders & bulk actions', short='Folders, tags, select all, date filters.',
       h1='Clean up hundreds of chats in seconds',
       lead='Sort your whole history into folders and tags, then archive, delete, move or export many chats at once.',
       why='Bulk delete is among the most requested ChatGPT features: we found more than ten separate threads asking for it on OpenAI\'s own forum, all asking for the same thing — search, select many, delete or archive.',
       shots=[('show-chats.webp', 1360, 1440, 'Chats filtered to older than 6 months, three selected, with a bulk action bar')],
       does=['Folders with subfolders, colours and pinning, plus tags and search', 'Drag chats (or a whole selection) onto a folder to move them', '<b>Load all chats</b> fetches your full history, not just the sidebar', 'Filter by date: last 7 or 30 days, or older than 1, 3, 6 or 12 months', 'Select all matching chats, then move, tag, export, archive or delete', 'Auto-sort files chats into folders by keywords in their titles'],
       how=['Open the panel → <b>Chats</b>', 'Create folders and click <b>Load all chats</b>', 'Search or filter, tick chats (or <b>Select all</b>), pick an action']),
  dict(id='study', name='Study tools', short='Source checks, notes-only, flashcards, quizzes.',
       h1='Study with ChatGPT, without the made-up facts',
       lead='Check every reference in an answer, keep answers to your own notes, and turn chats into flashcards and quizzes.',
       why='ChatGPT can invent references that look real, and studies have found fabricated citations in a large share of AI-generated reference lists. Even Study Mode can state wrong facts confidently.',
       shots=[('show-study.webp', 1360, 1440, 'Check sources results with Found and Not found badges')],
       does=['<b>Check sources</b>: looks up every reference and DOI in Crossref and flags ones that don\'t exist or point to another paper', '<b>Notes-only mode</b>: ChatGPT answers only from the files and notes you shared', '<b>Double-check</b>: ChatGPT lists each claim with a confidence level', 'Flashcards in one click, exported to Anki, Quizlet or CSV', '<b>Quiz me</b> on anything in the chat'],
       how=['Open the panel → <b>Study</b>', 'Pick which answer to work with', 'Click <b>Check sources</b>, <b>Get cards</b> or <b>Quiz me</b>']),
  dict(id='prompts', name='Prompt library', short='Type // for saved prompts.',
       h1='Your best prompts, one keystroke away',
       lead='Save prompts with fill-in blanks and pick them by typing // in the message box. Comes with 13 prompts for students and teachers.',
       why='Retyping the same long prompts is one of the most common reasons people install ChatGPT extensions — prompt libraries are among the most-installed add-ons.',
       shots=[('show-prompts.webp', 2360, 1800, 'The prompt picker open after typing two slashes')],
       does=['Type // or press Alt+Shift+P to open the picker', 'Fill-in blanks such as {{topic}} or {{class:9}} with defaults', 'Starter prompts: explain simply, explain in Malayalam, chapter to notes, model exam answer, lesson plan, worksheet and more', 'Categories, search, import and export'],
       how=['Type <code>//</code> in ChatGPT\'s message box', 'Search and press Enter', 'Fill in the blanks and insert']),
  dict(id='queue', name='Prompt queue & chains', short='Line up prompts; run multi-step chains.',
       h1='Line up prompts and let them run',
       lead='Add a list of prompts and each one is sent when ChatGPT finishes the last answer. Save multi-step prompts as chains and run them in one click.',
       why='Asking ChatGPT a series of questions means waiting for each answer before typing the next. Multi-step work — outline, draft, check — is the same routine every time.',
       shots=[('show-prompts.webp', 2360, 1800, 'The prompt picker open over a chat')],
       does=['A queue: type several prompts, one per line, and press Start', 'Each prompt sends only when the previous answer is complete', 'Chains: a saved prompt with steps separated by <code>---</code>, run in one click', 'Fill-in blanks are asked once for the whole chain', 'Your pinned rules still apply to every queued message', 'Starts with an "Essay builder" chain: outline → introduction → paragraphs → conclusion'],
       how=['Open the panel → <b>Prompts</b>', 'Type prompts into <b>Prompt queue</b> and click <b>Start</b>', 'Or click <b>Run chain</b> on a chain prompt']),
  dict(id='highlights', name='Highlights & search', short='Colour highlights, notes, search inside chats.',
       h1='Highlight what matters, and find it again',
       lead='Select text in any answer to highlight it in a colour, with a note. Search inside every chat you have opened, not just the titles.',
       why='ChatGPT\'s search only gets you to a chat, not to the answer you remember. There is no way to mark the parts of an answer that matter.',
       shots=[('show-chats.webp', 1360, 1440, 'Chats tab with search and filters')],
       does=['Four highlight colours, plus notes on any highlight', 'Highlights come back every time you open the chat', 'All of a chat\'s highlights listed under This chat, one click to jump', '<b>Search inside messages</b> across your saved chat copies', 'Click a result to open the chat at that exact message'],
       how=['Select text in a message and pick a colour', 'Open the panel → <b>Chats</b> → tick <b>Search inside messages</b>', 'Type a word and click a result']),
  dict(id='export', name='Export', short='Markdown, PDF, Word, text, JSON.',
       h1='Export a chat, or just the parts you need',
       lead='Download any chat as Markdown, PDF, Word, text or JSON — the whole conversation, only the answers, or the messages you pick.',
       why='ChatGPT\'s built-in export emails you one big file of your entire account. There is no simple way to save one chat, or part of one, in a usable format.',
       shots=[('show-export.webp', 1360, 1440, 'Export tab with Markdown, PDF and Word buttons and a list of messages to include')],
       does=['Markdown with code blocks, tables and equations ($LaTeX$) preserved', 'PDF through your browser\'s print window, with real equations', 'Word document, plain text and JSON', 'Choose all messages, only questions, only answers or any mix', 'Export many chats into one file from the Chats tab'],
       how=['Open the panel → <b>Export</b>', 'Untick messages you don\'t want', 'Pick a format']),
  dict(id='longchats', name='Long chats', short='Speed mode, jump to questions, carry-over.',
       h1='Keep long chats fast and on track',
       lead='Make long chats scroll and type faster, jump straight to any question, and continue in a fresh chat without losing context.',
       why='Long ChatGPT chats get slow — browser tabs can grow past a gigabyte — and answers get worse as the thread grows. "Start a new chat" fixes it but loses everything the chat built up.',
       shots=[],
       does=['<b>Speed mode</b> lets the browser skip drawing messages you aren\'t looking at', '<b>Show only the last N messages</b> to lighten very long chats', 'A list of every question in the chat to jump to', '<b>Continue in a new chat</b>: carries your questions and latest answers, or a ChatGPT-written summary, into a new chat', 'A word count and a warning when a chat is getting very long'],
       how=['Open the panel → <b>This chat</b> → <b>Long chats</b>', 'Turn on <b>Speed mode</b>, or click a question to jump', 'Use <b>Quick carry-over</b> to start fresh']),
  dict(id='tools', name='Everyday tools', short='Bookmarks, notes, usage, Enter key.',
       h1='The small things that add up',
       lead='Recall past prompts with ↑, see when messages were sent, widen the chat, clean up old chats automatically, and send text from any website to ChatGPT.',
       why='Retyping a prompt you just sent, cramped answers, a sidebar full of chats from last year, and copy-pasting from other websites all add friction every day.',
       shots=[],
       does=['<b>↑ / ↓</b> in an empty message box brings back prompts you sent before', '<b>Timestamps</b> on every message', '<b>Chat width</b>: default, wide or full', '<b>Automatic clean-up</b>: archive or delete chats older than a month, 3 months, 6 months or a year — chats in folders, tagged or bookmarked are never touched', '<b>Right-click prompts</b>: select text on any website → right-click → 100xChatGPT', 'Bookmarks, private notes per chat, a usage counter with a weekly warning, and Enter-for-new-line'],
       how=['Open the panel → <b>Settings</b>', 'Star a question to bookmark it', 'Set your limit under <b>Usage</b>, and the Enter key under <b>Settings</b>']),
]

def nav_item(fid, title, desc, active=False):
    cur = ' is-active" aria-current="page' if active else ''
    href = '/features' if fid == 'overview' else f'/features#{fid}'
    return f'''          <a class="md-nav-item{cur}" href="{href}" data-feature="{fid}">
            <span class="md-nav-icon {ICON_CLASS[fid]}">{icon(fid)}</span>
            <span class="md-nav-text"><span class="md-nav-title">{title}</span><span class="md-nav-desc">{desc}</span></span>
          </a>
'''

def panel(f, nxt):
    # Animated demo, with the screenshot as a fallback when scripts are off.
    still = ''.join(f'<figure class="fx-shot"><img src="/assets/{s}" width="{w}" height="{h}" loading="lazy" alt="{html.escape(a)}"></figure>' for s, w, h, a in f['shots'])
    poster = f'/assets/{f["shots"][0][0]}' if f['shots'] else '/assets/show-recover.webp'
    shots = (f'<section class="feature-demo-section md-demo"><div class="pg" data-scene="{f["id"]}" data-poster="{poster}"></div></section>'
             + (f'<noscript>{still}</noscript>' if still else ''))
    does = ''.join(f'<li>{d}</li>' for d in f['does'])
    how = ''.join(f'<li>{d}</li>' for d in f['how'])
    nx = f'<button type="button" class="md-next" data-feature="{nxt["id"]}">Next: {nxt["name"]} <span aria-hidden="true">→</span></button>' if nxt else ''
    return f'''        <article class="md-panel" data-panel="{f['id']}" data-title="{html.escape(f['name'])}" id="panel-{f['id']}">
          <div class="md-panel-intro">
            <p class="eyebrow">{f['name']}</p>
            <h1>{f['h1']}</h1>
            <p class="lead">{f['lead']}</p>
          </div>
          <p class="fx-why"><strong>The problem.</strong> {f['why']}</p>
          {shots}
          <div class="fx-cols">
            <div class="fx-box"><h2>What it does</h2><ul>{does}</ul></div>
            <div class="fx-box"><h2>How to use it</h2><ol>{how}</ol></div>
          </div>
          <div class="feature-hero-cta">
            <a class="button button-primary button-lg" data-store href="/#install">{CHROME}Add to Chrome — free</a>
            {nx}
          </div>
        </article>
'''

opts = '\n'.join(f'          <option value="{f["id"]}">{f["name"]}</option>' for f in F)
navs = nav_item('overview', 'Overview', 'All features at a glance', True) + ''.join(nav_item(f['id'], f['name'], f['short']) for f in F)
cards = ''.join(f'''            <button type="button" class="md-overview-card" data-feature="{f['id']}">
              <span class="md-overview-icon {ICON_CLASS[f['id']]}">{icon(f['id'])}</span>
              <span class="md-overview-body"><strong>{f['name']}</strong><span>{f['lead']}</span></span>
            </button>
''' for f in F)
panels = ''.join(panel(f, F[i + 1] if i + 1 < len(F) else None) for i, f in enumerate(F))

page = head('Features — 100xChatGPT',
            'Every feature of 100xChatGPT: draft autosave and saved chat copies, pinned rules, Copy for Word and Docs, folders and bulk actions, source checks, flashcards, prompts, export and long-chat tools.',
            '    <link rel="stylesheet" href="/features/features.css">\n    <link rel="stylesheet" href="/features/play.css">\n', ' class="feature-page feature-master"') + HEADER + f'''    <main class="md-main">
      <nav class="feature-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span class="feature-breadcrumb-sep" aria-hidden="true">/</span>
        <a href="/features" data-feature="overview">Features</a>
        <span class="feature-breadcrumb-sep" aria-hidden="true">/</span>
        <span id="features-crumb">Overview</span>
      </nav>
      <div class="md-mobile-select-wrap">
        <label class="md-mobile-label" for="md-feature-select">Feature</label>
        <select id="md-feature-select" class="md-mobile-select" aria-label="Choose a feature">
          <option value="overview" selected>Overview</option>
{opts}
        </select>
      </div>
      <div class="md-layout">
        <aside class="md-sidebar" aria-label="Features">
          <div class="md-sidebar-head">
            <p class="eyebrow">Features</p>
            <h2 class="md-sidebar-title">Explore</h2>
          </div>
          <nav class="md-nav" id="features-nav">
{navs}          </nav>
          <div class="md-sidebar-cta">
            <a class="button button-primary button-sm" data-store href="/#install">Add to Chrome — free</a>
          </div>
        </aside>
        <div class="md-detail" id="features-detail" role="region" aria-live="polite">
        <article class="md-panel is-active" data-panel="overview" data-title="Overview" id="panel-overview">
          <div class="md-panel-intro">
            <p class="eyebrow">100xChatGPT</p>
            <h1>See every feature</h1>
            <p class="lead">Each feature answers a complaint ChatGPT users raise again and again. Pick one on the left, or a card below: watch it work, then try it yourself. The demos run the real extension.</p>
            <div class="feature-hero-cta">
              <a class="button button-primary button-lg" data-store href="/#install">{CHROME}Add to Chrome — free</a>
              <a class="button button-ghost button-lg" href="/#pricing">It's free — see why</a>
            </div>
          </div>
          <div class="md-overview-grid">
{cards}          </div>
        </article>
{panels}        </div>
      </div>
    </main>

''' + FOOTER + '''    <script src="/site.js" defer></script>
    <script src="/features/play.js" defer></script>
  </body>
</html>
'''
open(os.path.join(ROOT, 'features', 'index.html'), 'w', encoding='utf-8').write(page)

privacy = head('Privacy policy — 100xChatGPT',
               'How 100xChatGPT handles your data: everything stays in your browser, no servers, no tracking.', '') + HEADER + '''    <main class="legal">
      <p class="eyebrow">Privacy</p>
      <h1>Privacy policy</h1>
      <p>Last updated 30 November 2026. This policy covers the 100xChatGPT browser extension and this website.</p>

      <h2>The short version</h2>
      <ul>
        <li>We have no servers. Nothing you do in the extension is sent to us.</li>
        <li>Everything the extension saves stays in your browser, on your computer.</li>
        <li>No analytics, tracking, advertising or email collection in the extension.</li>
      </ul>

      <h2>What the extension stores, and where</h2>
      <p>All of this is kept in your browser's extension storage (<code>chrome.storage.local</code>) on your computer only:</p>
      <table>
        <tr><th>Data</th><th>Why</th></tr>
        <tr><td>Folders, tags and chat titles</td><td>To organise your chats</td></tr>
        <tr><td>Pinned rules and saved prompts</td><td>To add them to your messages when you choose</td></tr>
        <tr><td>Unsent drafts and your last 50 sent prompts</td><td>So you can restore or resend them</td></tr>
        <tr><td>Copies of chats you open (up to 200)</td><td>So answers lost to errors or outages can be recovered. Can be turned off and deleted under Settings → Recover lost work.</td></tr>
        <tr><td>Notes, bookmarks, highlights, usage counts and settings</td><td>For those features</td></tr>
      </table>
      <p>Uninstalling the extension deletes all of it. You can also delete it any time under Settings → Reset.</p>

      <h2>Connections the extension makes</h2>
      <ul>
        <li><strong>chatgpt.com</strong> — when you load all chats, export several chats, or archive or delete chats, the extension makes the same requests the ChatGPT website makes, using your existing login. Nothing is sent anywhere else.</li>
        <li><strong>api.crossref.org</strong> and <strong>doi.org</strong> — only when you click "Check sources". Only the reference text or DOI is sent, to look it up.</li>
      </ul>
      <p>The extension makes no other network requests.</p>

      <h2>Permissions</h2>
      <ul>
        <li><strong>Storage and unlimited storage</strong> — to save the data above on your computer.</li>
        <li><strong>Context menus</strong> — for the right-click prompts. Only the text you select and the page address go into the new ChatGPT message, and only when you click one.</li>
        <li><strong>Access to chatgpt.com and chat.openai.com</strong> — to show the panel and read the chat you are viewing.</li>
        <li><strong>Access to api.crossref.org and doi.org</strong> — for source checks.</li>
      </ul>

      <h2>This website</h2>
      <p>This website does not use cookies, analytics or tracking scripts. Fonts are loaded from Google Fonts.</p>

      <h2>Children</h2>
      <p>The extension is a tool for people already using ChatGPT, and follows ChatGPT's own age requirements. It collects no personal information from anyone.</p>

      <h2>Changes and contact</h2>
      <p>If this policy changes, the date above will change too. Questions: contact EduPalliyol, the makers of 100xChatGPT.</p>
      <p>100xChatGPT is an independent extension and is not affiliated with or endorsed by OpenAI.</p>
    </main>

''' + FOOTER + '''    <script src="/site.js" defer></script>
  </body>
</html>
'''
open(os.path.join(ROOT, 'privacy.html'), 'w', encoding='utf-8').write(privacy)

# The live demos run the real extension code: copy it in, so the demo never drifts from the extension.
import shutil
src = os.path.join(os.path.dirname(ROOT), 'src', 'content')
dst = os.path.join(ROOT, 'features', 'playground', 'ext')
os.makedirs(dst, exist_ok=True)
for name in os.listdir(src):
    shutil.copy(os.path.join(src, name), os.path.join(dst, name))
print('built features/index.html and privacy.html, copied extension code into features/playground/ext')
