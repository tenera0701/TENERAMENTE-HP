# ゴルフの記事（golf-hp/blog/）の写真と書体を作る（2027-01-02）
# 使い方:
#   python -X utf8 scripts/golf-blog-sozai.py e <slug> <元の画像>   写真を4つの大きさにして置き、題名の書体も作る
#       → golf-hp/blog/img/<slug>.webp（1600×900）・-800.webp・-og.jpg（1200×630。題名入り。SNSやAIの回答に出る絵）
#   python -X utf8 scripts/golf-blog-sozai.py og <ページの名前> <元の画像> <題名>   固定のページ用の絵（golf-hp/img/og-<名前>.jpg）
#   python -X utf8 scripts/golf-blog-sozai.py moji [slug]           書体だけ作り直す（題名や見出しを直したとき。slug を省くと全部）
# 書体の考え方: 題名と見出しは golf-hp/fonts/lineseedjp-800.woff2（サイト全体で使う字）を使い、そこに無い字だけを記事ごとの小さな書体にする。
#   blog/fonts/<slug>.woff2＝その記事の見出しの足りない字、blog/fonts/ichiran.woff2＝全部の題名の足りない字（一覧と「新しい記事」の欄）
#   golf-hp の書体（build-demo-fonts.py golf-hp）を作り直したら、そのあとに moji を全部に動かす
import sys,re,os,json,hashlib,io,html,subprocess,urllib.request,urllib.parse
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G=f'{R}/golf-hp'; B=f'{G}/blog'; P=f'{G}/posts'
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
rd=lambda f:open(f,encoding='utf-8').read().replace('\r\n','\n')
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=30).read()
def moji(t):   # LINE Seed JP の太字から、t の字だけを取る。返すのは（書体の中身, 字の範囲）
    t=''.join(sorted(set(t))); c=get('https://fonts.googleapis.com/css2?family=LINE+Seed+JP:wght@800&display=swap&text='+urllib.parse.quote(t)).decode()
    assert c.count('@font-face')<=2,'字を絞った書体が返ってこない（見えない字が混ざっている）'
    f=get(re.search(r'url\(([^)]+)\)',c).group(1)); assert f[:4]==b'wOF2',f[:8]; r=re.search(r'unicode-range:\s*([^;]+);',c); return f,(r.group(1) if r else ', '.join('U+%x'%ord(x) for x in t))
def moto():    # サイト全体の太字の書体に入っている字
    m=re.search(r"font-weight: 800;.*?unicode-range: ([^;]+);",rd(f'{G}/fonts.css')); s=set()
    for x in m.group(1).split(','):
        a=x.strip().upper().replace('U+','').split('-'); s|=set(range(int(a[0],16),int(a[-1],16)+1))
    return s
def yomu(f):
    s=rd(f'{P}/{f}'); m=re.match(r'<!--META\s*(.*?)\s*META-->',s,re.S); return json.loads(m.group(1)),s[m.end():]
def midashi(meta,md):   # 記事ページで LINE Seed JP を使う所の字
    L=[meta['title'],meta['answer']]+re.findall(r'^#{2,3}\s+(.+)$',md,re.M)+re.findall(r'^>\s*(.+)$',md,re.M)+re.findall(r'<summary>(.*?)</summary>',md,re.S)+re.findall(r'<h[34][^>]*>(.*?)</h[34]>',md,re.S)
    return html.unescape(re.sub(r'<[^>]+>|\*\*|`','',''.join(L)))
def oku(name,t,base):
    tari=sorted({c for c in t if ord(c) not in base and not c.isspace() and ord(c)>0x20 and c not in '\u200b\ufeff'}); j=f'{B}/fonts/{name}.json'; w=f'{B}/fonts/{name}.woff2'; os.makedirs(f'{B}/fonts',exist_ok=True)
    if not tari:
        if os.path.exists(w): os.remove(w)
        open(j,'w',encoding='utf-8',newline='\n').write(json.dumps({'range':'','v':''})+'\n'); return 0
    f,r=moji(''.join(tari)); open(w,'wb').write(f); open(j,'w',encoding='utf-8',newline='\n').write(json.dumps({'range':r,'v':hashlib.md5(f).hexdigest()[:8]})+'\n'); return len(tari)
def shotai(slug=None):
    base=moto(); fs=sorted(f for f in os.listdir(P) if f.endswith('.md')); dai=''
    for f in fs:
        try: m,md=yomu(f); dai+=m['title']
        except Exception:
            if slug==f[:-3]: raise
            continue   # ほかの原稿が読めなくても、この原稿の書体は作る
        if slug in (None,f[:-3]): print('書体',f[:-3],'足した字',oku(f[:-3],midashi(m,md),base))
    print('書体 一覧','足した字',oku('ichiran',dai,base))
def ogp(im,dai,out):   # 1200×630。写真の下を暗くして、題名を2〜3行で載せる（SNSやAIの回答に出る絵）
    from PIL import Image,ImageDraw,ImageFont
    W,H=im.size; k0=max(1200/W,630/H); a0,b0=1200/k0,630/k0; x0,y0=(W-a0)/2,(H-b0)/2; o=im.resize((1200,630),Image.LANCZOS,box=(x0,y0,x0+a0,y0+b0))
    g=Image.new('L',(1,630)); g.putdata([int(255*(.10+.80*max(0,(y/630-.16)/.84)**1.05)) for y in range(630)]); o=Image.composite(Image.new('RGB',o.size,(5,13,12)),o,g.resize(o.size)); d=ImageDraw.Draw(o)
    if dai:
        from fontTools.ttLib import TTFont
        f,_=moji(dai+'TENERAMENTE｜ゴルフのホームページ制作'); t=TTFont(io.BytesIO(f)); t.flavor=None; z=io.BytesIO(); t.save(z); z=z.getvalue()
        k=json.loads(subprocess.run(['node',f'{R}/scripts/build-golf-blog.js','--kugiri',dai],capture_output=True,encoding='utf-8',check=True).stdout); s=80
        def waru(F,n):   # n行に分けたとき、いちばん長い行が短くなる分け方（最後の行だけ短く余らない）
            from functools import lru_cache
            w=lambda i,j:d.textlength(''.join(k[i:j]),F)
            @lru_cache(None)
            def g(i,n): return (w(i,len(k)),(len(k),)) if n==1 else min(((max(w(i,j),r[0]),(j,)+r[1]) for j in range(i+1,len(k)-n+2) for r in [g(j,n-1)]),key=lambda x:x[0],default=(9e9,()))
            m,c=g(0,n); return m,[''.join(k[i:j]) for i,j in zip((0,)+c,c)]
        while True:   # 言葉の途中で折らずに、2行か3行に収まるいちばん大きな字
            F=ImageFont.truetype(io.BytesIO(z),s); C=[x for n in (1,2,3) if n<=len(k) for x in [waru(F,n)] if x[0]<=1072 and (n<3 or s<=76)]
            if C or s<40: L=C[0][1] if C else [''.join(k)]; break
            s-=3
        y=630-58-len(L)*s*1.3; d.text((64,y-46),'TENERAMENTE｜ゴルフのホームページ制作',(91,212,31),ImageFont.truetype(io.BytesIO(z),25))
        for l in L: d.text((62,y),l,(255,255,255),F); y+=s*1.3
    o.save(out,quality=84,optimize=True,progressive=True)
def e(slug,src):
    from PIL import Image,ImageDraw,ImageFont
    m,_=yomu(slug+'.md') if os.path.exists(f'{P}/{slug}.md') else ({'title':sys.argv[4] if len(sys.argv)>4 else ''},''); im=Image.open(src).convert('RGB'); W,H=im.size
    def kiri(w,h):   # 真ん中を残して切り、大きさをそろえる
        k=max(w/W,h/H); a,b=w/k,h/k; x,y=(W-a)/2,(H-b)/2; return im.resize((w,h),Image.LANCZOS,box=(x,y,x+a,y+b))
    os.makedirs(f'{B}/img',exist_ok=True); big=kiri(1600,900); big.save(f'{B}/img/{slug}.webp',quality=80,method=6); kiri(800,450).save(f'{B}/img/{slug}-800.webp',quality=76,method=6)
    ogp(im,m['title'],f'{B}/img/{slug}-og.jpg')
    print('写真',slug,f'元 {W}×{H}',' '.join(f"{x}={os.path.getsize(f'{B}/img/{slug}{x}')//1024}KB" for x in ('.webp','-800.webp','-og.jpg')))
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['e'] and len(a)>=3: e(a[1],a[2]); shotai(a[1]) if os.path.exists(f'{P}/{a[1]}.md') else None
    elif a[:1]==['og'] and len(a)>=4:
        from PIL import Image
        ogp(Image.open(a[2]).convert('RGB'),a[3],f'{G}/img/og-{a[1]}.jpg'); print('絵',a[1],os.path.getsize(f'{G}/img/og-{a[1]}.jpg')//1024,'KB')
    elif a[:1]==['moji']: shotai(a[1] if len(a)>1 else None)
    else: sys.exit('使い方: e <slug> <元の画像> ／ og <ページの名前> <元の画像> <題名> ／ moji [slug]')
