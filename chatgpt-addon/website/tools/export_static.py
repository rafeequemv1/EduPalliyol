"""Writes a copy of the website with relative links, so it works from any folder
(a preview, a sub-path or any plain static host) without clean-URL support.
Usage: python3 chatgpt-addon/website/tools/export_static.py OUT_DIR"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1])
SKIP_DIRS = {'tools'}
SKIP_FILES = {'vercel.json', 'README.md'}
CLEAN = {'': 'index.html', '/': 'index.html', '/features': 'features/index.html', '/features/': 'features/index.html',
         '/privacy': 'privacy.html', '/features/playground/': 'features/playground/index.html'}

if os.path.exists(OUT):
    shutil.rmtree(OUT)
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.')]
    for name in filenames:
        if name in SKIP_FILES or name.startswith('.'):
            continue
        src = os.path.join(dirpath, name)
        rel = os.path.relpath(src, ROOT)
        dst = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy(src, dst)


def relative(url, page):
    """'/features#rules' seen from 'index.html' → 'features/index.html#rules'."""
    if not url.startswith('/') or url.startswith('//'):
        return url
    path, _, frag = url.partition('#')
    path, q, query = path.partition('?')
    target = CLEAN.get(path, path.lstrip('/'))
    out = os.path.relpath(target, os.path.dirname(page) or '.')
    return out + (q + query if q else '') + ('#' + frag if frag else '')


ATTR = re.compile(r'\b(href|src|srcset|data-poster)="([^"]*)"')
for dirpath, _, filenames in os.walk(OUT):
    for name in filenames:
        if not name.endswith('.html'):
            continue
        path = os.path.join(dirpath, name)
        page = os.path.relpath(path, OUT)
        html = open(path, encoding='utf-8').read()

        def fix(m):
            attr, val = m.group(1), m.group(2)
            if attr == 'srcset':
                val = ', '.join(' '.join([relative(p.split()[0], page)] + p.split()[1:]) for p in val.split(','))
            else:
                val = relative(val, page)
            return f'{attr}="{val}"'

        html = ATTR.sub(fix, html)
        if page == os.path.join('features', 'playground', 'index.html'):
            # The demo page changes its address to …/c/<chat> while loading; pin the base folder
            # so its relative script paths keep pointing at this folder.
            html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="./">', 1)
        open(path, 'w', encoding='utf-8').write(html)
print('exported to', OUT)
