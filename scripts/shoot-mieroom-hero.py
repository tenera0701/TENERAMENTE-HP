# ミエルームのトップの3Dの各場面を静止画にする（3Dが使えない端末・動きを減らす設定の人に見せる絵）。3Dの見た目を変えたら撮り直す。
# 使い方:
#   node scripts/build-mieroom-site.js <一式のフォルダ>
#   python scripts/shoot-mieroom-hero.py <一式のフォルダ> [0,1,2,3,4,5,0m,1m,2m,3m,4m,5m]
# mieroom/assets/hero/still-*.webp を書き換え、mieroom/index.html の <img> の大きさも合わせる。要る物: playwright（Chromium）と Pillow。
# 撮影中は、書体と three.js のほかは外へ通信しない（計測に数えられないように）。
import base64, io, mimetypes, os, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1]
NAMES = sys.argv[2].split(',') if len(sys.argv) > 2 else [str(k) + s for s in ('', 'm') for k in range(6)]
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERO, PAGE = os.path.join(REPO, 'mieroom', 'assets', 'hero'), os.path.join(REPO, 'mieroom', 'index.html')
HOST = 'http://local.test/'
ALLOW = ('https://fonts.googleapis.com/', 'https://fonts.gstatic.com/', 'https://cdnjs.cloudflare.com/')


def guard(route):
    u = route.request.url
    if u.startswith(HOST):
        f = os.path.join(ROOT, u[len(HOST):].split('?')[0].split('#')[0] or 'index.html')
        if not os.path.isfile(f):
            return route.fulfill(status=404, body='')
        return route.fulfill(path=f, content_type='image/webp' if f.endswith('.webp') else mimetypes.guess_type(f)[0] or 'application/octet-stream')
    return route.continue_() if u.startswith(ALLOW) else route.abort()


# 主役と、その手前の小さい板だけを残す（奥で控えている板は消す）
HIDE = 'k => window.__mf.panels().forEach(p => { if (p.own !== k) p.g.traverse(o => o.layers.set(5)); })'
GRAB = """() => new Promise(r => { let n = 0; const c = document.querySelector('.mf-canvas');
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => { const d = c.toDataURL('image/png'); if (d.length > 60000 || ++n > 20) r(d); else go(); })); go(); })"""

size = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'])
    for name in NAMES:
        k, m = int(name[0]), name.endswith('m')
        ctx = b.new_context(viewport={'width': 390, 'height': 844} if m else {'width': 1440, 'height': 900}, device_scale_factor=2.4 if m else 1.5, is_mobile=m, has_touch=m)
        ctx.route('**/*', guard)
        pg = ctx.new_page()
        pg.goto(f'{HOST}index.html?mfP={k}&mfDebug', wait_until='domcontentloaded')
        pg.wait_for_function('window.__mf && window.__mf.ready()', timeout=40000)
        if k:
            pg.evaluate(HIDE, k)
        pg.wait_for_timeout(2500)
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate(GRAB).split(',')[1]))).convert('RGBA')
        ctx.close()
        if k:
            im = im.crop(im.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox())
        elif not m:
            im = im.resize((1800, 1125), Image.LANCZOS)
        out = os.path.join(HERO, f'still-{name}.webp')
        im.save(out, quality=80, alpha_quality=88, method=6)
        size[name] = im.size
        print(name, im.size, os.path.getsize(out) // 1024, 'KB', flush=True)
    b.close()

t = open(PAGE, encoding='utf-8', newline='').read()


def fit(m):
    s = size.get(m.group(1))
    return m.group(0) if not s else re.sub(r'height="\d+"', f'height="{s[1]}"', re.sub(r'width="\d+"', f'width="{s[0]}"', m.group(0)))


open(PAGE, 'w', encoding='utf-8', newline='').write(re.sub(r'<img[^>]*assets/hero/still-(\d)\.webp"[^>]*>', fit, t))
