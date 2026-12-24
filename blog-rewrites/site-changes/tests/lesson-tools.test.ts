import {describe, expect, it} from 'vitest'

import {LESSON_TOOLS, lessonToolOf} from '../src/theme/components/editor/lesson-tools.js'

const para = (...texts: string[]) => ({type: 'paragraph', content: texts.map((text) => ({type: 'text', text}))})

describe('a tool tag in a lesson', () => {
  it('reads a tag that is the whole paragraph', () => {
    expect(lessonToolOf(para('[tool:xrd/c3-find]'))).toEqual({name: 'xrd', id: 'c3-find'})
    expect(lessonToolOf(para('  [tool:xrd/c6-samples]  '))).toEqual({name: 'xrd', id: 'c6-samples'})
    expect(lessonToolOf(para('[tool:XRD/C1-Count]'))).toEqual({name: 'xrd', id: 'c1-count'})
  })

  it('reads a tag split across text nodes, as an editor may store it', () => {
    expect(lessonToolOf(para('[tool:xrd/', 'c5-scan]'))).toEqual({name: 'xrd', id: 'c5-scan'})
  })

  it('takes a tool with no argument', () => {
    expect(lessonToolOf(para('[tool:xrd]'))).toEqual({name: 'xrd', id: ''})
  })

  it('leaves a tag inside a sentence alone', () => {
    expect(lessonToolOf(para('Write [tool:xrd/c3-find] to put the demo here.'))).toBeNull()
  })

  it('leaves a tool nobody registered alone, so the editor sees their typo', () => {
    expect(lessonToolOf(para('[tool:xdr/c3-find]'))).toBeNull()
    expect(lessonToolOf(para('[tool:nothing]'))).toBeNull()
  })

  it('ignores anything that is not a paragraph of text', () => {
    expect(lessonToolOf(null)).toBeNull()
    expect(lessonToolOf({type: 'heading', content: [{type: 'text', text: '[tool:xrd/c3-find]'}]})).toBeNull()
    // A variable or an image beside the tag means the paragraph is not only the tag.
    expect(lessonToolOf({type: 'paragraph', content: [{type: 'text', text: '[tool:xrd/c3-find]'}, {type: 'variable', attrs: {name: 'first_name'}}]})).toBeNull()
  })

  it('every registered tool loads its code on its own', () => {
    for (const [name, load] of Object.entries(LESSON_TOOLS)) {
      expect(name, 'a tool name is lower case').toBe(name.toLowerCase())
      expect(typeof load).toBe('function')
    }
  })
})
