# 見本（demo/）の書体を、その見本で使う字だけにして demo/<見本>/fonts に置く（2026-12-25）
# 使い方: python -X utf8 scripts/build-demo-fonts.py [見本の名前]
#   見本の文章や demo.js を直して新しい字を足したら、もう一度動かす（足りない字は端末の書体で出てしまう）
#   字の集め方: index.html と demo.js に書いてある字を全部。形は Google Fonts が配る物そのまま（SIL OFL 1.1）
import sys,re,os,html,urllib.request,urllib.parse
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
D={ # (書体, 指定, 日本語も要るか)
 'biyoushitsu':[('Archivo','wdth,wght@75..125,500..900',0),('Zen Kaku Gothic New','wght@400;500;700;900',1)],
 'koumuten':[('DM Mono','wght@400;500',0),('Zen Kaku Gothic New','wght@400;500;700',1),('Zen Old Mincho','wght@500;700;900',1)],
 'machikoba':[('Chivo Mono','wght@400;600',0),('Murecho','wght@400;500;700;900',1),('Noto Sans JP','wght@900','朔精工株式会社')],
 'okashi':[('Kaisei Decol','wght@700',1),('Zen Kaku Gothic New','wght@500;700;900',1)],
 'shika':[('M PLUS Rounded 1c','wght@500;700;800;900',1)],
 'golf-lesson':[('M PLUS 1p','wght@500;700;900',1)],
 'golf-sim':[('Anybody','wdth,wght@50..150,900','0123456789:'),('M PLUS 1','wght@500;700;900',1)],
 'golf-course':[('Shippori Mincho B1','wght@500;700;800',1)],
 'golf-range':[('Dela Gothic One','',1),('M PLUS Rounded 1c','wght@700;900',1)],
 'golf-hp':[('LINE Seed JP','wght@400;800',1),('Sofia Sans Extra Condensed','wght@700','0123456789.,:%+-/')],
 'yakitori':[('Zen Antique','',1),('Zen Kaku Gothic New','wght@400;500;700',1),('Oswald','wght@300;500',0)]}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=30).read()
def toru(fam,ax,t):   # 字 t だけの書体を取る。1回に頼めるのは約800字までなので、多いときは分けて取り、太さごとに1つの書体へまとめる。返すのは [(太さ, 字の範囲つきの @font-face, 書体の中身)]
    N=-(-len(t)//700); K=[t[i::N] for i in range(N)]; r={}
    for k in K:
        u='https://fonts.googleapis.com/css2?family='+fam.replace(' ','+')+(':'+ax if ax else '')+'&display=swap&text='+urllib.parse.quote(k); c=get(u).decode()
        assert c.count('@font-face')<=12,(fam,'字を絞った書体が返ってこない（見えない字が混ざっている）'+str(len(k))+'字')
        for b in re.findall(r'@font-face\s*\{[^}]*\}',c):
            w=re.search(r'font-weight:\s*([^;]+);',b).group(1).replace(' ','-'); f=get(re.search(r'url\(([^)]+)\)',b).group(1)); assert f[:4]==b'wOF2',(fam,f[:8]); r.setdefault(w,[]).append((b,f))
    o=[]
    for w,L in r.items():
        if N==1: o+=[(w,b,f) for b,f in L]; continue
        import io,tempfile; from fontTools.ttLib import TTFont; from fontTools.merge import Merger
        with tempfile.TemporaryDirectory() as td:
            P=[]
            for i,(b,f) in enumerate(L): x=TTFont(io.BytesIO(f)); x.flavor=None; P.append(f'{td}/{i}.ttf'); x.save(P[-1]); x.close()
            m=Merger().merge(P); m.flavor='woff2'; z=io.BytesIO(); m.save(z); z=z.getvalue()
        g=TTFont(io.BytesIO(z)).getBestCmap(); nai=[c for c in t if ord(c) not in g and not c.isspace()]; print('まとめた',fam,w,len(L),'個 →',len(g),'字',('書体に無い字 '+''.join(nai)) if nai else '')
        C=sorted(ord(c) for c in t if ord(c) in g or c in '\u3000\u00a0'); R0=[]   # 字の範囲（続き番号はまとめる）
        for c in C:
            if R0 and c==R0[-1][1]+1: R0[-1][1]=c
            else: R0.append([c,c])
        rg=', '.join('U+%x'%p if p==q else 'U+%x-%x'%(p,q) for p,q in R0); b=re.sub(r'\s*unicode-range:[^;]+;','',L[0][0]); o.append((w,b.rstrip().rstrip('}').rstrip()+' unicode-range: '+rg+'; }',z))
    return o
for d in ([sys.argv[1]] if len(sys.argv)>1 else D):
    base=f'{R}/{d}' if d=='golf-hp' else f'{R}/demo/{d}'   # golf-hp はサイトそのもの（8ページ＋フォームの部品＋記事の雛形の字。作り直したら続けて scripts/golf-blog-sozai.py moji）
    fs=[f'{base}/{f}' for f in sorted(os.listdir(base)) if f.endswith(('.html','.js')) and not f.startswith('_')]+([f'{R}/assets/toiawase.js',f'{R}/assets/hp.js',f'{R}/scripts/build-golf-blog.js',f'{R}/golf-hp/blog/kiji.js'] if d=='golf-hp' else [f'{R}/demo/common/demo.js'])
    yomu=lambda f:(lambda t:re.sub(r'(?m)^\s*//.*$','',re.sub(r'(?s)/\*.*?\*/','',t)) if f.endswith('.js') else t)(open(f,encoding='utf-8').read())   # プログラムの説明書きの字は画面に出ないので集めない
    src=html.unescape(''.join(map(yomu,fs)))
    ch=set(re.sub(r'[\s\u200b]','',src))|set(map(chr,range(0x20,0x7F)))|{'\u3000','\u00a0'}; out=f'{base}/fonts'; os.makedirs(out,exist_ok=True); css=[]; tot=0
    for fam,ax,jp in D[d]:   # 英字の書体に矢印（→）は入れない。Google の配り方では日本語の書体の矢印が出ていた
        t=''.join(sorted(jp if isinstance(jp,str) else ch if jp else {c for c in ch if ord(c)<0x2200 and c!='→'}))
        for w,b,f in toru(fam,ax,t):
            n=re.sub(r'\W','',fam).lower()+'-'+w+'.woff2'; open(f'{out}/{n}','wb').write(f); tot+=len(f)
            css.append(re.sub(r'\s+',' ',re.sub(r'url\([^)]+\)',f'url(fonts/{n})',b)))
    open(f'{base}/fonts.css','w',encoding='utf-8',newline='\n').write('/* 自動で作った書体の一覧（scripts/build-demo-fonts.py）。元は Google Fonts・SIL Open Font License 1.1（demo/common/FONTS-LICENSE.txt） */\n'+'\n'.join(css)+'\n'); print(d,len(ch),'字',len(css),'個',tot//1024,'KB')
