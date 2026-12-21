import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
import {describe, expect, it} from 'vitest';

import RichDoc from '../src/theme/components/editor/RichDoc.jsx';

/**
 * Links in a post or a lesson (src/theme/components/editor/RichDoc.jsx). A link to another page of
 * this site, written as a path, is an ordinary link: the same tab and no `nofollow`, so the blog's
 * links to the free tools count as our own internal links. Anything else keeps the new tab and the
 * `nofollow` that a link someone typed into a post gets, and anything that is not a web address is
 * dropped to its words.
 */
const link = (text: string, href: string) => ({
  type: 'doc',
  content: [{type: 'paragraph', content: [{type: 'text', text, marks: [{type: 'link', attrs: {href}}]}]}],
});
const html = (href: string) =>
  renderToString(createElement(RichDoc as never, {doc: link('go', href)} as never)).replaceAll('<!-- -->', '');

describe('rich text: links', () => {
  it('a path of this site is a plain internal link', () => {
    const out = html('/tools/quantumespresso/input-generator');
    expect(out).toContain('href="/tools/quantumespresso/input-generator"');
    expect(out).not.toContain('nofollow');
    expect(out).not.toContain('target="_blank"');
  });

  it("this site's own address in full is internal too, as the editor stores it", () => {
    // The platform's editor drops a path when a post is saved, so a post links to our own pages in
    // full; those must not be nofollowed either.
    for (const href of [
      'https://www.scidart.com/tools/quantumespresso/input-generator',
      'https://scidart.com/tools',
    ]) {
      const out = html(href);
      expect(out, href).toContain(`href="${href}"`);
      expect(out, href).not.toContain('nofollow');
      expect(out, href).not.toContain('target="_blank"');
    }
  });

  it('another site keeps the new tab and nofollow', () => {
    const out = html('https://www.quantum-espresso.org/');
    expect(out).toContain('href="https://www.quantum-espresso.org/"');
    expect(out).toContain('nofollow');
    expect(out).toContain('target="_blank"');
  });

  it('mailto still works, and another origin is not mistaken for a path', () => {
    expect(html('mailto:hello@example.com')).toContain('href="mailto:hello@example.com"');
    const other = html('//evil.example/x');
    expect(other).not.toContain('href="//evil.example/x"');
  });

  it('a link that is not a web address is dropped to its words', () => {
    const out = html('javascript:alert(1)');
    expect(out).not.toContain('<a');
    expect(out).toContain('go');
  });
});
