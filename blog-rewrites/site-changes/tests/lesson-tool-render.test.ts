import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
import {describe, expect, it} from 'vitest';

import RichDoc from '../src/theme/components/editor/RichDoc.jsx';

/**
 * A tool tag in a lesson's text (src/theme/components/editor/lesson-tools.js). On the SERVER the
 * tool is only a box of the right height: its code is a 3D scene that needs a browser, and it is
 * fetched after the page hydrates. What matters here is that the tag never reaches a learner as
 * text, and that a tag nobody registered does.
 */
const doc = (...paras: string[]) => ({
  type: 'doc',
  content: paras.map((text) => ({type: 'paragraph', content: [{type: 'text', text}]})),
});
const html = (d: unknown) => renderToString(createElement(RichDoc as never, {doc: d} as never)).replaceAll('<!-- -->', '');

describe('an interactive tool in a lesson', () => {
  it('becomes a box on the server, never the tag as text', () => {
    const out = html(doc('Before.', '[tool:xrd/c3-find]', 'After.'));
    expect(out).toContain('pg-tool');
    expect(out).not.toContain('[tool:xrd/c3-find]');
    // The prose around it is untouched.
    expect(out).toContain('Before.');
    expect(out).toContain('After.');
  });

  it('says what the box is, for a screen reader, while its code is on its way', () => {
    const out = html(doc('[tool:xrd/c1-count]'));
    expect(out).toContain('aria-label="Interactive demo, loading"');
  });

  it('leaves a tag nobody registered as the text the editor typed', () => {
    const out = html(doc('[tool:xdr/c3-find]'));
    expect(out).toContain('[tool:xdr/c3-find]');
    expect(out).not.toContain('pg-tool');
  });

  it('leaves a tag inside a sentence alone', () => {
    const out = html(doc('Write [tool:xrd/c3-find] to put the demo here.'));
    expect(out).toContain('Write [tool:xrd/c3-find] to put the demo here.');
    expect(out).not.toContain('pg-tool');
  });

  it('marks the tool as a reading block, like any other top-level node', () => {
    const out = renderToString(createElement(RichDoc as never, {doc: doc('One.', '[tool:xrd/c5-scan]'), blocks: true} as never));
    expect(out).toContain('data-block="1"');
  });
});
