"""Rich-text JSON (TipTap) -> HTML to paste into the EzyCourse blog editor."""
import html, json, sys

def inline(nodes):
    out = ''
    for n in nodes or []:
        if n['type'] == 'hardBreak': out += '<br>'; continue
        t = html.escape(n.get('text', ''))
        for m in n.get('marks', []):
            if m['type'] == 'bold': t = f'<strong>{t}</strong>'
            elif m['type'] == 'italic': t = f'<em>{t}</em>'
            elif m['type'] == 'code': t = f'<code>{t}</code>'
        for m in n.get('marks', []):
            if m['type'] == 'link': t = f'<a href="{html.escape(m["attrs"]["href"])}">{t}</a>'
        out += t
    return out

def block(n):
    t, c = n['type'], n.get('content', [])
    if t == 'paragraph': return f'<p>{inline(c)}</p>'
    if t == 'heading': l = n['attrs']['level']; return f'<h{l}>{inline(c)}</h{l}>'
    if t == 'embed': a = n['attrs']; return f'<div data-embed=""><iframe src="{html.escape(a["src"])}" title="{html.escape(a.get("title") or "Embedded content")}" width="640" height="360" allowfullscreen></iframe></div>'
    if t == 'image': a = n['attrs']; return f'<img src="{html.escape(a["src"])}" alt="{html.escape(a.get("alt") or "")}">'
    if t == 'horizontalRule': return '<hr>'
    if t in ('bulletList', 'orderedList'):
        tag = 'ul' if t == 'bulletList' else 'ol'
        return f'<{tag}>' + ''.join('<li>' + ''.join(block(x) for x in li['content']) + '</li>' for li in c) + f'</{tag}>'
    if t == 'table':
        rows = ''
        for r in c:
            rows += '<tr>' + ''.join((f'<th>' if cell['type'] == 'tableHeader' else '<td>') + ''.join(block(x) for x in cell['content']) + ('</th>' if cell['type'] == 'tableHeader' else '</td>') for cell in r['content']) + '</tr>'
        return f'<table>{rows}</table>'
    return ''

doc = json.load(open(sys.argv[1]))
title = sys.argv[2]
body = '\n'.join(block(n) for n in doc['content'])
print(f'<!doctype html><html><head><meta charset="utf-8"><title>{html.escape(title)}</title><style>body{{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 16px;line-height:1.55;color:#0b2c4b}}table{{border-collapse:collapse;width:100%}}th,td{{border:1px solid #9cc3ee;padding:6px 8px;text-align:left;vertical-align:top}}th{{background:#dbe9fb}}img{{max-width:100%}}.how{{background:#fff4dc;border:1px solid #ff9d01;padding:12px 16px;border-radius:8px}}</style></head><body><div class="how"><strong>How to use:</strong> select everything below the orange line (from "Short answer" to the last source), copy it, open this post in EzyCourse › Website › Blog, select all of the old body, paste, and save.</div><hr style="border:0;border-top:3px solid #ff9d01;margin:20px 0">\n{body}\n</body></html>')
