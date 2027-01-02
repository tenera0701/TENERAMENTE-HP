# golf-hp の見出し・質問・道具の答えに、言葉のまとまりの切れ目（<wbr />）を入れる（2026-12-28）
# 使い方: python -X utf8 scripts/golf-kugiri.py [v]   … v を付けると、切れ目の一覧を出す。何度動かしても同じ結果になる
#   golf-hp の8ページの文を直したら動かし、そのあと scripts/build-demo-fonts.py golf-hp で書体を作り直す
#   切れ目＝ひらがなの後ろに漢字・カタカナ・英数字が来る所と、読点の後ろ、「ください」「います」の前。続けて読む言葉（NG）の中では切らない
#   golf.css の word-break:keep-all と組で働く（切れ目が無い言葉は、途中で折れない）
import re,json,sys,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/golf-hp/'; F=['index.html','lesson.html','simulation.html','indoor.html','course.html','range.html','hiyou.html','renewal.html']
TG=[r'(<p class="k"[^>]*>)(.*?)(</p>)',r'(<h[123][^>]*>)(.*?)(</h[123]>)',r'(<p class="hd3"[^>]*>)(.*?)(</p>)',r'(<th scope="(?:row|col)">)(.*?)(</th>)',r'(<dt>)(.*?)(</dt>)',r'(<summary>)(.*?)(</summary>)',r'(<label><input type="checkbox"[^>]*/><span>)(.*?)(</span>)',r'(aria-live="polite"><b[^>]*>)(.*?)(</b>)',r'(decoding="async" />)([^<]{2,40})(</a>)']
NG='お問い合わせ|飲み物|空き枠|いる所|申し込|差し替|受け皿|入り方|帰り方|作り方|攻め方|され方|打ち放|組み直|お見積|お知ら|お客様|お問い|貸し出|取り返|思い込|素振り|待ち合|冬枯れ|色づく|何年も前|年末年始|当ては|話す|その日|その中|この人|お申し|見えない所|切り替|組み立|受け止|受け付|書き換|乗り換|持ち出|持ち込|引き取|引き継|引っ越|締め切|打ち合|取り替|割り算|取り出|読み飛|思い出|売り場|走り書|借り物|貸し切|呼び出|使い方|見せ方|選び方|始め方|書き方|直し方|頼み方|比べ方|進め方|やめ方|休み方|楽しみ方|行き方|並べ方|教え方|決め方|探し方|通い方|払い方|空き時|空き地|作り直|書き直|撮り直|やり直|書き出'.split('|')
SP=re.compile(r'(?<=[ぁ-ん、。？！」）])(?=[一-龥々ァ-ヴA-Za-z0-9「（])|(?<=[、。？！])(?=.)|(?<=[てでに])(?=ください|います|いる|ほしい|行ける|よい|くだ)|(?<=[一-龥ァ-ヴー])(?=ください)|(?<=ゴルフ)(?=レッスン|スクール|練習場)|(?<=ゴルフの)|(?<=レッスンの)|(?<=場の)(?=見本)|(?<=レッスン・)|(?<=工房・)|(?<=シミュレーション)(?=ゴルフ)|(?<=ホーム)(?=ページ制作)|(?<=ならないうちに)|(?<=カントリー)|(?<=のに)|(?<=プリペイド)|(?<=れば)(?=よい)|(?<=しか)(?=無)|(?<=[がを])(?=ほ|い|つ|あ|な|き|は|よ)|(?<=[はも])(?=やめ|どう|いくら|だれ|別)|(?<=ごとに)|(?<=から)(?=遠)|(?<=年前の)(?=まま)|(?<=別で)|(?<=くらい)|(?<=ほとんど)|(?<=は)(?=あり)|(?<=あとの)|(?<=昼の)|(?<=秋の)|(?<=知りたい)(?=こと)|(?<=やめたく)(?=なっ)|(?<=いない)(?=のでは)')
def cut(t):
    P=[m.start() for m in SP.finditer(t) if 0<m.start()<len(t)]; bad=set()
    for w in NG:
        for m in re.finditer(w,t): bad|=set(range(m.start()+1,m.end()))
    P=sorted({p for p in P if p not in bad}); o=[t[a:b] for a,b in zip([0]+P,P+[len(t)])]
    r=[]                                        # 1文字だけのまとまりは前か後ろへ付ける
    for x in o:
        if r and (len(x)==1 or len(r[-1])==1): r[-1]+=x
        else: r.append(x)
    return r
def seg(t): return re.split(r'(<[^>]+>)',t)
src={f:open(R+f,encoding='utf-8').read() for f in F}; M={}; KIJI=re.compile(r'(<!--KIJI [a-z,]+-->.*?<!--/KIJI-->)',re.S)   # 記事の札（KIJI の間）は build-golf-blog.js が書く。切れ目もそちらの物なので触らない
def fn(x):
    if len(x.strip())<4: return x
    M[x]=cut(x); return '<wbr />'.join(M[x])
def each(s):
    for p in TG: s=re.sub(p,lambda m:m[1]+''.join(x if x.startswith('<') else fn(x) for x in seg(m[2]))+m[3],s,flags=re.S)
    def jj(m):
        d=json.loads(m[2])
        for r in d: r[0]=''.join(x if x.startswith('<') else fn(x) for x in seg(r[0]))
        return m[1]+json.dumps(d,ensure_ascii=False).replace('</','<\\/')+m[3]
    s=re.sub(r'(<script type="application/json">)(.*?)(</script>)',jj,s,flags=re.S)
    return re.sub(r'(data-h=")([^"]+)(")',lambda m:m[1]+fn(m[2]).replace('<wbr />','\u200b')+m[3],s)
for f in F: open(R+f,'w',encoding='utf-8',newline='\n').write(''.join(x if x.startswith('<!--KIJI ') else each(x.replace('<wbr />','').replace('\u200b','')) for x in KIJI.split(src[f])))
if len(sys.argv)>1: print('　／　'.join('|'.join(l) for l in M.values()))
print('区切り',len(M),'個の文')
