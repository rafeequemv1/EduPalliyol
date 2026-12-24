// The interactive tools a lesson's text may mount, written in the body as a paragraph of its own:
//
//   [tool:xrd/c3-find]
//
// The part before the "/" names the tool, the part after is the one argument it takes (`id`). A
// tool that isn't registered, or a line that doesn't match, stays as the plain text it is: a typo
// shows the editor their typo, never a broken box to a learner.
//
// Each entry loads its code only when a lesson that uses it is open (a dynamic import, so the 3D
// code never reaches a learner reading a text lesson). No DOM, no React: the registry is read on
// the server too, to decide whether a paragraph is a tool.
//
// To add a tool: write a component that takes `{id}` and nothing else, keeps its own state (the
// course player gives it none), and add one line here.
export const LESSON_TOOLS = Object.freeze({
  // The powder X-ray diffraction simulation: `id` is a lesson of src/theme/labs/xrd/chapters.jsx
  // (c1-crystal, c1-count, c2-waves, c3-layers, c3-find, c3-example, c4-missing, c5-instrument,
  // c5-scan, c6-samples, c6-size).
  xrd: () => import('@/labs/xrd/XrdTool.jsx'),
})

const LINE = /^\[tool:([a-z][a-z0-9-]{0,30})(?:\/([a-z0-9][a-z0-9-]{0,60}))?\]$/i

/**
 * The tool a paragraph asks for, or null. A paragraph counts only when its whole text is the tag:
 * `[tool:xrd/c3-find]` in the middle of a sentence is a sentence, not a tool.
 */
export function lessonToolOf(node) {
  if (!node || node.type !== 'paragraph' || !Array.isArray(node.content)) return null
  const text = node.content.map((c) => (c && c.type === 'text' && typeof c.text === 'string' ? c.text : '\u0000')).join('').trim()
  const m = LINE.exec(text)
  if (!m) return null
  const name = m[1].toLowerCase()
  return Object.prototype.hasOwnProperty.call(LESSON_TOOLS, name) ? { name, id: (m[2] || '').toLowerCase() } : null
}
