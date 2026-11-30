# 100xChatGPT website

Landing page, features page and privacy policy for the ChatGPT extension. It follows the NotebookTools site
template: `styles.css`, `theme.css`, `home-flow.css` and `features/features.css` are copied from it, with the
blue palette shifted to green by `tools/recolor.py` (same brightness, so contrast is unchanged). `theme-chatgpt.css`,
loaded last, gives the ChatGPT-style look: Inter, near-black text, white and grey surfaces, black pill buttons and a
green accent. The pages use the template's sections and classes (hero, flow map, showcase rows, "And a lot more", pricing, FAQ,
CTA band, footer; features page with sidebar and panels).

Plain static HTML, no build step. Hosted on Vercel, `vercel.json` turns on clean URLs (`/features`, `/privacy`).

| File | What |
|---|---|
| `index.html` | Home page |
| `features/index.html` | Features page (generated) |
| `privacy.html` | Privacy policy (generated) |
| `site.js` | Menu, install links, features panel switcher |
| `site-extra.css` | The few styles the template doesn't have |
| `theme-chatgpt.css` | ChatGPT-style colours, type and buttons (loaded last) |
| `assets/` | Logo, favicon, OG image, product screenshots |
| `features/play.js`, `features/play.css` | The live demo frame on the features page (Watch / Try it yourself / Restart) |
| `features/playground/` | The live demo itself: a ChatGPT-style page (`mock.*`) running the **real extension code** (`ext/`, copied by the build script) with a Chrome stand-in (`shim.js`), starting data per demo (`seeds.js`) and the guided tours (`tour.*`) |
| `tools/build_features.py` | Builds the features and privacy pages, copying the header and footer from `index.html` |

## Common changes

- **Publish on the Chrome Web Store:** set `STORE_URL` at the top of `site.js`. Every "Add to Chrome" button then
  links to the store. Until then they go to the install steps on the home page. Also update the install section
  in `index.html`.
- **Edit features page text:** edit the `F` list in `tools/build_features.py`, then run
  `python3 chatgpt-addon/website/tools/build_features.py`.
- **Change the header or footer:** edit `index.html`, then run the build script so the other pages match.
- **Edit a demo:** tours are in `TOURS` in `features/playground/tour.js`. Each step has a `say` caption, a `target`
  (the element to ring), a `done` check (when the visitor has done it), and an `act` that performs it in Watch mode.
  Starting data per demo is in `seeds.js`; chats and canned answers are in `mock.js`. Open
  `/features/playground/?scene=rules&mode=try` to work on one directly.
- **After changing the extension:** run the build script — it copies `src/content` into `features/playground/ext`,
  so the demos always run the current extension.
- **Preview or host anywhere:** `python3 chatgpt-addon/website/tools/export_static.py OUT_DIR` writes a copy with
  relative links that works from any folder or plain static host (no clean-URL support needed).
- **Refresh screenshots:** run `node chatgpt-addon/tests/make-screenshots.js`. It drives the real extension on
  `tests/marketing-mock.html` and writes WebP files to `assets/`.
