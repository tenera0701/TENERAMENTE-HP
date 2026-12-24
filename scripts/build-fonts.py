# 書体を「このHPで使う字だけ」に分けて軽くする（2026-12-25）
# 使い方: python -I -X utf8 scripts/build-fonts.py <元の書体のフォルダ> <使う字の一覧 ji.json> [太さの番号]
#   元の書体: Google Fonts の公開置き場（github.com/google/fonts の ofl/）の ttf。リポジトリには入れない
#   ji.json : {ページ: {"書体名|…#太さ": "使っている字"}}。無ければ今ある assets/fonts をそのまま使えばよい
#             （新しい記事に珍しい字が出ても、控えの組から自動で読まれるので、毎回作り直す必要は無い）
# 分け方: 1) 控え = JIS の漢字を文字番号の順に区切った物（珍しい字が出たときだけ読まれる）
#         2) 追加 = このHPで使ったことのある字   3) 共通 = 多くのページに出る字（先読みする）
#   後に書いた物が優先されるので、CSS は 控え → 追加 → 共通 の順に書く
import sys,json,collections,os,io
from fontTools import subset
from fontTools.ttLib import TTFont
SRC=sys.argv[1]; JI=json.load(open(sys.argv[2],encoding='utf-8')); ONLY=sys.argv[3] if len(sys.argv)>3 else None
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'assets','fonts','v1'); os.makedirs(OUT,exist_ok=True)
# 記号, 書体名, 太さ, 元のファイル, 共通に入れる割合, 控えに第2水準まで入れるか
W=[('z4','Zen Kaku Gothic New',400,'ZenKakuGothicNew-Regular.ttf',.08,1),('z7','Zen Kaku Gothic New',700,'ZenKakuGothicNew-Bold.ttf',.08,1),('z5','Zen Kaku Gothic New',500,'ZenKakuGothicNew-Medium.ttf',.08,0),('z9','Zen Kaku Gothic New',900,'ZenKakuGothicNew-Black.ttf',.15,0),('m6','Shippori Mincho',600,'ShipporiMincho-SemiBold.ttf',.35,0)]
LATIN='U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
L=[('is','Instrument Sans','400 700','normal','InstrumentSans_wdth-wght.ttf'),('ir','Instrument Serif','400','normal','InstrumentSerif-Regular.ttf'),('ii','Instrument Serif','400','italic','InstrumentSerif-Italic.ttf'),('p4','TNR Mono','400','normal','IBMPlexMono-Regular.ttf'),('p5','TNR Mono','500','normal','IBMPlexMono-Medium.ttf')]
def cut(font,codes,name):
    # 明朝（m6）は、Google が配っている物に字詰め（palt）が入っていない。前の見た目と同じ字の間にするため、ここでも外す
    o=subset.Options(); o.flavor='woff2'; o.hinting=False; o.layout_features=['kern','liga','calt','ccmp','locl','mark','mkmk']+([] if name.startswith('m6') else ['palt']); o.notdef_outline=True
    s=subset.Subsetter(o); s.populate(unicodes=codes); s.subset(font); font.flavor='woff2'; font.save(os.path.join(OUT,name+'.woff2')); return os.path.getsize(os.path.join(OUT,name+'.woff2'))
def rng(cs):
    cs=sorted(cs); r=[]; a=b=cs[0]
    for c in cs[1:]+[None]:
        if c==b+1 if c else False: b=c; continue
        r.append(f'U+{a:X}' if a==b else f'U+{a:X}-{b:X}'); a=b=c
    return ','.join(r)
def jis(level2):
    s=set(range(0x20,0x7F))
    for hi in list(range(0x81,0xA0))+list(range(0xE0,0xEB)):
        for lo in list(range(0x40,0x7F))+list(range(0x80,0xFD)):
            v=hi<<8|lo
            if not level2 and v>0x9872: continue
            try: s.add(ord(bytes([hi,lo]).decode('cp932')))
            except Exception: pass
    return {c for c in s if c<0xE000 or c>0xF8FF}
def face(fam,wt,name,ur,style='normal'): return f"@font-face{{font-family:'{fam}';font-style:{style};font-weight:{wt};font-display:swap;src:url(fonts/v1/{name}.woff2) format('woff2');unicode-range:{ur}}}"
def japanese(k,fam,wt,f,core,l2):
    R=[]
    for p,m in JI.items():
        s=set()
        for key,v in m.items():
            if key.startswith(fam) and key.split('#')[1].rstrip('i')==str(wt): s|=set(map(ord,v))
        if s: R.append(s)
    cmap=set(TTFont(SRC+'/'+f).getBestCmap()); cnt=collections.Counter(c for s in R for c in s if c in cmap)
    # 本文と太字（400・700）の共通には、かな・英数字・よく使う記号をいつも入れる。ほかの太さは使った字だけ
    base=set() if wt not in (400,700) else {c for c in set(range(0x20,0x7F))|set(range(0x3041,0x3097))|set(range(0x30A1,0x30FD))|set(map(ord,'、。・「」『』（）！？〜％￥…—→↗×＋－／：'))if c in cmap}
    A={c for c in cnt if cnt[c]>=core*len(R)}|base
    pg={c:tuple(i for i,s in enumerate(R) if c in s) for c in cnt}
    rest=sorted((c for c in cnt if c not in A),key=lambda c:(cnt[c]<=6,-cnt[c] if cnt[c]>6 else 0,pg[c],c)); css=[]; n=0
    rare=sorted(c for c in jis(l2) if c in cmap and c not in A and c not in cnt)
    N=200; sym=[c for c in rare if c<0x3400 or c>0x9FFF]; kan=[c for c in rare if 0x3400<=c<=0x9FFF]
    B=[sym[i:i+N] for i in range(0,len(sym),N)]+[kan[i:i+N] for i in range(0,len(kan),N)]
    for i,b in enumerate(B):
        # 漢字の控えは、文字番号の範囲をまとめて書く（中に無い字があっても、後に書いた組か次の書体が使われる）。
        # 記号の控えは、入っている字だけを書く（まとめると、書体に無い記号が1つあるだけで読みに行ってしまう）
        n+=cut(TTFont(SRC+'/'+f),b,f'{k}-r{i}'); css.append(face(fam,wt,f'{k}-r{i}',f'U+{b[0]:X}-{b[-1]:X}' if b[0]>=0x3400 and b[-1]<=0x9FFF else rng(b)))
    M=60 if wt in (400,700) else 30
    for i in range(0,len(rest),M):
        s=rest[i:i+M]; n+=cut(TTFont(SRC+'/'+f),s,f'{k}-{i//M+1}'); css.append(face(fam,wt,f'{k}-{i//M+1}',rng(s)))
    a=cut(TTFont(SRC+'/'+f),sorted(A),f'{k}-0'); css.append(face(fam,wt,f'{k}-0',rng(A)))
    print(k,'共通',len(A),'字',a//1024,'KB / 追加',(len(rest)+M-1)//M,'組 / 控え',len(B),'組 / 全部',(n+a)//1024,'KB'); return css
def latin(k,fam,wt,st,f):
    t=TTFont(SRC+'/'+f)
    if 'fvar' in t:
        from fontTools.varLib import instancer
        t=instancer.instantiateVariableFont(t,{'wdth':100,'wght':(400,700)}); b=io.BytesIO(); t.save(b); b.seek(0); t=TTFont(b)
    if fam=='TNR Mono':   # IBM Plex Mono は、加工した物に元の名前（Plex）を使えない決まりなので、中の名前も変える
        for n in t['name'].names:
            if n.nameID in (1,3,4,6,16,18,20,21,25): n.string='TNRMono' if n.nameID in (6,20,25) else 'TNR Mono'
    C=[]
    for r in LATIN.split(','):
        x=r[2:].split('-'); C+=range(int(x[0],16),int(x[-1],16)+1)
    print(k,cut(t,C,k)//1024,'KB'); return [face(fam,wt,k,LATIN,st)]
for w in W:
    if ONLY in (None,w[0]): json.dump(japanese(*w),open(os.path.join(SRC,f'css-{w[0]}.json'),'w'))
if ONLY in (None,'latin'): json.dump(sum((latin(*l) for l in L),[]),open(os.path.join(SRC,'css-latin.json'),'w'))
if ONLY in (None,'css'):
    css=['/* 自動で作った書体の一覧（scripts/build-fonts.py）。手で直さない。元は Google Fonts・SIL Open Font License 1.1（assets/fonts/LICENSE.txt） */']
    for k in [w[0] for w in W]+['latin']: css+=json.load(open(os.path.join(SRC,f'css-{k}.json')))
    p=os.path.join(OUT,'..','..','fonts.css'); open(p,'w',encoding='utf-8',newline='\n').write('\n'.join(css)+'\n'); import gzip; print('一覧',os.path.getsize(p)//1024,'KB 圧縮後',len(gzip.compress(open(p,'rb').read()))//1024,'KB')
