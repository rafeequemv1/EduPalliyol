"""Shifts the template's blue palette to a ChatGPT-style green, keeping each
colour's lightness so contrast stays the same. Run once per CSS file.
Usage: python3 recolor.py file.css [...]"""
import colorsys, re, sys

GREEN_HUE = 160 / 360  # around ChatGPT's #10a37f

def lum(r, g, b):
    def ch(c):
        c /= 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)

def shift(r, g, b):
    """Blue -> green at the same relative luminance, so text contrast is unchanged."""
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if not (s > 0.2 and 195 / 360 <= h <= 252 / 360):
        return r, g, b
    target = lum(r, g, b)
    s2 = min(1, s * 0.8)
    lo, hi = 0.0, 1.0
    for _ in range(40):  # find the lightness that gives the same luminance
        mid = (lo + hi) / 2
        c = [round(x * 255) for x in colorsys.hls_to_rgb(GREEN_HUE, mid, s2)]
        if lum(*c) < target:
            lo = mid
        else:
            hi = mid
    return tuple(round(x * 255) for x in colorsys.hls_to_rgb(GREEN_HUE, (lo + hi) / 2, s2))

def hex_sub(m):
    v = m.group(1)
    if len(v) == 3:
        v = ''.join(c * 2 for c in v)
    r, g, b = (int(v[i:i + 2], 16) for i in (0, 2, 4))
    nr, ng, nb = shift(r, g, b)
    return m.group(0) if (nr, ng, nb) == (r, g, b) else f'#{nr:02x}{ng:02x}{nb:02x}'

def rgba_sub(m):
    r, g, b = int(m.group(2)), int(m.group(3)), int(m.group(4))
    nr, ng, nb = shift(r, g, b)
    return f'{m.group(1)}({nr}, {ng}, {nb}{m.group(5) or ""})'

for path in sys.argv[1:]:
    s = open(path, encoding='utf-8').read()
    n0 = s
    s = re.sub(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b', hex_sub, s)
    s = re.sub(r'(rgba?)\(\s*(\d+),\s*(\d+),\s*(\d+)(\s*,[^)]*)?\)', lambda m: rgba_sub(m) if True else m.group(0), s)
    open(path, 'w', encoding='utf-8').write(s)
    print(path, sum(1 for a, b in zip(n0.split('#'), s.split('#')) if a != b), 'colours changed')
