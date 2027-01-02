# ゴルフの記事を毎日書く係（定期タスク golf-blog-daily）の道具（2027-01-02）
# 使い方: python "<専用の写し>/scripts/golf-blog-job.py" <サブコマンド>
#   todo            写しを本番にそろえ、今日やることを出す（何本書くか・題・公開する日・写真がまだの記事）
#   check <slug>    書いた原稿を点検する（書体を作る → 書き出す → 点検 → 手元のページを今日までに戻す）
#   shashin <slug>  ダウンロードにある golf-<slug>*.png のいちばん新しい物を、記事の写真にする
#   mieru <slug>    記事をスマホ幅と PC 幅で開いて1枚の絵にする（目で見て確かめるため）
#   yokeru <slug>   3回直しても点検に通らない原稿を、写しの外の golf-blog-shigoto/ へよける（題は台帳の後ろへ回る。まだ送っていない原稿だけ）
#   publish         台帳に印を付け、点検に通った物だけをコミットして送る。送った原稿や固定のページをまちがえて直していたら、元に戻してから送る
#   verify          送った写真が本番にあるか、今日の記事が開けるかを確かめて、終わりの印を付ける
# 決まり: この道具は「専用の写し」の中でだけ動く（.git/golf-blog-utsushi という印のある所）。ほかの人の作業場では動かない。
#         鍵やパスワードは使わない・書かない。書き方と点検の決まりは docs/golf-blog.md
import sys,os,re,json,time,glob,subprocess,datetime,urllib.request
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G=f'{R}/golf-hp'; B=f'{G}/blog'; P=f'{G}/posts'; L=f'{R}/.git/golf-blog.lock'; W=os.path.join(os.path.dirname(R),'golf-blog-shigoto'); SITE='https://teneramente.jp/golf-hp/blog/'
JST=datetime.timezone(datetime.timedelta(hours=9)); now=lambda:datetime.datetime.now(JST); kyou=lambda:now().strftime('%Y-%m-%d')
sys.stdout.reconfigure(encoding='utf-8')
KAN=dict(os.environ,GIT_TERMINAL_PROMPT='0',GCM_INTERACTIVE='never')   # 認証が切れていたら、窓を出して待たずに失敗させる
def run(*a,ok=True,t=300):
    try: r=subprocess.run(a,cwd=R,capture_output=True,encoding='utf-8',errors='replace',timeout=t,env=KAN)
    except subprocess.TimeoutExpired: owari(f'「{" ".join(a[:3])}」が{t}秒たっても終わりません')
    if ok and r.returncode: owari(f'「{" ".join(a[:3])}」が失敗しました：'+(r.stderr or r.stdout)[-900:])
    return r
def owari(m): print('✕ '+m); sys.exit(1)
git=lambda *a,**k:run('git',*a,**k).stdout.strip()
node=lambda *a,**k:run('node',*a,**k)
KATA=re.compile(r'<!--META\s*(.*?)\s*META-->',re.S)
yomi=lambda s:open(f'{P}/{s}.md',encoding='utf-8-sig').read().replace('\r\n','\n')
def meta(s,t=None): return json.loads(KATA.match(t or yomi(s)).group(1))
def yomeru(s):
    try: m=meta(s); datetime.date.fromisoformat(m['date']); return m if len(m['date'])==10 and m['title'] and m['kw_id'] and m['category'] in {i['category'] for i in daicho()} else None
    except Exception: return None
honban=lambda:{x[len('golf-hp/posts/'):-3] for x in git('ls-tree','-r','--name-only','origin/main','golf-hp/posts').split() if x.endswith('.md')}   # もう送ってある原稿
genkou=lambda:sorted(f[:-3] for f in os.listdir(P) if f.endswith('.md'))
daicho=lambda:json.load(open(f'{R}/data/seo-keywords-golf.json',encoding='utf-8'))['items']
shashin_ari=lambda s:all(os.path.exists(f'{B}/img/{s}{x}') for x in ('.webp','-800.webp','-og.jpg'))
def hiraku(u,t=20):
    try:
        with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 golf-blog','Cache-Control':'no-cache'}),timeout=t) as r: return r.status,r.read()
    except urllib.error.HTTPError as e: return e.code,b''
    except Exception as e: return 0,str(e).encode()
def deta(s):   # その記事が本番で開けるか
    c,b=hiraku(f'{SITE}{s}.html?t={int(time.time())}'); return c==200 and f'{SITE}{s}.html"'.encode() in b
def okuru_jikan():   # ほかの自動の仕事が同じリポジトリへ送る時間は避ける
    m=now().hour*60+now().minute; return not(345<=m<425 or 755<=m<770)
def daicho_naosu():   # 取り込みで台帳がぶつかって読めなくなったら、本番の台帳に戻す（ぶつかっても git の終わりの番号は 0 のまま）
    with open(f'{R}/data/seo-keywords-golf.json',encoding='utf-8') as x: t=x.read()
    if re.search(r'^(<{7}|={7}|>{7})',t,re.M): run('git','checkout','-q','HEAD','--','data/seo-keywords-golf.json'); run('git','stash','drop','-q',ok=False); print('台帳がぶつかったので、本番の台帳に戻しました')
def katazuke():   # 前の回が途中で落ちた跡を片付けて、書き出したページを元へ戻す（原稿と写真には触らない）
    ix=f'{R}/.git/index.lock'
    if os.path.exists(ix) and time.time()-os.path.getmtime(ix)>600: os.remove(ix)   # 10分より古い物だけ
    if os.path.exists(f'{R}/.git/MERGE_HEAD'): run('git','merge','--abort',ok=False)
    run('git','reset','-q',ok=False)   # 送る途中で落ちて、コミット待ちで残った物を戻す（中身は変えない）
    daicho_naosu()
    run('git','checkout','-q','--',':(glob)golf-hp/*.html',':(glob)golf-hp/blog/*.html','golf-hp/blog/feed.xml','golf-hp/sitemap.xml',':(glob)golf-hp/blog/fonts/ichiran.*'); run('git','clean','-q','-f','--',':(glob)golf-hp/blog/*.html',':(glob)golf-hp/blog/fonts/ichiran.*')
def modosu():   # 送ってある原稿は、写真の説明（alt）と位置（focus）だけ直してよい。ほかの直しと、道具・固定のページの直しは元に戻す
    z=[]
    for l in run('git','-c','core.quotepath=false','status','--porcelain','--untracked-files=no').stdout.splitlines():
        f=l[3:].split(' -> ')[-1].strip('"')
        if f=='data/seo-keywords-golf.json' or re.match(r'golf-hp/blog/(img|fonts)/',f) or re.fullmatch(r'golf-hp/(blog/)?[\w-]+\.html|golf-hp/blog/feed\.xml|golf-hp/sitemap\.xml',f): continue   # ページは、このあと元に戻してから書き出し直す
        m=re.fullmatch(r'golf-hp/posts/([\w-]+)\.md',f); ato=run('git','show',f'HEAD:{f}',ok=False).stdout.replace('\r\n','\n').lstrip('\ufeff'); ima=yomi(m.group(1)) if m and os.path.exists(f'{R}/{f}') else ''
        if m and ato:
            try: a,b=meta(0,ato),meta(0,ima)
            except Exception: a,b=meta(0,ato),{}
            n={**a,**{k:b[k] for k in('alt','focus') if b.get(k)}}; atarashi=ato
            for k in('alt','focus'):   # その1行だけを書き替える（ほかの書き方は変えない）
                if n.get(k)!=a.get(k): atarashi=re.sub(rf'("{k}"\s*:\s*)"(?:[^"\\]|\\.)*"',lambda x:x.group(1)+json.dumps(n[k],ensure_ascii=False),atarashi,count=1)
            if b!=n or ima[len(KATA.match(ima).group(0)) if KATA.match(ima) else 0:].strip()!=ato[KATA.match(ato).end():].strip(): z.append(f)
            open(f'{R}/{f}','w',encoding='utf-8',newline='\n').write(atarashi)
        else: run('git','checkout','-q','HEAD','--',f); z.append(f)
    if z: print('送ってはいけない直しを、元に戻しました：',z)
def torikomu():   # 本番の変更を取り込む。書き出したページは原稿から作り直せるので、先に元へ戻し、ぶつかった所は本番の側を採る（あとで作り直す）
    katazuke(); git('fetch','-q','origin','main'); r=run('git','merge','-q','--no-edit','--autostash','-X','theirs','origin/main',ok=False)
    if r.returncode: run('git','merge','--abort',ok=False); owari('本番の変更を取り込めない。手で直さず、このまま報告する：'+(r.stdout+r.stderr)[-500:])
    if run('git','ls-files','-u',ok=False).stdout: run('git','reset','-q',ok=False); daicho_naosu()
def todo():
    if os.path.exists(L) and time.time()-os.path.getmtime(L)<5400: print(json.dumps({'busy':True,'message':'前の回がまだ動いている。この回は何もしない'},ensure_ascii=False)); return
    open(L,'w').write(str(time.time())); torikomu(); modosu(); oku=honban(); yoketa=[]
    for s in genkou():   # 前の回が書きかけで落ちて、読めなくなった原稿は、先によける（全部が止まるのを防ぐ）
        if s not in oku and not yomeru(s): yokeru(s,False); yoketa.append(s)
    node('scripts/build-golf-blog.js','--kyou'); genkou_=[s for s in genkou() if yomeru(s)]; z=json.loads(node('scripts/golf-blog-queue.js','zaiko').stdout); n=max(0,min(2,8-z['zaiko'])); sumi={i['slug'] for i in daicho() if i.get('slug')}
    aki=json.loads(node('scripts/golf-blog-queue.js','zaiko').stdout)['aki']; aki=iter(aki); kake=[{'slug':s,'date':meta(s)['date'],**({'date_wo_naosu':next(aki)} if meta(s)['date']<=kyou() else {})} for s in genkou_ if s not in sumi]; n=max(0,n-len(kake)); tsugi=json.loads(node('scripts/golf-blog-queue.js','next',str(n),str(sum('date_wo_naosu' in x for x in kake))).stdout) if n else []
    atarashii=max((s for s in genkou_ if meta(s)['date']<=kyou()),key=lambda s:(meta(s)['date'],s)); mada=[{'slug':s,'title':meta(s)['title'],'alt':meta(s).get('alt','')} for s in genkou_ if not shashin_ari(s) and meta(s)['date']>=(now()-datetime.timedelta(days=21)).strftime('%Y-%m-%d')]
    okurimachi=bool(git('status','--porcelain','--','golf-hp','data/seo-keywords-golf.json')) or git('rev-list','--count','origin/main..HEAD')!='0'
    o={'today':kyou(),'jikoku':now().strftime('%H:%M'),'kaku':n,'tsugi':tsugi,**({'yoketa_genkou':yoketa} if yoketa else {}),'kakikake':kake,'shashin_mada':mada,'zaiko':z['zaiko'],'zaiko_no_hi':z['hi'],'nokori_no_dai':z['nokori_no_dai'],'dai_wo_tasu':z['nokori_no_dai']<=10 and now().weekday()==0,'okurimachi':okurimachi,'kyou_no_kiji':{'slug':atarashii,'date':meta(atarashii)['date'],'honban_de_hirakeru':deta(atarashii)},'aru_kiji':[f"{m['date']} {m['category']} {s}：{m['title']}" for s in genkou_ for m in [meta(s)]]}
    o['yaru_koto']='あり' if n or kake or mada or okurimachi else '無し'
    if o['yaru_koto']=='無し': os.remove(L)
    print(json.dumps(o,ensure_ascii=False,indent=1))
def check(s):
    if not os.path.exists(f'{P}/{s}.md'): owari(f'原稿が無い：golf-hp/posts/{s}.md')
    try: d=meta(s)['date']
    except Exception as e: owari(f'META が読めない：{e}')
    print(run(sys.executable,'-X','utf8','scripts/golf-blog-sozai.py','moji',s).stdout.strip()); b=node('scripts/build-golf-blog.js','--kyou','--until='+max(d,kyou()),ok=False)
    if b.returncode: node('scripts/build-golf-blog.js',ok=False); owari('書き出せない：'+(b.stderr or b.stdout)[-700:])
    a=node('scripts/check-golf-blog.js',s,ok=False); z=node('scripts/check-golf-blog.js',ok=False); node('scripts/build-golf-blog.js','--kyou')
    print(a.stdout.strip()); hoka=[x for x in z.stdout.splitlines() if x.startswith('✕') and s not in x]
    if hoka: print('\n'.join(['（この原稿とは別の、ほかの記事・ページの ✕。この原稿は直さない・よけない。報告と通知に書く）']+hoka))
    print('→ 合格' if a.returncode==0 else '→ 不合格。✕ を直して、もう一度 check'); sys.exit(a.returncode)
def shashin(s):
    f=sorted(glob.glob(os.path.expanduser(f'~/Downloads/golf-{s}*.png')),key=os.path.getmtime); f=[x for x in f if re.fullmatch(rf'golf-{re.escape(s)}( ?\(\d+\))?\.png',os.path.basename(x))]
    if not f: owari(f'ダウンロードに golf-{s}.png が無い')
    if time.time()-os.path.getmtime(f[-1])>86400: owari(f'{os.path.basename(f[-1])} は1日より前の物。新しく保存してから')
    from PIL import Image,ImageChops,ImageStat
    try: im=Image.open(f[-1]); im.load()
    except Exception as e: owari(f'{os.path.basename(f[-1])} が画像として開けない（{e}）。保存し直す')
    if im.width<1000 or im.width<im.height*1.3: owari(f'{os.path.basename(f[-1])} は {im.width}×{im.height}。横長で、幅が1000より大きい写真が要る。作り直す')
    hoso=lambda i:i.convert('L').resize((48,27)); me=hoso(im.crop((0,(im.height-im.width*9//16)//2,im.width,(im.height+im.width*9//16)//2)) if im.height>im.width*9//16 else im)
    for x in glob.glob(f'{B}/img/*-800.webp'):   # 前の記事の写真を、もう一度保存していないか
        n=os.path.basename(x)[:-9]
        if n!=s and ImageStat.Stat(ImageChops.difference(me,hoso(Image.open(x)))).mean[0]<6: owari(f'「{n}」の写真と同じ絵。新しい絵ができる前に保存している。ChatGPT の画面で、新しい絵ができたのを確かめてから保存し直す')
    print(run(sys.executable,'-X','utf8','scripts/golf-blog-sozai.py','e',s,f[-1]).stdout.strip()); print('確認用:',f'{B}/img/{s}-og.jpg')
def mieru(s):   # その記事が出た日の形で書き出し、手元で開いて撮る。終わったら今日までに戻す
    import threading,http.server,functools,io
    from playwright.sync_api import sync_playwright
    from PIL import Image
    node('scripts/build-golf-blog.js','--kyou','--until='+max(meta(s)['date'],kyou())); H=functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=R); v=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=v.serve_forever,daemon=True).start(); I={}
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(args=['--disable-gpu'])
            for w,h in ((390,844),(1440,900)):
                c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<900,reduced_motion='reduce'); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:120])); g.route(re.compile(r'facebook|railway\.app'),lambda r:r.abort()); g.goto(f'http://127.0.0.1:{v.server_address[1]}/golf-hp/blog/{s}.html',wait_until='load'); g.wait_for_timeout(500); g.evaluate('document.querySelectorAll("details").forEach(d=>d.open=true)'); z=g.evaluate('document.documentElement.scrollHeight')   # よくある質問は、答えも読めるように開く
                for y in range(0,z,h): g.evaluate(f'scrollTo(0,{y})'); g.wait_for_timeout(40)
                g.evaluate('scrollTo(0,0)'); g.add_style_tag(content='.gh{position:absolute!important}.bar{display:none!important}'); g.wait_for_timeout(200); print(f'{w}幅：高さ{z}、横のはみ出し{g.evaluate("document.documentElement.scrollWidth-innerWidth")}、エラー{er}'); m=Image.open(io.BytesIO(g.screenshot(full_page=True))).convert('RGB'); k=.8 if w<900 else .42; m=m.resize((int(m.width*k),int(m.height*k)),Image.LANCZOS); I[w]=[m.crop((0,y,m.width,min(m.height,y+1500))) for y in range(0,m.height,1500)]; c.close()
            b.close()
    finally: v.shutdown(); node('scripts/build-golf-blog.js','--kyou')
    os.makedirs(W,exist_ok=True); F=[]   # 上から下まで全部写す（スマホは5列ずつ、PC は3列ずつ）
    for w,n in((390,5),(1440,3)):
        for j in range(0,len(I[w]),n):
            K=I[w][j:j+n]; S=Image.new('RGB',(sum(i.width+8 for i in K),1500),(255,0,200)); x=0
            for i in K: S.paste(i,(x,0)); x+=i.width+8
            F.append(f'{W}/{s}-{"sp" if w<900 else "pc"}{j//n+1}.jpg'); S.save(F[-1],quality=84)
    print('見る絵（全部見る）:',*F,sep='\n')
def yokeru(s,kaku=True):
    if run('git','ls-files','--error-unmatch',f'golf-hp/posts/{s}.md',ok=False).returncode==0: owari('もう送った原稿なので、よけない')
    if not os.path.exists(f'{P}/{s}.md'): owari('その原稿は無い')
    k=re.search(r'"kw_id"\s*:\s*"(\w+)"',open(f'{P}/{s}.md',encoding='utf-8',errors='replace').read()); os.makedirs(W,exist_ok=True); os.replace(f'{P}/{s}.md',f'{W}/{s}-{now():%m%d%H%M}.md'); [os.remove(x) for x in glob.glob(f'{B}/fonts/{s}.*')+glob.glob(f'{B}/img/{s}.webp')+glob.glob(f'{B}/img/{s}-800.webp')+glob.glob(f'{B}/img/{s}-og.jpg')]
    if k and kaku: print(node('scripts/golf-blog-queue.js','ato',k.group(1),ok=False).stdout.strip())
    if kaku: node('scripts/build-golf-blog.js','--kyou'); print('よけました：',W)
OKURU=[':(glob)golf-hp/posts/*.md',':(glob)golf-hp/*.html','golf-hp/sitemap.xml',':(glob)golf-hp/blog/*.html','golf-hp/blog/feed.xml',':(glob)golf-hp/blog/img/*.webp',':(glob)golf-hp/blog/img/*-og.jpg',':(glob)golf-hp/blog/fonts/*','data/seo-keywords-golf.json']   # 送ってよい物だけ（メモや写真の元が混ざっても、公開しない）
def publish():
    if not okuru_jikan(): owari('いまは、ほかの自動の仕事が送る時間（5:45〜7:05・12:35〜12:50）。この回は送らずに終える。次の回の todo で「okurimachi」が true になるので、そのとき publish を打つ')
    kazu=[]; hokano=[]; f=f'{R}/.git/golf-msg.txt'; katazuke(); modosu()
    def matomeru():   # 台帳に印 → 今日までのページを作る → 点検 → 変わっていればコミット
        D={i['id']:i for i in daicho()}
        for s in [x for x in genkou() if yomeru(x)]:
            m=meta(s); i=D.get(m['kw_id'])
            if i and i['status']!='done': print(node('scripts/golf-blog-queue.js','done',m['kw_id'],s).stdout.strip()); kazu.append(s)
        node('scripts/build-golf-blog.js','--kyou'); c=node('scripts/check-golf-blog.js',ok=False)
        if c.returncode:
            D=[x for x in c.stdout.splitlines() if x.startswith('✕')]; oku=honban(); M=[x for x in D if any(re.match(rf'✕ (blog/)?{re.escape(s)}(\.html)?：',x) for s in genkou() if s not in oku)]
            if M or not D: run('git','checkout','-q','HEAD','--','data/seo-keywords-golf.json'); owari('点検に通らないので送らない：\n'+('\n'.join(M) or c.stderr)[:1500])
            hokano[:]=D; katazuke()   # 前からある ✕ は、この回の原稿のせいではない。公開中のページは変えずに、原稿と写真だけ送る
        git('add','--',*OKURU)
        if run('git','diff','--cached','--quiet',ok=False).returncode:
            open(f,'w',encoding='utf-8',newline='\n').write(('ゴルフの記事の原稿を足す（'+'、'.join(f"{meta(s)['date']} {meta(s)['title']}" for s in dict.fromkeys(kazu))+'）' if kazu else 'ゴルフの記事の写真・ページを直す')+'\n\n定期タスク golf-blog-daily が書き、点検に通った物。\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n'); git('commit','-q','-F',f)
    matomeru()
    for k in range(4):
        torikomu(); matomeru()
        if hokano and k==0: print('前からある ✕（この回の原稿とは別。ページは変えずに、原稿と写真だけ送る。報告と通知に書く）：',*hokano[:8],sep='\n')
        if git('rev-list','--count','origin/main..HEAD')=='0': print('送る物はありません'); return
        r=run('git','push','-q','origin','HEAD:main',ok=False)
        if r.returncode==0: print('送りました：',git('rev-parse','--short','HEAD'),'足した原稿',list(dict.fromkeys(kazu)) or '無し'); return
        time.sleep(5*(k+1))
    owari('送れなかった：'+(r.stderr or r.stdout)[-500:])
def verify(fun='5'):
    git('fetch','-q','origin','main'); G_=[s for s in genkou() if yomeru(s)]; hi={s:meta(s)['date'] for s in G_}; ima=max((s for s in G_ if hi[s]<=kyou()),key=lambda s:(hi[s],s)); saki=sorted((s for s in G_ if hi[s]>kyou() and shashin_ari(s)),key=hi.get); owari_=time.time()+float(fun)*60
    while True:   # 送った写真が本番にあれば、送った物が公開の場所に届いている
        a=deta(ima); b=hiraku(f'{SITE}img/{saki[-1]}.webp')[0]==200 if saki else None
        if (a and b is not False) or time.time()>owari_: break
        time.sleep(15)
    z=json.loads(node('scripts/golf-blog-queue.js','zaiko').stdout)
    print(json.dumps({'okurinokoshi':int(git('rev-list','--count','origin/main..HEAD')),'kyou_no_kiji':{'slug':ima,'date':hi[ima],'honban_de_hirakeru':a},'saigo_no_shashin':{'slug':saki[-1] if saki else '','honban_ni_aru':b},'zaiko':z['zaiko'],'zaiko_no_hi':z['hi'],'nokori_no_dai':z['nokori_no_dai']},ensure_ascii=False,indent=1))
    if os.path.exists(L): os.remove(L)
if __name__=='__main__':
    a=sys.argv[1:]; C={'todo':todo,'check':check,'shashin':shashin,'mieru':mieru,'yokeru':yokeru,'publish':publish,'verify':verify}
    if not a or a[0] not in C: sys.exit('使い方: todo ｜ check <slug> ｜ shashin <slug> ｜ mieru <slug> ｜ yokeru <slug> ｜ publish ｜ verify')
    if not os.path.exists(f'{R}/.git/golf-blog-utsushi'): owari('ここは毎日の係の「専用の写し」ではないので動かない')
    if a[0] in ('check','shashin','mieru','yokeru') and (len(a)<2 or not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',a[1])): owari('slug（半角の小文字・数字・ハイフン）を付ける')
    try: C[a[0]](*(a[1:2] if a[0] in ('check','shashin','mieru','yokeru','verify') else []))
    except BaseException as e:   # todo が途中で失敗したら、鍵を外す（すぐやり直せるように）
        if a[0]=='todo' and not(isinstance(e,SystemExit) and not e.code) and os.path.exists(L): os.remove(L)
        raise
