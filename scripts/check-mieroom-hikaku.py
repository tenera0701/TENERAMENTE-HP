"""「不動産ツール比較」の事実が、今も公式サイトに書いてあるかを調べる（読むだけ・何も書き換えない）
使い方: python scripts/check-mieroom-hikaku.py            … data/hikaku/ の全部
        python scripts/check-mieroom-hikaku.py chukai ai  … 分野をしぼる
・data/hikaku/*.json の1つ1つの事実は evidence（公式の文字）と url を持つ。その文字がページに今もあるかを見る
・出てきた行は「間違い」とは限らない（書き方が変わっただけのこともある）。公式ページを開いて、value を直すか null にする
・value に書いた金額の数字が、ページに今もあるかも見る（証拠の文が残ったまま、金額だけ変わることがあるため）。金額が画像の中にしか無い物は "img": true を付ける（「目で見る」と出る）
・3か月に1回。直したら scripts/mieroom-hikaku-data.js の YM・CHECKED_JA・MODIFIED を変えて作り直す（docs/mieroom-blog.md 12章）
・要る物: pip install playwright → python -m playwright install chromium。サイトごとに1秒以上あけ、別のサイトは8つまで同時に開く"""
import asyncio, html, json, os, re, sys, unicodedata
from playwright.async_api import async_playwright

sys.stdout.reconfigure(encoding='utf-8')
DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'hikaku')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36'
READ = "()=>document.title+'\\n'+(document.querySelector('meta[name=description]')||{content:''}).content+'\\n'+(document.body?document.body.innerText+'\\n'+document.body.textContent:'')+'\\n'+[...document.images].map(i=>i.alt).join('\\n')"
norm = lambda s: re.sub(r'\s+', '', unicodedata.normalize('NFKC', html.unescape(s))).lower()


def jobs(names):
    out = []
    for n in names:
        for s in json.load(open(os.path.join(DATA, n + '.json'), encoding='utf-8'))['services']:
            for k, f in [*s.get('facts', {}).items(), *[(k, s.get(k)) for k in ('about', 'price', 'trial')]]:
                if f and f.get('value') and f['value'] != '記載なし':
                    out.append((n, s['name'], k, f['value'], f.get('evidence', ''), f.get('url', ''), f.get('img')))
    return out


def hit(page, ev):
    return page[0] == 200 and len(norm(ev)) >= 6 and norm(ev) in page[1]


def yen(value):
    return re.findall(r'\d[\d,.]*(?=万?円)', norm(value))


async def main():
    names = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(DATA) if f.endswith('.json'))
    J = jobs(names)
    hosts = {}
    for u in {j[5] for j in J}:
        hosts.setdefault(u.split('/')[2] if u.startswith('http') else '', []).append(u)
    text, gate = {}, asyncio.Semaphore(8)
    async with async_playwright() as p:
        b = await p.chromium.launch()

        async def host(urls, slow=False):
            async with gate:
                c = await b.new_context(locale='ja-JP', user_agent=UA)
                for u in urls:
                    g = await c.new_page()
                    try:
                        r = await g.goto(u, wait_until='domcontentloaded', timeout=25000)
                        await g.wait_for_timeout(1300)
                        if slow:  # 下まで動かして、後から出る文字も待つ
                            for _ in range(12):
                                await g.mouse.wheel(0, 1600)
                                await g.wait_for_timeout(350)
                            await g.wait_for_timeout(1500)
                        text[u] = (r.status if r else 0, norm(await g.evaluate(READ)))
                    except Exception as e:
                        text[u] = (0, str(e)[:80])
                    await g.close()
                await c.close()
        await asyncio.gather(*[host(sorted(v)) for k, v in hosts.items() if k])
        again = {j[5] for j in J if j[5] in text and not hit(text[j[5]], j[4])}
        await asyncio.gather(*[host(sorted(set(v) & again), True) for k, v in hosts.items() if set(v) & again])
        await b.close()
    ng = 0
    for n, name, k, value, ev, u, img in J:
        st, t = text.get(u, (0, ''))
        why = '' if hit((st, t), ev) else f'ページが開けない（{st}）' if st != 200 else '証拠の文字が見つからない'
        if not why:
            gone = [y for y in yen(value) if not re.search(r'(?<![\d.])' + re.escape(y.replace(',', '')) + r'(?![\d.])', t.replace(',', ''))]
            if gone and img:
                print(f'目で見る [{n}] {name}：金額は公式の画像の中「{value}」\n   {u}')
            why = '' if img else f'金額「{"・".join(gone)}」がページに見つからない' if gone else ''
        if why:
            ng += 1
            print(f'要確認 [{n}] {name}／{k}：{why}\n   いまの表示「{value}」 証拠「{ev[:60]}」\n   {u}')
    print(f'分野 {len(names)}・事実 {len(J)}・ページ {len(text)}・要確認 {ng}')
    sys.exit(1 if ng else 0)

asyncio.run(main())
