# -*- coding: utf-8 -*-
"""ミエルームHPで配る Excel のひな形の仕上げ（最後に実行する）。

使い方: python scripts/finish-mieroom-templates.py <finish-mieroom-templates.ps1 が書き出したPDFのフォルダ>
1) xlsx の中に残る、保存した人の名前とパソコン内の場所を消す（公開するファイルなので必ず通す）
2) PDF から見本の画像を作る（mieroom/assets/templates/<名前>-1.webp、カード用の <名前>-card.webp）
"""
import glob, os, re, sys, zipfile
import pymupdf
from PIL import Image, ImageChops

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mieroom', 'assets', 'templates')


def clean(path):
    tmp = path + '.tmp'
    with zipfile.ZipFile(path) as a, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as b:
        for i in a.infolist():
            d = a.read(i)
            if i.filename == 'docProps/core.xml':
                t = d.decode('utf-8')
                t = re.sub(r'(<dc:creator>).*?(</dc:creator>)', r'\1ミエルーム\2', t)
                t = re.sub(r'(<cp:lastModifiedBy>).*?(</cp:lastModifiedBy>)', r'\1ミエルーム\2', t)
                d = t.encode('utf-8')
            if i.filename == 'xl/workbook.xml':
                t = d.decode('utf-8')
                t = re.sub(r'<mc:AlternateContent[^>]*><mc:Choice Requires="x15"><x15ac:absPath.*?</mc:AlternateContent>', '', t, flags=re.S)
                d = t.encode('utf-8')
            if i.filename.startswith('xl/printerSettings/'):
                pass
            b.writestr(i, d)
    os.replace(tmp, path)


def image(pdf, out):
    im = pymupdf.open(pdf)[0].get_pixmap(dpi=220)
    im = Image.frombytes('RGB', (im.width, im.height), im.samples)
    box = ImageChops.difference(im, Image.new('RGB', im.size, (255, 255, 255))).getbbox()
    im = im.crop(box)
    pad = 28
    c = Image.new('RGB', (im.width + pad * 2, im.height + pad * 2), (255, 255, 255))
    c.paste(im, (pad, pad))
    w = 1800 if c.width > c.height else 1100
    full = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
    full.save(out + '.webp', quality=82, method=6)
    if out.endswith('-1'):                       # カード用：左上を 16:10 で切り出す
        cw = int(c.width * (.62 if c.width > c.height * 1.6 else 1))
        ch = min(c.height, int(cw * 10 / 16))
        c.crop((0, 0, cw, ch)).resize((880, round(880 * ch / cw)), Image.LANCZOS).save(out[:-2] + '-card.webp', quality=80, method=6)
    return full.size


if __name__ == '__main__':
    for x in glob.glob(os.path.join(D, '*.xlsx')):
        clean(x)
    for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.pdf'))):
        n = os.path.basename(f)[:-4]
        print(n, image(f, os.path.join(D, n)))
