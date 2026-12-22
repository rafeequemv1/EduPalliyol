# /aiforscience — plan for an AI-for-science authority hub

Written 22 Dec 2026. Numbers are Search Console and Piqo, 30 days to 19 Dec 2026.

## The goal

One destination on scidart.com that a researcher trusts for "AI in my field": tools that
run, reviews of open-source repositories and agent skills, guides, and later datasets and
benchmarks. Authority means being the place the answer lives, not a page that lists other
people's products and sends the visitor away.

## What exists today

Four separate AI destinations, none of them populated:

| Page | What it is | State |
|---|---|---|
| `/blog/aiforscience` | AI-for-science hub, 7 topics | 6 of 7 "coming soon"; 3 pageviews in 30 days |
| `/aiskill` | Open-source agent skills, reviewed | "The first skills are being reviewed" — zero entries |
| `/tools/machine-learning` | ML methodology guide hub | Guide only, no tools |
| ~8 AI blog posts | SciSpace ×2, AlphaFold, AI for Proteins, Claude for Science, Paperpal vs Jenni, 10 best AI tools, 12 free AI tools | Scattered; most have **no category at all** |

Two structural faults behind that:

1. **The `ai-for-science` blog category does not exist.** `/blog/aiforscience` queries it to fill
   itself, so it can only ever show the one hardcoded AlphaFold feature.
2. **`/aiskill` and "GitHub repo reviews" are the same product.** `/aiskill` is already built to
   give each reviewed, open-source thing its own page with requirements, an example prompt and
   limits. Building a separate repo-review section would be the fifth AI destination.

## The evidence that decides the shape

30 days, whole site: **54 clicks from 5,212 impressions, 1.0% CTR.**

| Page | Impressions | Clicks | CTR | Position |
|---|---|---|---|---|
| `/tools/quantumespresso/input-generator` | 93 | 5 | **5.4%** | 4.1 |
| `/blog/scispace-for-beginners…` | **2,063** | **0** | 0% | 8.1 |
| `/blog/free-alternative-for-chemdraw` | 2,859 | 1 | 0.03% | 5.9 |
| `/blog/introduction-to-uv-visible-spectroscopy` | 1,332 | 1 | 0.1% | 55.8 |
| `/blog/moldraw-free-chemistry-tools-complete-guide` | 1,568 | 4 | 0.3% | 6.1 |

The pattern is consistent and it is the whole argument: **articles accumulate impressions and
convert almost none of them; the one tool page converts at 5.4% from a hundredth of the
impressions.** A reader searching "scispace" wants SciSpace — a review hands them a link away.
A reader who lands on a tool stays, because the tool is the answer.

So: **tool-first, articles as the feeder.** An AI hub built as another review section inherits
the 0% column.

## Architecture

**One destination: `/aiforscience`.** Register it as a tool set (`ToolSetKey: 'ai'`, base
`/aiforscience`) rather than a bespoke page. `ToolSet.base` is already free-form, so the hub
inherits every piece of existing machinery for nothing:

- listing on `/tools` and in the sitemap and `llms.txt`
- `hub-links.ts` hub-and-spoke: the "Free tools for this topic" box on every AI blog post,
  with direct links to the three best AI tools
- breadcrumbs, FAQPage and CollectionPage structured data via `tools-seo.ts`
- `ToolLayout` renders the hub, its guide, its blog guides, related hubs and Scidart Skills

Content types under it:

| Type | URL | Built from |
|---|---|---|
| Tools that run | `/aiforscience/<tool>` | `ai-tools.ts` + islands, exactly like the other 73 |
| Repo & skill reviews | `/aiforscience/open-source/<slug>` | `ai-skills.ts`, moved from `/aiskill` |
| Guides | `/blog/<slug>` in the `ai-for-science` category | existing posts + new ones |
| Datasets, benchmarks | later | — |

`/blog/aiforscience` → 301 → `/aiforscience`. `/aiskill` → 301 → `/aiforscience/open-source`.
Both moves are free today: 3 pageviews and 0 entries respectively. In three months they are not.

## Phases

### Phase 0 — make what exists work (hours, no new writing)

The hub is empty because of plumbing, not because of a lack of content.

1. Create the `ai-for-science` blog category.
2. Assign the 8 AI posts to it. Six currently have **no category at all**, so they are absent
   from the blog's own navigation too — this fixes more than the hub.
3. Move the hub to `/aiforscience` with a 301 from `/blog/aiforscience`.
4. **Paste the SciSpace rewrite.** `blog-rewrites/scispace-for-beginners-simplify-research-with-ai-tools-in-2025.md`
   is written and sitting on disk, unpublished. That post is 2,063 impressions at position 8.1
   converting nothing — the largest single AI opportunity on the site, already paid for.
5. Add `ai` to `hub-links.ts` so AI posts show the hub, and the hub lists them.

### Phase 1 — the first tools, none of which need a model (days)

Chosen so they cost nothing to run, cannot be abused, and keep the visitor on the page:

1. **AlphaFold confidence reader** — upload a predicted model, read pLDDT per residue and the
   PAE matrix, with the thresholds explained. Pairs with the AlphaFold guide, which is already
   the hub's featured piece, and reuses the existing bio tooling.
2. **Citation and DOI checker** — paste a reference list, every DOI and title verified against
   Crossref. Catches AI-hallucinated references, which is the single most-felt pain of LLMs in
   research. Free API, runs in the browser.
3. **AI tool chooser** — answer what you are doing (screening literature, drafting, extracting
   data, predicting structure) and get the honest options, including "none of these, do it
   yourself", with what each cannot do.
4. **LLM cost calculator** — tokens and price per model for a research workload, so a grant
   line can be estimated.
5. **Prompt library for research tasks** — structured, copyable, each with what it is for and
   where it fails.
6. **ColabFold input builder** — FASTA to a correct job specification.

### Phase 2 — open-source reviews (ongoing)

Move `/aiskill` under the hub and give it its first entries. Each: what it does, licence,
requirements, install, an example prompt, **and where it stops** — the last is the part that
earns trust and that nobody else writes.

### Phase 3 — model-backed tools (needs a decision)

Anything that calls an LLM needs an API key, a per-use budget and abuse protection on a free,
no-sign-up page. The environment already carries API keys and a database, so it is feasible.
**Not started without an explicit budget decision.**

### Phase 4 — authority signals

Original data nobody else has: benchmark the tools on real research tasks and publish the
method and the numbers. Reviews are copyable; measurements are not.

## How it is measured

Not pageviews. Three numbers, monthly:

- impressions and CTR on `/aiforscience` and its tools, against the 1.0% site baseline
- clicks on AI blog posts, from today's ~1 against 2,000+ impressions
- share of AI-topic impressions landing on a tool rather than an article

## Open questions

1. Budget for Phase 3 — if there is none, the hub stays model-free, which is a legitimate and
   cheaper position ("AI for science, without the API bill").
2. Confirmation that `/aiskill` folds into `/aiforscience/open-source` rather than staying
   separate. Merging costs nothing today.
