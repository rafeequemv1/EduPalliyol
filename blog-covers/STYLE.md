# Scidart blog cover style

Each cover is one SVG **fragment** (`svg/<slug>.svg`) holding only the illustration, drawn on a
1600 × 900 canvas. `render.js` wraps it in the shared background (sky wash, soft blobs, dotted
grid) and exports `png/<slug>.png` at 1600 × 900.

## Rules
- **No text, letters or numbers** (except chemical symbols on molecules, if essential). The blog
  crops covers to 16:9, 16:10 and a centred square, so put everything that matters in the
  **centre square x 380–1220, y 60–840**. Side decorations may sit outside it.
- Flat, elegant editorial illustration: clean geometric shapes, rounded joins, generous
  white space, one clear hero object that says the topic at a glance, plus 2–5 small supporting
  elements (sparkles, dots, mini icons).
- Outlines: `stroke="#0b2c4b"`, `stroke-width="6"`, `stroke-linecap="round"`,
  `stroke-linejoin="round"`. Thin details 3–4.
- Palette only:
  - navy `#0b2c4b` (outlines, dark fills)
  - mid blue `#3f74b5`, soft blue `#9cc3ee`, pale blue `#dbe9fb`, white `#ffffff`
  - Scidart orange `#ff9d01`, light orange `#ffd699`
  - red `#c41e24` (tiny accents only, at most 1–2 per cover)
- Ground shadow under the hero object: `<ellipse fill="#0b2c4b" opacity="0.08" .../>`.
- Offset "print" shadow for depth: repeat the main shape shifted +10,+10 filled `#0b2c4b`
  opacity 0.12 behind it (optional).
- Plain SVG elements only (path, rect, circle, ellipse, line, polyline, polygon, g). No
  filters, no images, no fonts, no `<svg>` root tag; gradients allowed via `<defs>` with
  ids prefixed by the slug.
