"""Markdown (the subset our drafts use) -> the platform's rich text JSON (TipTap).
Relative links become absolute on SITE. Usage: python3 md2doc.py file.md > file.json"""
import json, re, sys

SITE = 'https://rafeeque-as5s36.ezycourse.site'
INLINE = re.compile(r'\*\*\[(.+?)\]\((\S+?)\)\*\*|\[\*\*(.+?)\*\*\]\((\S+?)\)|\[(.+?)\]\((\S+?)\)|\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`')

def href(h):
    return SITE + h if h.startswith('/') else h

def text(t, marks=None):
    n = {'type': 'text', 'text': t}
    if marks: n['marks'] = marks
    return n

def inline(s):
    out, pos = [], 0
    for m in INLINE.finditer(s):
        if m.start() > pos: out.append(text(s[pos:m.start()]))
        g = m.groups()
        if g[0]: out.append(text(g[0], [{'type': 'bold'}, {'type': 'link', 'attrs': {'href': href(g[1])}}]))
        elif g[2]: out.append(text(g[2], [{'type': 'bold'}, {'type': 'link', 'attrs': {'href': href(g[3])}}]))
        elif g[4]:
            # bold inside link text
            inner = g[4]
            marks = [{'type': 'link', 'attrs': {'href': href(g[5])}}]
            if inner.startswith('**') and inner.endswith('**'): inner, marks = inner[2:-2], [{'type': 'bold'}] + marks
            out.append(text(inner, marks))
        elif g[6]: out.append(text(g[6], [{'type': 'bold'}]))
        elif g[7]: out.append(text(g[7], [{'type': 'italic'}]))
        elif g[8]: out.append(text(g[8], [{'type': 'code'}]))
        pos = m.end()
    if pos < len(s): out.append(text(s[pos:]))
    return [n for n in out if n['text']]

def para(s):
    return {'type': 'paragraph', 'content': inline(s.strip())}

def cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]

def convert(md):
    lines, doc, i = md.split('\n'), [], 0
    while i < len(lines):
        l = lines[i]
        if not l.strip(): i += 1; continue
        m = re.match(r'^(#{1,6})\s+(.*)', l)
        if m:
            doc.append({'type': 'heading', 'attrs': {'level': len(m.group(1))}, 'content': inline(m.group(2))}); i += 1; continue
        m = re.match(r'^@\[(.*?)\]\((\S+?)\)\s*$', l)
        if m:
            doc.append({'type': 'embed', 'attrs': {'src': m.group(2), 'title': m.group(1) or None}}); i += 1; continue
        m = re.match(r'^!\[(.*?)\]\((\S+?)\)\s*$', l)
        if m:
            doc.append({'type': 'image', 'attrs': {'src': m.group(2), 'alt': m.group(1), 'title': None}}); i += 1; continue
        if l.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                if not re.match(r'^\|\s*-', lines[i]): rows.append(cells(lines[i]))
                i += 1
            doc.append({'type': 'table', 'content': [
                {'type': 'tableRow', 'content': [{'type': 'tableHeader' if r == 0 else 'tableCell', 'attrs': {'colspan': 1, 'rowspan': 1, 'colwidth': None}, 'content': [para(c)]} for c in row]}
                for r, row in enumerate(rows)]})
            continue
        if re.match(r'^(- |\d+\. )', l):
            ordered = bool(re.match(r'^\d+\. ', l))
            items = []
            while i < len(lines) and re.match(r'^(- |\d+\. )', lines[i]):
                items.append({'type': 'listItem', 'content': [para(re.sub(r'^(- |\d+\. )', '', lines[i]))]}); i += 1
            doc.append({'type': 'orderedList', 'attrs': {'start': 1}, 'content': items} if ordered else {'type': 'bulletList', 'content': items})
            continue
        if l.strip() == '---':
            doc.append({'type': 'horizontalRule'}); i += 1; continue
        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#|\||- |\d+\. |!\[|@\[|---$)', lines[i]):
            buf.append(lines[i].strip()); i += 1
        doc.append(para(' '.join(buf)))
    return {'type': 'doc', 'content': doc}

print(json.dumps(convert(open(sys.argv[1]).read()), ensure_ascii=False, separators=(',', ':')))
