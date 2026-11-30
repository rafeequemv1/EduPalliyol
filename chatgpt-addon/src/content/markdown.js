// Turns ChatGPT messages into Markdown, clean HTML, Word and PDF files.
(() => {
  'use strict';
  const EPG = window.EPG;
  const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';

  // ---------- equations ----------
  function texOf(k) {
    const a = k.querySelector('annotation[encoding="application/x-tex"]');
    return (a ? a.textContent : k.textContent).trim();
  }

  // MathML that Word turns into a real, editable equation when pasted.
  function mathmlOf(k, display) {
    const m = k.querySelector('.katex-mathml math, math');
    if (!m) return null;
    const c = m.cloneNode(true);
    c.querySelectorAll('annotation, annotation-xml').forEach((a) => a.remove());
    const sem = c.querySelector('semantics');
    if (sem) {
      const kids = [...sem.children];
      if (kids.length === 1) sem.replaceWith(kids[0]);
    }
    c.setAttribute('xmlns', MATHML_NS);
    if (display) c.setAttribute('display', 'block');
    return c.outerHTML;
  }

  // ---------- HTML -> Markdown ----------
  const BR = '\u0001BR\u0001';
  let codeStore = [];
  function walk(node) {
    if (node.nodeType === 3) return node.textContent.replace(/\s+/g, ' ');
    if (node.nodeType !== 1) return '';
    const el = node;
    const tag = el.tagName.toLowerCase();
    if (el.classList.contains('katex-display')) return `\n\n$$\n${texOf(el)}\n$$\n\n`;
    if (el.classList.contains('katex')) return `$${texOf(el)}$`;
    if (['button', 'svg', 'style', 'script', 'noscript'].includes(tag)) return '';
    if (el.getAttribute('aria-hidden') === 'true' && !el.closest('.katex')) return '';
    const kids = () => [...el.childNodes].map(walk).join('');

    switch (tag) {
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
        return `\n\n${'#'.repeat(+tag[1])} ${kids().trim()}\n\n`;
      case 'p':
        return `\n\n${kids().trim()}\n\n`;
      case 'br':
        return BR;
      case 'hr':
        return '\n\n---\n\n';
      case 'strong': case 'b': {
        const t = kids();
        return t.trim() ? `**${t.trim()}**` : t;
      }
      case 'em': case 'i': {
        const t = kids();
        return t.trim() ? `*${t.trim()}*` : t;
      }
      case 'del': case 's':
        return `~~${kids()}~~`;
      case 'code':
        return '`' + el.textContent + '`';
      case 'pre': {
        const code = el.querySelector('code');
        const lang = ((code && code.className.match(/language-([\w+#.-]+)/)) || [])[1] || '';
        const text = (code || el).textContent.replace(/\n$/, '');
        codeStore.push(`\`\`\`${lang}\n${text}\n\`\`\``);
        return `\n\n\u0002${codeStore.length - 1}\u0002\n\n`;
      }
      case 'a': {
        const t = kids().trim();
        const href = el.getAttribute('href');
        return href && !href.startsWith('#') ? `[${t || href}](${href})` : t;
      }
      case 'img':
        return el.src ? `![${el.alt || ''}](${el.src})` : '';
      case 'ul': case 'ol': {
        const start = parseInt(el.getAttribute('start'), 10) || 1;
        const items = [...el.children].filter((c) => c.tagName === 'LI');
        const lines = items.map((li, i) => {
          const marker = tag === 'ol' ? `${start + i}. ` : '- ';
          const body = [...li.childNodes].map(walk).join('')
            .replace(/^[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim()
            .replace(/\n\n(?=(?:[-*]|\d+\.) )/g, '\n'); // keep nested lists tight
          const pad = ' '.repeat(marker.length);
          return marker + body.split('\n').map((l, j) => (j === 0 || !l ? l : pad + l)).join('\n');
        });
        return `\n\n${lines.join('\n')}\n\n`;
      }
      case 'blockquote': {
        const b = kids().replace(/\n{3,}/g, '\n\n').trim();
        return '\n\n' + b.split('\n').map((l) => '> ' + l).join('\n') + '\n\n';
      }
      case 'table': {
        const rows = [...el.querySelectorAll('tr')].map((tr) =>
          [...tr.children].map((td) =>
            [...td.childNodes].map(walk).join('').replace(/\n+/g, ' ').replace(/\|/g, '\\|').trim()
          )
        );
        if (!rows.length) return '';
        const w = Math.max(...rows.map((r) => r.length));
        const line = (r) => '| ' + Array.from({ length: w }, (_, i) => r[i] ?? '').join(' | ') + ' |';
        return '\n\n' + [line(rows[0]), '| ' + Array(w).fill('---').join(' | ') + ' |', ...rows.slice(1).map(line)].join('\n') + '\n\n';
      }
      default:
        return kids();
    }
  }

  function toMarkdown(el) {
    codeStore = [];
    return walk(el)
      .replace(/[ \t]+$/gm, '')      // trailing spaces and blank-looking lines
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\n (?=\S)/g, '\n')    // one stray space left at a line start by collapsed whitespace
      .replace(new RegExp(BR, 'g'), '  \n')
      // Code blocks go back untouched, indented to match a list item or quote they sit in.
      .replace(/^(.*?)\u0002(\d+)\u0002/gm, (_, pre, i) => {
        const pad = pre.replace(/(?:\d+\.|[-*]) /g, (m) => ' '.repeat(m.length));
        return codeStore[+i].split('\n').map((l, j) => (j === 0 ? pre : pad) + l).join('\n');
      })
      .trim();
  }

  function messageMarkdown(m) {
    if (m.role === 'user') return EPG.dom.messageText(m);
    return toMarkdown(EPG.dom.contentEl(m.el));
  }

  // ---------- clean HTML (for PDF / Word) ----------
  // math: 'mathml' keeps real equations (browsers draw them), 'tex' writes LaTeX.
  function cleanHTML(m, math = 'mathml') {
    if (m.role === 'user') {
      return `<p>${EPG.escapeHTML(EPG.dom.messageText(m)).replace(/\n/g, '<br>')}</p>`;
    }
    const c = EPG.dom.contentEl(m.el).cloneNode(true);
    c.querySelectorAll('.katex-display').forEach((k) => {
      const mml = math === 'mathml' && mathmlOf(k, true);
      const rep = document.createElement('div');
      rep.className = 'eq';
      if (mml) rep.innerHTML = mml;
      else rep.textContent = `$$ ${texOf(k)} $$`;
      k.replaceWith(rep);
    });
    c.querySelectorAll('.katex').forEach((k) => {
      const mml = math === 'mathml' && mathmlOf(k, false);
      const rep = document.createElement('span');
      if (mml) rep.innerHTML = mml;
      else rep.textContent = `$${texOf(k)}$`;
      k.replaceWith(rep);
    });
    c.querySelectorAll('pre').forEach((pre) => {
      const code = pre.querySelector('code');
      const p = document.createElement('pre');
      p.textContent = (code || pre).textContent;
      pre.replaceWith(p);
    });
    c.querySelectorAll('button, svg, script, style, [aria-hidden="true"]').forEach((x) => x.remove());
    c.querySelectorAll('*').forEach((x) => {
      for (const a of [...x.attributes]) {
        if (!['href', 'src', 'alt', 'colspan', 'rowspan', 'xmlns', 'display', 'mathvariant', 'stretchy', 'fence', 'separator', 'lspace', 'rspace', 'accent', 'start'].includes(a.name)) x.removeAttribute(a.name);
      }
    });
    return c.innerHTML;
  }

  // ---------- whole-chat builders ----------
  function collect(selectedIds) {
    const all = EPG.dom.messages();
    const msgs = selectedIds ? all.filter((m) => selectedIds.has(m.id)) : all;
    return { title: EPG.dom.chatTitle(), id: EPG.dom.chatId(), url: location.href, msgs };
  }

  const roleName = (r) => (r === 'user' ? 'You' : 'ChatGPT');
  const stamp = () => new Date().toLocaleString();

  function chatToMarkdown(chat, { headings = true } = {}) {
    const parts = [`# ${chat.title}`, `_Exported ${stamp()} · ${chat.url}_`];
    for (const m of chat.msgs) {
      const body = m.md ?? messageMarkdown(m);
      parts.push(headings ? `## ${roleName(m.role)}\n\n${body}` : body);
    }
    return parts.join('\n\n') + '\n';
  }

  function chatToText(chat) {
    const parts = [chat.title, '='.repeat(Math.min(chat.title.length, 60)), ''];
    for (const m of chat.msgs) parts.push(`${roleName(m.role)}:\n${EPG.dom.messageText(m)}\n`);
    return parts.join('\n');
  }

  function chatToJSON(chat) {
    return JSON.stringify({
      title: chat.title,
      id: chat.id,
      url: chat.url,
      exported: new Date().toISOString(),
      messages: chat.msgs.map((m) => ({ role: m.role, id: m.id, markdown: messageMarkdown(m) }))
    }, null, 2);
  }

  const DOC_CSS = `
    body{font:15px/1.6 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c2233;max-width:760px;margin:24px auto;padding:0 16px}
    h1.title{font-size:24px;margin:0 0 4px} .meta{color:#5d667a;font-size:12px;margin-bottom:24px}
    .msg{margin:0 0 20px;page-break-inside:auto} .role{font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#2f5bea;margin-bottom:4px}
    .msg.user{background:#f6f7fb;border:1px solid #e2e5ee;border-radius:10px;padding:10px 14px} .msg.user .role{color:#5d667a}
    pre{background:#f3f4f8;border:1px solid #e2e5ee;border-radius:8px;padding:10px;white-space:pre-wrap;font:12.5px/1.5 ui-monospace,Consolas,monospace}
    code{font-family:ui-monospace,Consolas,monospace;background:#f3f4f8;padding:1px 4px;border-radius:4px} pre code{background:none;padding:0}
    table{border-collapse:collapse;margin:10px 0} td,th{border:1px solid #cfd4e0;padding:6px 8px;text-align:left;vertical-align:top} th{background:#f3f4f8}
    blockquote{border-left:3px solid #cfd4e0;margin:8px 0;padding:2px 12px;color:#444} .eq{margin:10px 0;text-align:center}
    img{max-width:100%} @media print{body{margin:0}}`;

  function chatToHTML(chat, { math = 'mathml', forWord = false } = {}) {
    const body = chat.msgs
      .map((m) => `<div class="msg ${m.role}"><div class="role">${roleName(m.role)}</div>${cleanHTML(m, math)}</div>`)
      .join('\n');
    const head = forWord
      ? `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">`
      : '<!doctype html><html>';
    return `${head}<head><meta charset="utf-8"><title>${EPG.escapeHTML(chat.title)}</title><style>${DOC_CSS}</style></head><body>
<h1 class="title">${EPG.escapeHTML(chat.title)}</h1><div class="meta">Exported ${EPG.escapeHTML(stamp())} · ${EPG.escapeHTML(chat.url)}</div>
${body}</body></html>`;
  }

  // ---------- rich copy for Word / Google Docs ----------
  // Word turns MathML into editable equations; Google Docs can't, so Docs gets LaTeX.
  // Inline styles because pasted HTML loses stylesheets.
  function richHTML(msgs, target = 'word') {
    const math = target === 'word' ? 'mathml' : 'tex';
    const div = document.createElement('div');
    div.innerHTML = msgs.map((m) => {
      const label = msgs.length > 1 ? `<p><b>${roleName(m.role)}</b></p>` : '';
      return label + cleanHTML(m, math);
    }).join(msgs.length > 1 ? '<hr>' : '');
    const set = (sel, css) => div.querySelectorAll(sel).forEach((e) => e.setAttribute('style', css));
    set('table', 'border-collapse:collapse;margin:8px 0');
    set('td', 'border:1px solid #999;padding:4px 8px;vertical-align:top');
    set('th', 'border:1px solid #999;padding:4px 8px;vertical-align:top;font-weight:bold;background:#f2f2f2');
    set('pre', 'font-family:Consolas,Courier New,monospace;font-size:10pt;background:#f5f5f5;padding:8px;white-space:pre-wrap');
    set('code', 'font-family:Consolas,Courier New,monospace');
    set('blockquote', 'border-left:3px solid #ccc;margin:8px 0;padding-left:10px;color:#444');
    set('.eq', 'text-align:center;margin:8px 0');
    return div.innerHTML;
  }

  function richText(msgs) {
    return msgs.map((m) => (msgs.length > 1 ? `${roleName(m.role)}:\n` : '') + messageMarkdown(m)).join('\n\n');
  }

  // Print through a hidden frame, so no pop-up blocker gets involved.
  function printHTML(html) {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.documentElement.appendChild(frame);
    const doc = frame.contentDocument;
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 60000);
    }, 350);
  }

  EPG.md = {
    texOf, mathmlOf, toMarkdown, messageMarkdown, cleanHTML, collect,
    chatToMarkdown, chatToText, chatToJSON, chatToHTML, printHTML, roleName, richHTML, richText
  };
})();
