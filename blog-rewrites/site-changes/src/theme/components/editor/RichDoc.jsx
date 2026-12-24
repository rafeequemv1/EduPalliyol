// A rich-text DOCUMENT from the platform (TipTap / ProseMirror JSON: a course's description, a text
// lesson) rendered as plain React elements, so it renders on the server too (RichTextView needs the
// browser). Safe by construction: text is React text (escaped), only the nodes and marks below are
// drawn (anything else keeps its text and drops its wrapper), links keep only http(s) and mailto
// URLs, images only https. Never dangerouslySetInnerHTML.
//
// A `variable` node is a merge field (`{{first_name}}`, the platform's editor's Add › Variable): its
// value for this reader when the page gives one (`values`: a lesson's learner, QA #1255), else the
// field as the editor shows it. A field the page knows but has no value for (a visitor's first name)
// is left out.
//
// A paragraph whose whole text is `[tool:<name>/<id>]` is an INTERACTIVE TOOL (lesson-tools.js):
// a simulation mounted in the lesson, fetched only once the page is in a browser. A tag no tool
// answers to stays the text the editor typed.
//
// Media nodes, as the platform's editor writes them (packages/rte/src/schema.ts in the platform):
// `embed` is an https page in a sandboxed frame with the editor's own attributes (YouTube, Vimeo, a
// gallery video by its file link, which leads to Bunny's player); `video` is an https video file
// in the browser's <video controls>. Their address goes through mediaSource (frame-hosts.js): the
// platform's file link is opened from this site, and a page the site's policy can't frame
// (FRAME_HOSTS) is a link to it instead of a frame the browser would refuse.
import { createElement, Fragment } from 'react'
import { cx } from '@/design-system'
import { mediaSource } from '@/lib/frame-hosts.js'
import LessonTool from './LessonTool.jsx'
import { lessonToolOf } from './lesson-tools.js'
import { isEmptyDoc, safeHttps, variableText } from './rich-doc.js'

// The sandbox and permissions of the editor's embed frame (packages/rte Embed.renderHTML). Each
// permission is for any origin (`*`): a gallery video's frame opens the school's file link, which
// redirects to the video host's player, and a bare permission covers only the frame's first origin,
// so the player's Full screen and Picture in picture did nothing (QA #1335). What may be framed at
// all is the site's frame policy (frame-hosts.js, the CSP's frame-src).
export const EMBED_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-presentation allow-forms'
export const EMBED_ALLOW = 'fullscreen *; picture-in-picture *; encrypted-media *'

const titleOf = (attrs) => (typeof attrs?.title === 'string' ? attrs.title.trim().slice(0, 300) : '')

function Embed({ attrs, b }) {
  const media = mediaSource(attrs?.src)
  if (!media) return null
  const title = titleOf(attrs)
  if (!media.framed) {
    let host = ''
    try { host = new URL(media.src).hostname } catch { /* mediaSource gave an absolute URL */ }
    return (
      <p {...b} className="pg-embed-link">
        <a href={media.src} rel="noopener noreferrer nofollow" target="_blank">{title || `Open ${host || 'the embedded page'}`}</a>
      </p>
    )
  }
  return (
    <div {...b} className="pg-embed" data-embed="">
      <iframe
        src={media.src}
        title={title || 'Embedded content'}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox={EMBED_SANDBOX}
        allow={EMBED_ALLOW}
        allowFullScreen
      />
    </div>
  )
}

function Video({ attrs, b }) {
  const media = mediaSource(attrs?.src)
  if (!media) return null
  const title = titleOf(attrs)
  return (
    <div {...b} className="pg-video" data-video="">
      <video src={media.src} controls preload="metadata" playsInline aria-label={title || undefined} />
    </div>
  )
}

// Scidart: a paragraph that is only a link to the Mol* 3D viewer (molstar.org/viewer/?afdb=…) shows
// the viewer itself in a frame, the link's words as its title. A Markdown post can't hold an embed
// node, so this is how a post gets an interactive 3D model. Anything else stays a plain link.
export function viewerLinkOf(node) {
  if (node?.type !== 'paragraph' || !Array.isArray(node.content) || node.content.length !== 1) return null
  const only = node.content[0]
  const link = only?.type === 'text' && Array.isArray(only.marks) ? only.marks.find((m) => m?.type === 'link') : null
  if (!link) return null
  let url
  try { url = new URL(String(link.attrs?.href || '')) } catch { return null }
  if (url.protocol !== 'https:' || url.hostname !== 'molstar.org' || !url.pathname.startsWith('/viewer') || url.username || url.password) return null
  return { src: url.href, title: String(only.text || '').trim().slice(0, 300) }
}

function Viewer3D({ link, b }) {
  return (
    <figure {...b} className="pg-embed pg-embed-3d" data-embed="">
      <iframe src={link.src} title={link.title || '3D molecule viewer'} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" sandbox={EMBED_SANDBOX} allow={EMBED_ALLOW} allowFullScreen />
    </figure>
  )
}

const BLOCKS = { paragraph: 'p', blockquote: 'blockquote', bulletList: 'ul', orderedList: 'ol', listItem: 'li', codeBlock: 'pre' }
const MARKS = { bold: 'strong', italic: 'em', strike: 's', underline: 'u', code: 'code', subscript: 'sub', superscript: 'sup' }
// The page's own heading sits above a document, so its levels start at h2.
const headingTag = (level) => `h${Math.min(6, Math.max(2, (Number(level) || 1) + 1))}`

// Scidart's own addresses. The platform's editor keeps only absolute links in a post (a path is
// dropped when the post is saved), so a link to one of our own pages is written in full; these are
// the hosts that makes it one of ours, wherever the page is being served from.
const SITE_HOSTS = new Set(['www.scidart.com', 'scidart.com'])

// The same rule as the editor's links (extensions.js normaliseUrl), without loading the editor,
// plus a link to a page of this site, whether it is written as a path (`/tools/...`, which a page's
// own content can hold) or in full. Answers the address and whether it stays on this site; null for
// anything else.
const safeLink = (href) => {
  const raw = String(href || '').trim()
  // A path of this site. `//host` is not a path but another origin, so it is left to the URL rule.
  if (/^\/[^/]/.test(raw)) return { href: raw, internal: true }
  try {
    const url = new URL(raw)
    if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) return null
    return { href: url.href, internal: url.protocol !== 'mailto:' && SITE_HOSTS.has(url.hostname) }
  } catch {
    return null
  }
}

function withMarks(text, marks = [], key) {
  let out = text
  for (const mark of marks) {
    if (!mark || typeof mark.type !== 'string') continue
    if (mark.type === 'link') {
      const link = safeLink(mark.attrs?.href)
      // A link to another page of this site is an ordinary link: the same tab, and no `nofollow`,
      // which would otherwise tell search engines to ignore our own links. Everywhere else keeps
      // the new tab and `nofollow` a link someone wrote in a post gets.
      if (link) out = link.internal
        ? <a href={link.href}>{out}</a>
        : <a href={link.href} rel="noopener noreferrer nofollow" target="_blank">{out}</a>
      continue
    }
    const tag = MARKS[mark.type]
    if (tag) out = createElement(tag, null, out)
  }
  return <Fragment key={key}>{out}</Fragment>
}

function renderNodes(nodes, depth, blocks, values) {
  return Array.isArray(nodes) ? nodes.map((n, i) => renderNode(n, i, depth + 1, blocks, values)) : null
}


// With `blocks`, each top-level node (depth 1) carries data-block = its index in the document: the
// text lesson's reading units (learn/renderers/reading-track.js), in the server's order.
function renderNode(node, key, depth = 0, blocks = false, values = null) {
  if (!node || typeof node !== 'object' || depth > 40) return null
  const { type, attrs = {}, content } = node
  const b = blocks && depth === 1 ? { 'data-block': key } : null
  if (type === 'text') {
    if (typeof node.text !== 'string') return null
    return b ? <span key={key} {...b}>{withMarks(node.text, node.marks)}</span> : withMarks(node.text, node.marks, key)
  }
  if (type === 'variable') { // with its marks, as the editor keeps them (a bold {{first_name}})
    const text = variableText(attrs.name, values)
    return b ? <span key={key} {...b}>{withMarks(text, node.marks)}</span> : withMarks(text, node.marks, key)
  }
  if (type === 'hardBreak') return <br key={key} {...b} />
  if (type === 'horizontalRule') return <hr key={key} {...b} />
  if (type === 'heading') {
    // `anchor`: the heading's id, when the page gave it one (a blog post's contents list, blog-toc.js).
    const id = typeof attrs.anchor === 'string' && /^[a-z0-9-]{1,80}$/.test(attrs.anchor) ? attrs.anchor : undefined
    return createElement(headingTag(attrs.level), { key, id, ...b }, renderNodes(content, depth, false, values))
  }
  if (type === 'image') {
    const src = safeHttps(attrs.src)
    return src ? <img key={key} {...b} src={src} alt={typeof attrs.alt === 'string' ? attrs.alt : ''} loading="lazy" decoding="async" /> : null
  }
  if (type === 'paragraph') {
    const viewer = viewerLinkOf(node)
    if (viewer) return <Viewer3D key={key} link={viewer} b={b} />
    // A paragraph that is only `[tool:xrd/c3-find]` is an interactive demo (lesson-tools.js);
    // anything else, including a tag with a name no tool answers to, stays the text it is.
    const tool = lessonToolOf(node)
    if (tool) return <div key={key} {...b}><LessonTool name={tool.name} id={tool.id} /></div>
  }
  if (type === 'embed') return <Embed key={key} attrs={attrs} b={b} />
  if (type === 'video') return <Video key={key} attrs={attrs} b={b} />
  // Tables (Scidart's imported posts): the editor's table, rows, header and body cells, drawn as a
  // plain table in a scroll box so a wide one never stretches the page.
  if (type === 'table') {
    return <div key={key} {...b} className="pg-table"><table><tbody>{renderNodes(content, depth, false, values)}</tbody></table></div>
  }
  if (type === 'tableRow') return <tr key={key}>{renderNodes(content, depth, false, values)}</tr>
  if (type === 'tableHeader' || type === 'tableCell') {
    const span = (v) => (Number(v) > 1 ? Number(v) : undefined)
    return createElement(type === 'tableHeader' ? 'th' : 'td', { key, colSpan: span(attrs.colspan), rowSpan: span(attrs.rowspan) }, renderNodes(content, depth, false, values))
  }
  if (type === 'orderedList' && Number(attrs.start) > 1) return <ol key={key} {...b} start={Number(attrs.start)}>{renderNodes(content, depth, false, values)}</ol>
  const tag = BLOCKS[type]
  if (tag) return createElement(tag, { key, ...b }, renderNodes(content, depth, false, values))
  // doc, and any node this renderer doesn't know: its children, without a wrapper (a top-level one
  // in a plain wrapper, so it still has a box to be seen in).
  if (b) return <div key={key} {...b}>{renderNodes(content, depth, false, values)}</div>
  return <Fragment key={key}>{renderNodes(content, depth, blocks, values)}</Fragment>
}

// `doc`: a document, or plain text (one paragraph per line, as older content was saved). `blocks`:
// mark the top-level nodes with data-block (a text lesson's reading units). `values`: the merge
// fields' values for this reader ({ first_name: 'Maya' }).
export default function RichDoc({ doc, className, blocks = false, values = null }) {
  if (isEmptyDoc(doc)) return null
  const body = typeof doc === 'string'
    ? doc.split(/\n+/).filter((line) => line.trim()).map((line, i) => <p key={i} data-block={blocks ? i : undefined}>{line}</p>)
    : renderNode(doc, 0, 0, blocks, values)
  return <div className={cx('pg-prose', className)}>{body}</div>
}
