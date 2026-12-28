# golf-hp の見出し・質問・道具の答えに、言葉のまとまりの切れ目（<wbr />）を入れる（2026-12-28）
# 使い方: python -X utf8 scripts/golf-kugiri.py [v]   … v を付けると、切れ目の一覧を出す。何度動かしても同じ結果になる
#   golf-hp の5ページの文を直したら動かし、そのあと scripts/build-demo-fonts.py golf-hp で書体を作り直す
#   切れ目＝ひらがなの後ろに漢字・カタカナ・英数字が来る所と、読点の後ろ、「ください」「います」の前。続けて読む言葉（NG）の中では切らない
#   golf.css の word-break:keep-all と組で働く（切れ目が無い言葉は、途中で折れない）
import re,json,sys,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/golf-hp/'; F=['index.html','lesson.html','simulation.html','course.html','range.html']
TG=[r'(<p class="k"[^>]*>)(.*?)(</p>)',r'(<h[123][^>]*>)(.*?)(</h[123]>)',r'(<summary>)(.*?)(</summary>)',r'(<label><input type="checkbox"[^>]*/><span>)(.*?)(</span>)',r'(aria-live="polite"><b[^>]*>)(.*?)(</b>)',r'(decoding="async" />)([^<]{2,40})(</a>)']
NG='お問い合わせ|飲み物|空き枠|いる所|申し込|差し替|受け皿|入り方|帰り方|作り方|攻め方|され方|打ち放|組み直|お見積|お知ら|お客様|お問い|貸し出|取り返|思い込|素振り|待ち合|冬枯れ|色づく|何年も前|年末年始|当ては|話す|その日|その中|この人|お申し'.split('|')
SP=re.compile(r'(?<=[ぁ-ん、。？！」）])(?=[一-龥々ァ-ヴA-Za-z0-9「（])|(?<=[、。？！])(?=.)|(?<=[てでに])(?=ください|います|いる|ほしい|行ける|よい|くだ)|(?<=[一-龥ァ-ヴー])(?=ください)|(?<=ゴルフ)(?=レッスン|スクール|練習場)|(?<=ゴルフの)|(?<=レッスンの)|(?<=場の)(?=見本)|(?<=レッスン・)|(?<=工房・)|(?<=シミュレーション)(?=ゴルフ)|(?<=ホーム)(?=ページ制作)|(?<=ならないうちに)|(?<=カントリー)|(?<=ばよい)(?=です)|(?<=のに)|(?<=プリペイド)|(?<=れば)(?=よい)|(?<=しか)(?=無)|(?<=[がを])(?=ほ|い|つ|あ|な|き|は|よ)|(?<=[はも])(?=やめ|どう|いくら|だれ|別)|(?<=ごとに)|(?<=から)(?=遠)|(?<=年前の)(?=まま)|(?<=別で)|(?<=くらい)|(?<=ほとんど)|(?<=は)(?=あり)|(?<=あとの)|(?<=昼の)|(?<=秋の)')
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
src={f:open(R+f,encoding='utf-8').read().replace('<wbr />','').replace('\u200b','') for f in F}; M={}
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
for f in F: open(R+f,'w',encoding='utf-8',newline='\n').write(each(src[f]))
if len(sys.argv)>1: print('　／　'.join('|'.join(l) for l in M.values()))
print('区切り',len(M),'個の文')
