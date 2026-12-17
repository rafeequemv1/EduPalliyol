import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect } from 'vitest'

import { ToolsHub } from '../src/theme/screens/tools/ToolLayout.jsx'
import { toolSets, toolCollections } from '../src/theme/content/tool-collections'
import { TOOL_CARDS, HUB_GLYPHS } from '../src/theme/content/tool-cards'

/**
 * The main /tools gallery. It is rendered on the server with nothing filtered, so what this asserts
 * is what a crawler (and a visitor with no JavaScript) sees: every field in the left panel and every
 * tool as a real link.
 */
describe('the /tools gallery', () => {
  const html = renderToStaticMarkup(createElement(ToolsHub as any))

  it('renders without NaN or stray undefined', () => {
    expect(html.length).toBeGreaterThan(2000)
    expect(html).not.toContain('NaN')
    expect(html).not.toContain('undefined')
  })

  it('lists every field in the left panel, with its tool count', () => {
    for (const c of toolCollections) {
      expect(html).toContain(c.name)
      expect(html).toContain(`href="${c.href}"`)
    }
    expect(html).toContain('All tools')
  })

  it('links every tool of every hub', () => {
    let n = 0
    let guides = 0
    for (const s of Object.values(toolSets)) {
      if (!s.tools.length) guides++
      for (const t of s.tools) {
        expect(html).toContain(`href="${s.base}/${t.slug}"`)
        n++
      }
    }
    expect(n).toBeGreaterThanOrEqual(63)
    expect(html).toContain(`${n + guides} of ${n + guides}`)
  })

  it('gives every tool a short card line and a mark of its own', () => {
    const missing: string[] = []
    for (const s of Object.values(toolSets)) {
      const key = s.tools.length ? null : s.key
      if (key && !TOOL_CARDS[key]) missing.push(key)
      for (const t of s.tools) if (!TOOL_CARDS[`${s.key}/${t.slug}`]) missing.push(`${s.key}/${t.slug}`)
      if (!HUB_GLYPHS[s.key]) missing.push(`glyph:${s.key}`)
    }
    expect(missing).toEqual([])
    for (const c of Object.values(TOOL_CARDS)) {
      expect(c.text.length).toBeLessThanOrEqual(52)
      expect(c.text.endsWith('.')).toBe(true)
    }
  })

  it('offers a search box', () => {
    expect(html).toContain('type="search"')
    expect(html).toContain('Search every tool')
  })

  it('shows a hub with no tools yet as a guide entry', () => {
    expect(html).toContain('href="/tools/molecular-docking"')
    expect(html).toContain('Guide')
  })
})
