#!/usr/bin/env node
/* ゴルフの記事の点検（2027-01-02）
 * 使い方: node scripts/check-golf-blog.js            原稿を全部と、書き出したページを見る
 *         node scripts/check-golf-blog.js <slug>     その原稿だけをくわしく見る（ほかの記事との重なりも）
 *         node scripts/check-golf-blog.js --kyou     今日までの原稿とページだけを見る（朝の公開用。先の日付の原稿の不備で、今日の記事を止めない）
 * ✕ が1つでもあれば不合格（終わりの番号は 1）。△ は読み直す目安で、止めない。
 * 毎日の公開（.github/workflows/golf-blog.yml）も、これに通らないと出さない。決まりの中身は docs/golf-blog.md
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), G = path.join(ROOT, 'golf-hp'), B = path.join(G, 'blog'), P = path.join(G, 'posts');
const SITE = 'https://teneramente.jp/golf-hp/', { marked } = require('./vendor/marked.min.js');
const rd = f => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'), only = process.argv.slice(2).filter(a => !a.startsWith('--')), KYOU = process.argv.includes('--kyou');
const jst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), HAJIME = '2027-01-02'; /* ブログを始めた日だけ、まとめて出した */
let ng = 0, warn = 0;
const F = (s, m) => { ng++; console.log(`✕ ${s}：${m}`); }, W = (s, m) => { warn++; console.log(`△ ${s}：${m}`); };
const K = KYOU ? W : F; /* 言葉から推し量る決まり。書く日は止める。朝の公開では目安にする（書いたあとで決まりが増えても、その日の記事を止めないため） */
const CAT = { indoor: 'indoor.html', sim: 'simulation.html', lesson: 'lesson.html', course: 'course.html', range: 'range.html', web: '' };
const len = s => [...String(s || '')].length, moji = s => s.replace(/<[^>]+>/g, '').replace(/\]\([^)]*\)/g, '').replace(/[*`#>|[\]]|^-\s|^\d+\.\s/gm, '').replace(/\s/g, '');

/* 原稿を読む */
const FILES = fs.readdirSync(P).filter(f => f.endsWith('.md')), hiduke = f => (rd(path.join(P, f)).match(/"date"\s*:\s*"(\d{4}-\d{2}-\d{2})"/) || [])[1];
const HI = new Map(FILES.map(f => [f.slice(0, -3), hiduke(f) || '']));
const ALL = FILES.filter(f => !KYOU || hiduke(f) <= jst).map(f => {
  const raw = rd(path.join(P, f)), slug = f.slice(0, -3), m = raw.match(/^<!--META\s*([\s\S]*?)\s*META-->/); if (!m) { if (!only.length || only.includes(slug)) F(slug, '先頭の META が無い'); return null; }
  let d; try { d = JSON.parse(m[1]); } catch (e) { if (!only.length || only.includes(slug)) F(slug, 'META が読めない（' + e.message + '）'); return null; } return { ...d, slug, md: raw.slice(m[0].length).trim() };
}).filter(Boolean);
only.forEach(s => { if (!ALL.some(p => p.slug === s)) F(s, '原稿が無い'); });
const KNOWN = new Set(FILES.map(f => f.slice(0, -3))), LEDGER = path.join(ROOT, 'data/seo-keywords-golf.json'), Q = fs.existsSync(LEDGER) ? JSON.parse(rd(LEDGER)).items : null;

/* 書体に入っている字 */
const range = r => { const s = new Set(); (r || '').split(',').map(x => x.trim().replace(/^U\+/i, '')).filter(Boolean).forEach(x => { const [a, b] = x.split('-'); for (let i = parseInt(a, 16); i <= parseInt(b || a, 16); i++) s.add(i); }); return s; };
const BASE = range((rd(path.join(G, 'fonts.css')).match(/font-weight: 800;[\s\S]*?unicode-range: ([^;]+);/) || [])[1]);

/* 書いてはいけない言葉。「」の中は「こう書かない」の例のことがあるので、言い切りの類いは「」を外して見る */
const DAME = [
  [/制作費(は|が|も)?\s*(0|０|ゼロ|無料)(?!でも)/, '制作費の値引き（期限のある話は記事に書かない）'], [/^(<{7}|={7}|>{7})/m, '取り込みのぶつかりの印'], [/\uFFFD/, '文字化けの印'], [/監修/, '監修（付いていない）'],
  [/いかがでしたか|徹底解説|完全ガイド|必見|この記事を読めば/, '決まり文句'], [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'メールアドレス'], [/(?<!\d)0\d{1,4}-\d{1,4}-\d{3,4}/, '電話番号'], [/!\[/, '本文の中の画像'], [/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2705}\u{274C}]/u, '絵文字'],
  [/(当社|弊社|TENERAMENTE)[^。\n]{0,40}(の実績では|で成功した|の事例では|お客様の店では|増えました|上がりました)/, '自社の実績のような書き方（ゴルフの実績は公開していない）'], ];
/* 本文で使ってよいタグ（よくある質問・囲みの注意書き・表の中の改行だけ）。ほかのタグ・閉じ忘れは、ページ全体を壊すので止める */
const TAG = /^<(\/?(details|summary|div|a|p|h4)|br ?\/?|details class="faq"|div class="(faq-a|callout|callout warn)"|a href="[^"]*"( target="_blank" rel="noopener")?)>$/;
/* 言葉の決まりは、1つの文ごとに見る。「」の中の例は除く。たずねる文・打ち消す文（〜ますか、とは限りません）は、言い切りではないので除く */
const BUN = t => String(t || '').replace(/「[^」]*」/g, '「」').split(/(?<=[。！？!?\n])/), UCHI = /ますか|ませんか|ですか|でしょうか|かどうか|とは限(り|ら)|わけでは(ありません|ない)|言い切れ(ません|ない|る(文書|根拠|物|もの|人|会社))|とは言え(ません|ない)|決めつけ|(約束|保証)(は)?(でき|しま)(せん|ない)|方法は?(ありません|ない)/, HITO = /と(言う|いう|書く|書いて|うたう)(業者|会社|店|人|とき|場合|ある)|のように書|のような書き方/;
const aru1 = (t, re, yoi) => { for (const x of BUN(t)) { if (yoi && yoi.test(x)) continue; const m = x.match(re); if (m) return [m[0], x]; } return null; };
/* 打ち消し・たずねる言い方は、当たった言葉のすぐ後ろ（16字まで）にあるときだけ除く。？で終わる文は、全部除く */
const aru2 = (t, re, yoi) => { const g = new RegExp(re.source, 'g'); for (const x of BUN(t)) { if (/[？?]\s*$/.test(x)) continue; for (const m of x.matchAll(g)) if (!yoi.test(x.slice(m.index, m.index + m[0].length + 16))) return [m[0], x]; } return null; };
/* 期限のある値引き（よその会社の見くらべ方の「初期費用が無料でも」はよい。自社の名前がある文では、よくない） */
const OKANE = '(制作費用?|初期費用|最初の費用|はじめの費用|作る費用|作るお金|作成費)[^。\\n「」]{0,14}?((?<![\\d０-９,，.])[0０]\\s*円|ゼロ|無料|タダ|なし|かかりません|かからない|いただきません|いただいて(い)?(ません|ない)|不要)', NEBIKI = '制作費の値引き（期限のある話は記事に書かない）';
const NEBIKI_RE = [new RegExp(OKANE + '(?!でも|ことも|の(会社|所|ところ|店|月額|契約|プラン|場合|話)|と(書|いう|ある|言)|かどうか|なら|会社|サービス|所|店|場合)'), new RegExp('(当社|弊社|TENERAMENTE)[^。\\n「」]{0,30}?' + OKANE), /(?<![\d０-９,，.])[0０]\s*円で(作|制作|始め)/, /(当社|弊社|TENERAMENTE)[^。\n「」]{0,16}?(すべて|全部|全額)負担|(制作費|初期費用|初期の費用)[^。\n「」]{0,8}?(サービスし|負担し|いただかず)|(はじめ|最初|初め)に(払う|かかる|いただく)[^。\n「」]{0,10}?(?<![\d,，.])[0０]\s*円(?!でも|の|と(書|いう|ある|言)|かどうか|なら)/, new RegExp(OKANE + '(でも|なら)[^。\\n「」]{0,12}?(当社|弊社|TENERAMENTE)')];
/* 成果の約束・実績のふり・推薦 */
const KINSHI = [
  [/(必ず|確実に|絶対に?|間違いなく)[^。\n「」]{0,16}?(上位|[1１一]位|(一番上|いちばん上)(?!に(置|書|載|出し|並|入れ|来|見せ))|増え|増やせ|集ま|選ばれ|売れ|埋ま(?!って)|入会し|成功|伸び)/, '成果の約束'],
  [/(検索|Google|グーグル|地図|マップ)[^。\n「」]{0,16}?([1１一]位|一番上|いちばん上)に(なり|なれ|出ます|出せ|出し|します|表示|載れ|載ります)/, '順位の約束'],
  [/(上位表示|上位に表示|上位に出)[^。\n「」]{0,4}?(でき|させ)ます|順位が[^。\n「」]{0,4}?上がります|(検索|Google|グーグル|地図|マップ)[^。\n「」]{0,16}?(上のほう|上の方|上位)(に|を)(出せます|出ます|出します|取れます|取ります|狙えます|載せます)/, '順位の約束'],
  [/(問い合わせ|申し込み|予約|来店|売上|売り上げ|集客|入会|会員|お客様)[^。\n「」]{0,8}?[\d０-９.]+\s*倍(近く)?に?(なり|増え)|元が取れます/, '成果の約束'],
  [/(お客様|ご依頼|制作した|手がけた)[^。\n「」]{0,14}?(から|の)[^。\n「」]{0,16}?(喜ばれて|喜ばれました|喜びの声|好評)|[\d０-９]+\s*(件|社|店|サイト)(以上)?[^。\n「」]{0,8}?(作ってき|作ってい|制作してき|制作しま|手がけ|お手伝いしま)|(当社|弊社|TENERAMENTE)[^。\n]{0,24}ゴルフ(業界)?に(強い|詳しい|特化)|(当社|弊社|TENERAMENTE)の(お客様|取引先)(から|に)は|[（(][1-9]0代[・、][^）)]{1,16}[）)]/, '実績・お客様の声のような書き方（ゴルフの実績は公開していない）'],
  [/上位に?表示(され|でき)(ます|るように|やすく)|(検索|Google|グーグル|地図|マップ)[^。\n「」]{0,10}?上に出(る|ます)(ように|よう|。|$)|順位[がはも][^。\n「」]{0,6}?(上が(り|る)|伸び)/, '順位の約束'],
  [/(売上|売り上げ|予約|申し込み|問い合わせ|会員|集客)[がはも](大きく|必ず)?伸び(ます|る。)|(お客様|人|会員|生徒さん)[がも](自然に)?集まります/, '成果の約束'],
  [/(当社|弊社|TENERAMENTE|私たち)[^。\n「」]{0,16}?(手がけた|ご依頼いただいた|担当した|作った)(?![^。\n「」]{0,10}見本)[^。\n「」]{0,20}?(では|でも|店|場|教室)|(何件も|数多く|たくさん|多くの)[^。\n「」]{0,16}?(作ってきました|支えてきました|手がけてきました)|(支配人|店長|オーナー|経営者|院長|コーチ)(は|が|の方は)、?「[^」]*」と(話|言|おっしゃ)(し|い|)?(ます|っています|ました)|[A-ZＡ-Ｚ](さん|様|店)では|(お客様|ご依頼)[^。\n]{0,24}?(喜ばれて|喜ばれました|好評)/, '実績・お客様の声のような書き方（ゴルフの実績は公開していない）'],
  [/(プロゴルファー|ツアープロ|有名な?[^。\n「」]{0,6}|芸能人)[^。\n「」]{0,16}?も[^。\n「」]{0,8}?(使って|愛用|通って|おすすめ)/, '推薦のような書き方']
];
/* 出典のリンクがある段落では、見ない決まり */
const ICHIBAN = /(地域|県内|市内|業界|全国|日本)で、?(いちばん|一番|最も|トップ)(?!近)/;
const HORITSU = /(許可|届出|届け出|免許|資格)(は|が|も)?(要りません|要らない|いりません|不要|必要ありません|必要ない)(?!場合)|(許可|届出|届け出)(なし|無し)で(も)?[^。\n]{0,6}?(始められ|開けられ|営業でき|でき)(ます|る)|違法(です|になりません|ではありません)|(法|条例|規制|許可|届出|届け出)の対象(に|で)?は?(なりません|ならない|ありません|外)(?!場合)|(法|条例|規制|許可|届出|届け出)[^。\n「」]{0,14}?(に|には)は?当たりません|義務(では|は)(ありません|ない)(?!場合)|税[^。\n「」]{0,20}?かかりません|法律で[^。\n「」]{0,16}?(よい|いい)こと|(著作権|法律)[^。\n「」]{0,8}?(心配|問題)(は|も)?(ありません|ない)/;
/* 数字と、使ってよい事実の一覧とのつき合わせ（見つけたら読み直す目安。計算した例なら「例」と書く） */
const SUJI = /[\d０-９][\d０-９,.，．]*\s*(?:[％%]|割(?!引)|倍|万(?:人|か所|円|件|社)|億|千(?:人|か所|円|件|社|店)|(?<=\d\d)(?:か所|カ所|ヶ所)|(?<=\d\d\d)\s*(?:店|人|件|社|教室|コース)|人に[\d０-９一二三]人)|[一二三四五六七八九十百千]+[百千万億](?:人|か所|円|件|社|店)|[一二三四五六七八九]割|半数以上|20\d\d年\d{1,2}月から/g, JIJITSU = (f => fs.existsSync(f) ? rd(f).replace(/[,，]/g, '') : '')(path.join(ROOT, 'docs/golf-blog-jijitsu.md'));
const IIKIRI = [[/必ず(1|１|一)位|上位表示を?(保証|約束|実現)|順位を(保証|約束)し(ます|ている)|No\.?\s?1|ナンバーワン|日本一|業界初|業界最|最安値|絶対に(増え|売れ|集ま|成功)/, '言い切り（順位・一番・絶対）']];
/* 根拠の無い言い切り。出典のリンクがある段落と、「」の中の例は除く（2027-01-02 の点検で、いちばん多かった直し） */
const KONKYO = /(?<!でも)多くの(店|人|教室|ゴルフ場|練習場|会社|スクール|お客様)(?!に|から|[がを]一度に)|多くの(店|人|お客様)に(選ばれ|使われ|支持|愛され|喜ばれ)|(人|お客様|方|店|幹事|プロ)の多くは|ほとんどの(店|人|教室|ゴルフ場|練習場|会社)|たいてい|二度と来|もう来ません|実際には?逆|(申し込み|予約|会員|問い合わせ|来店|売上|お客様|人)(の?数)?[がもは](ぐっと|どんどん)?増え(ます|る。|る、(?!と))/;
const KONKYO2 = /(ゴルフ場|教室|練習場|スクール|会社|施設|生徒さん|会員|コース|工房)の多くは|大半(の|が|は)|(?<!でも)多くの(方|生徒さん|プロ|コース|施設|工房|幹事)(?!に)|ほとんどの(お客様|スクール|施設|コース|工房|プロ)|(申し込み|予約|会員|問い合わせ|来店|体験|新規|紹介|人)(の?数)?[がはも]、?(ぐっと|ぐんと|どんどん)?増え(ました|てい?きます|ていきます)|(どんどん|ぐんぐん)(増え|集ま)|(電話|問い合わせ|キャンセル|手間)(が|も|は)(ぐっと|ぐんと)?減(ります|っていきます)|(売上|売り上げ|単価)[がも]上がります|(人|お客様|予約|機会)を(逃|取りこぼ)し(ています|てしまいます|ます)|嫌われます|損をしています|失っています|失います|(会員|人|お客様|申し込み)が集まります|みんな、/;
/* 当社のすることを「〜ています」と書くと、ゴルフでもう実績があるように読める。見本と、ゴルフ以外のアプリの話はよい */
const JISSEKI = /(当社|弊社|TENERAMENTE)(は|が|で[はも])[^。\n]{0,80}?(作って|組み立てて|作り分けて|手がけて|支えて|制作して|お手伝いして)(います|おります|きました|まいりました)/;
/* まだ出ていない記事を、もう読めるように案内していないか（その記事が出る日までは、リンクではなく、ただの文字で出る） */
const ANNAI = /まとめました|まとめてあります|まとめています|書きました|書いてあります|書いています|載せています|扱っています|\)(へ|をどうぞ)|紹介しました|紹介しています|説明しました|説明しています|ご覧ください|を(読|見)てください|で(読め|わかり|分かり)ます/;
const TSUYO = /((自分|ご自身|お客様|店側|お店|自社|社内|店長|スタッフ)(の側)?で|(管理画面|スマホ|スマートフォン|専用の画面)(で|から))[^。\n「」]{0,16}?(更新|編集|書き換え|差し替え|直せ|直す|変えられ|変更)(でき|られ|可能|ます)?|(お客様|店側|お店|自社)(の側)?から[^。\n「」]{0,5}?(更新|編集|書き換え|差し替え|直せ|変えられ|変更)(でき|られ|可能)|(お店|店|お客様|スタッフ|店長)(の人|の方|の側|さん)?[がは][^。\n「」]{0,16}?(更新|編集|書き換え|差し替え|入れ替え|直せ|変えられ|変更)(でき|られ)?(ます|る。)/, TSUYO_YOI = /Google|グーグル|地図|Instagram|インスタ|直せない|分けて|(当社|TENERAMENTE)が直|(付|つ)きません|(付|つ)いていません|ありません|できません|含みません|入りません|お知らせください/;
const ROBO = /様々な|さまざまな|幅広い|最適な|寄り添|魅力的|重要なのは|と言えるでしょう|ではないでしょうか|することが可能です|させていただ/g;
const TOUKEI = /\d[\d,.]*\s*[％%]|\d[\d,.]*万(人|か所|円)|\d[\d,.]*億|\d{1,3}(,\d{3})+\s*(か所|人|社|件)/;

const kasanari = new Map(); const sh = t => { const s = new Set(), x = moji(t); for (let i = 0; i + 14 <= x.length; i++) s.add(x.slice(i, i + 14)); return s; };
ALL.forEach(p => kasanari.set(p.slug, sh(p.md)));
/* 大文字と小文字のちがいまで見る（Windows では開けて、GitHub では開けない住所を見つける） */
const aru = q => { try { return fs.readdirSync(path.dirname(q)).includes(path.basename(q)); } catch (e) { return false; } }, narabe = k => String(k || '').split(/\s+/).sort().join(' ');
/* 同じ写真を2つの記事で使っていないか・途中で切れていないか */
const IMG = new Map(); FILES.forEach(f => { const s = f.slice(0, -3), w = path.join(B, `img/${s}.webp`); if (fs.existsSync(w)) { const h = crypto.createHash('md5').update(fs.readFileSync(w)).digest('hex'); IMG.set(h, (IMG.get(h) || []).concat(s)); } });
const kowareta = f => { const b = fs.readFileSync(f), n = b.length; if (n < 4000) return '小さすぎる'; if (/\.webp$/.test(f)) return b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP' ? '写真の形ではない' : b.readUInt32LE(4) + 8 > n ? '途中で切れている' : ''; return b[0] !== 0xff || b[1] !== 0xd8 ? '写真の形ではない' : b[n - 2] !== 0xff || b[n - 1] !== 0xd9 ? '途中で切れている' : ''; };
const QS = new Map(); ALL.forEach(p => [...p.md.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].forEach(m => { const q = m[1].trim(); QS.set(q, (QS.get(q) || []).concat(p.slug)); }));

ALL.filter(p => !only.length || only.includes(p.slug)).forEach(p => {
  const s = p.slug, hani = (n, v, a, b) => { const k = len(v); if (k < a || k > b) F(s, `${n}が${k}字（${a}〜${b}字）`); };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) F(s, 'ファイルの名前は、半角の小文字・数字・ハイフンだけ');
  ['title', 'seoTitle', 'date', 'category', 'keyword', 'kw_id', 'excerpt', 'answer', 'dake', 'alt'].forEach(k => { if (!p[k]) F(s, `META の ${k} が無い`); });
  if (!(p.category in CAT)) F(s, 'category が違う'); const hd = new Date(p.date || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || '') || isNaN(hd) || hd.toISOString().slice(0, 10) !== p.date) F(s, 'date が、カレンダーに無い日か、形が違う'); else if (hd - Date.parse(jst) > 40 * 864e5) F(s, `公開する日が40日より先（${p.date}）。年や月の書きまちがいでないか`);
  if (p.focus && !/^\d{1,3}% \d{1,3}%$/.test(p.focus)) F(s, 'focus は「50% 50%」の形'); [['題名', p.title], ['検索用の題名', p.seoTitle], ['要約', p.excerpt], ['先の答え', p.answer], ['写真の説明', p.alt], ...(p.points || []).map(x => ['要点', x])].forEach(([n, v]) => { const m = String(v || '').match(/\*\*|\]\(|`|<\/?[a-z]/i); if (m) F(s, `${n}に、文の記号「${m[0]}」が入っている（そのまま画面に出る）`); });
  hani('題名', p.title, 14, 36); hani('検索用の題名', p.seoTitle, 24, 42); hani('要約', p.excerpt, 70, 125); hani('先の答え', p.answer, 100, 220); hani('写真の説明', p.alt, 12, 90); hani('その記事にしか無い物', p.dake, 15, 120);
  if (!Array.isArray(p.points) || p.points.length !== 3) F(s, '要点は3つ'); else p.points.forEach(x => hani('要点', x, 14, 50));
  if (!Array.isArray(p.tags) || p.tags.length < 3 || p.tags.length > 7) F(s, 'tags は3〜7個'); if (!Array.isArray(p.related) || p.related.length < 2) F(s, 'related は2つ以上');
  (p.related || []).forEach(r => { if (!KNOWN.has(r)) F(s, `related の ${r} は、原稿が無い`); if (r === s) F(s, 'related に自分が入っている'); });
  String(p.keyword || '').split(/\s+/).forEach(k => { if (!(p.title + p.seoTitle).includes(k)) F(s, `狙う言葉「${k}」が題名に無い`); if (!p.md.includes(k)) F(s, `狙う言葉「${k}」が本文に無い`); });
  ALL.forEach(q => { if (q.slug === s) return; if (q.title === p.title || q.seoTitle === p.seoTitle) F(s, `題名が ${q.slug} と同じ`); if (narabe(q.keyword) === narabe(p.keyword)) F(s, `狙う言葉が ${q.slug} と同じ`); if (q.kw_id === p.kw_id) F(s, `台帳の番号が ${q.slug} と同じ`); if (q.date === p.date && p.date > HAJIME) F(s, `公開する日が ${q.slug} と同じ（1日1本）`); });
  if (Q) { const it = Q.find(i => i.id === p.kw_id); if (!it) F(s, `台帳に ${p.kw_id} が無い`); else { if (it.slug && it.slug !== s) F(s, `台帳の ${p.kw_id} は ${it.slug} で使っている`); if (it.keyword !== p.keyword) F(s, `狙う言葉が台帳と違う（台帳は「${it.keyword}」）`); } }

  /* 本文の形 */
  const md = p.md, n = len(moji(md)), h2 = [...md.matchAll(/^## (.+)$/gm)].map(m => m[1].trim()), q = [...md.matchAll(/<details class="faq"><summary>([\s\S]*?)<\/summary>\s*<div class="faq-a">([\s\S]*?)<\/div>\s*<\/details>/g)];
  if (n < 3000 || n > 7000) F(s, `本文が${n}字（3,000〜7,000字）`); if (h2.length < 8 || h2.length > 13) F(s, `大見出しが${h2.length}本（8〜13本）`); if (/^# /m.test(md)) F(s, '本文に # の見出しは使わない');
  if (h2[h2.length - 1] !== 'まとめ' || h2[h2.length - 2] !== 'よくある質問') F(s, '最後の2つの大見出しは「よくある質問」「まとめ」'); if (new Set(h2).size !== h2.length) F(s, '同じ大見出しが2つある'); h2.forEach(x => { if (len(x) > 34) F(s, `大見出しが長い（${len(x)}字）「${x}」`); });
  if (!/^\|[-| :]+\|$/m.test(md)) F(s, '表が無い'); if ((md.match(/^- \[ \] /gm) || []).length < 5) F(s, '確かめる一覧（- [ ]）が5つ未満'); if (q.length < 3 || q.length > 6) F(s, `よくある質問が${q.length}問（3〜6問。形も確かめる）`); if ((md.match(/<details/g) || []).length !== q.length) F(s, 'よくある質問の形が崩れている');
  q.forEach(m => { const a = len(moji(m[2])); if (a < 30 || a > 260) F(s, `質問「${m[1].slice(0, 16)}…」の答えが${a}字（30〜260字）`); const same = (QS.get(m[1].trim()) || []).filter(x => x !== s); if (same.length) F(s, `質問「${m[1]}」が ${same[0]} と同じ`); });
  if (!/^[^#|<-]/.test(md)) F(s, '書き出しは、見出しや表の前に文章で始める'); if (len(moji(md.split(/^## /m)[0])) < 90) F(s, '書き出しが短い（90字以上）');
  const html = marked.parse(md.replace(/<details[\s\S]*?<\/details>/g, x => x)); if (/\*\*/.test(html.replace(/<code>[\s\S]*?<\/code>/g, ''))) F(s, '太字の記号 ** が残る（「**…**」のように、かぎ括弧の内側に付ける）'); if (/<(p|li|td)>\s*<\/\1>/.test(html)) F(s, '空の段落がある');
  if (/<del>/.test(html)) F(s, '「~」で文字に線が引かれている（〇〜〇 と、全角で書く）');
  const tg = md.replace(/`[^`\n]*`/g, '').match(/<[\/a-zA-Z!][^>]*>?/g) || []; [...new Set(tg.filter(x => !TAG.test(x)))].slice(0, 4).forEach(x => F(s, '使わないタグ：' + x.slice(0, 40))); ['details', 'summary', 'div', 'a', 'p', 'h4'].forEach(t => { const o = tg.filter(x => new RegExp(`^<${t}[ >]`).test(x)).length, c = tg.filter(x => x === `</${t}>`).length; if (o !== c) F(s, `<${t}> の、開きと閉じの数が違う（${o} と ${c}）`); });
  const kazu = l => l.trim().replace(/\\\|/g, '').replace(/^\||\|$/g, '').split('|').length; let hyo = []; md.split('\n').concat('').forEach(l => { if (/^\s*\|/.test(l)) return hyo.push(l); if (!hyo.length) return; if (hyo.length < 3 || !/^\s*\|[-| :]+\|\s*$/.test(hyo[1])) F(s, `表の形が崩れている（途中の空の行・区切りの行を見る）：「${hyo[0].slice(0, 30)}」`); else { const n0 = kazu(hyo[0]), z = hyo.find(x => kazu(x) !== n0); if (z) F(s, `表の列の数が合わない（見出しは${n0}列）：「${z.slice(0, 36)}」`); } hyo = []; });
  q.forEach(m => { const k = m[2].match(/(^|\n)\s*(- |\d+\. |#+ )|\]\(|`/); if (k) F(s, `質問「${m[1].slice(0, 16)}…」の答えの中では、文の記号は使えない（リンクは <a href> で書く）：「${k[0].trim()}」`); });
  const B2 = (md.match(/\*\*[^*\n]+\*\*/g) || []); if (B2.length > 16) W(s, `太字が${B2.length}か所（多いと、どこも目立たない）`); B2.forEach(x => { if (len(x) > 44) W(s, `太字が長い「${x.slice(2, 22)}…」`); });

  /* 言葉 */
  const all = [p.title, p.seoTitle, p.excerpt, p.answer, ...(p.points || []), md].join('\n');
  DAME.forEach(([re, n]) => { const m = all.match(re); if (m) F(s, `${n}：「${m[0].slice(0, 30)}」`); }); NEBIKI_RE.forEach(re => { const m = aru1(all, re); if (m) F(s, `${NEBIKI}：「${m[0]}」`); });
  { const m = [p.title, p.seoTitle, p.excerpt].join('\n').match(/専門家が教える|プロが教える/); if (m) K(s, `監修（付いていない）：「${m[0]}」`); }
  const UCHI3 = new RegExp(UCHI.source + '|' + HITO.source); IIKIRI.concat(KINSHI).forEach(([re, n]) => { const m = aru2(all, re, UCHI3); if (m) K(s, `${n}：「${m[0]}」`); });
  md.split(/\n\n+/).forEach(x => { if (!/当社|弊社|TENERAMENTE/.test(x)) return; const m = aru1(x, TSUYO, TSUYO_YOI); if (m) K(s, `当社のホームページを「自分で直せる」と読める：「${m[1].trim().slice(0, 40)}…」`); });
  BUN(md).forEach(x => [...x.matchAll(/\]\(([a-z0-9-]+)\.html\)|<a href="([a-z0-9-]+)\.html"/g)].forEach(m => { const k = m[1] || m[2], a = x.match(ANNAI); if (a && HI.get(k) > p.date) K(s, `まだ出ていない記事（${k}・公開は ${HI.get(k)}）を「${a[0]}」と案内している。「別の記事で扱います」のように書く`); }));
  const robo = md.match(ROBO) || []; if (robo.length > 2) W(s, `AIらしい言い回しが${robo.length}か所：${[...new Set(robo)].join('・')}`); const ji = (md.match(/TENERAMENTE|当社|弊社/g) || []).length; if (ji > 6) W(s, `自社の名前が${ji}回（売り込みに見える）`);
  /* 統計らしい数字は、同じ大見出しの中に出典のリンクか「例」の断りが要る。リンクのある所で一度出した数字を、質問やまとめでもう一度言うのはよい。当社の料金の話は除く */
  const setsu = md.split(/(?=^## )/m), LK = /\]\(https?:|<a href="https?:/, TG = new RegExp(TOUKEI.source, 'g'), deta = new Set(setsu.filter(x => LK.test(x)).flatMap(x => x.match(TG) || []));
  setsu.forEach(x => { if (LK.test(x) || /例|たとえば|仮に|目安|とすると|としたら/.test(x)) return; x.split(/\n\n+/).forEach(y => (y.match(TG) || []).forEach(m => { if (!deta.has(m) && !(/円$/.test(m) && /TENERAMENTE|当社/.test(y))) K(s, `数字「${m}」に、出典のリンクも「例」の断りも無い：${(x.match(/^## (.+)/) || [, 'はじめ'])[1]}`); })); });
  const IIKATA = [], UCHI2 = new RegExp(UCHI.source + '|かもしれ');
  [p.excerpt, p.answer, ...(p.points || []), ...md.split(/\n\n+|\n(?=\||- |<details)/)].forEach(x => {
    if (LK.test(x)) return; const mi = m => m[1].replace(/\s+/g, ' ').trim().slice(0, 46); let m;
    if (m = aru2(x, KONKYO, UCHI2)) K(s, `根拠の無い言い切り「${m[0]}」（出典が無いなら「〜の人もいます」「〜しやすくなります」に）：「${mi(m)}…」`); else if (m = aru2(x, KONKYO2, UCHI2)) IIKATA.push(`「${m[0]}」`);
    if (m = aru2(x, /[\d０-９]+\s*(人|件|割|倍)[^。\n「」]{0,6}?(増えた|増えました|になりました)/, UCHI)) K(s, `成果の数字「${m[0]}」には、出典のリンクが要る：「${mi(m)}…」`);
    if (m = aru2(x, HORITSU, UCHI)) K(s, `法律や許可の言い切り「${m[0]}」には、出典のリンクが要る：「${mi(m)}…」`);
    if (m = aru2(x, ICHIBAN, new RegExp(UCHI.source + '|なら、'))) K(s, `一番の言い切り「${m[0]}」には、出典のリンクが要る：「${mi(m)}…」`);
  });
  if (IIKATA.length) W(s, `言い切りに読める所（根拠が無ければ「〜ことがあります」「〜しやすくなります」に）：${[...new Set(IIKATA)].slice(0, 6).join('・')}`);
  const sj = []; md.split(/\n\n+/).forEach(y => { if (/^\|/.test(y) || LK.test(y) || /例(え|で|：|:|です|は|の|）|\)|、)|たとえば|仮に|目安|とすると|としたら|架空/.test(y)) return; (y.match(SUJI) || []).forEach(v => { if (!JIJITSU.includes(v.replace(/[,，\s]/g, '').replace('％', '%'))) sj.push(v.trim()); }); }); if (sj.length) W(s, `事実の一覧に無い数字（計算した例なら「例」と書く。無い事実なら消す）：${[...new Set(sj)].slice(0, 6).join('・')}`);
  { const m = aru1(md, JISSEKI, /見本|^(?!.*ホームページ).*(アプリ|システム)/); if (m) K(s, `当社のすることは「作ります」と書く（「〜ています」は、もう実績があるように読める）：「${m[0].slice(-24)}」`); }
  /* 会社の名前が前の文にあって、次の文で「〜を作っています・お手伝いしてきました」と言う段落 */
  md.split(/\n\n+/).forEach(x => { if (!/当社|弊社|TENERAMENTE/.test(x)) return; const m = aru1(x, /(ホームページ|サイト|HP)[^。\n]{0,30}?(作って|組み立てて|手がけて|支えて|制作して|お手伝いして)(います|おります|きました|まいりました)/, /見本|(当社|弊社|TENERAMENTE)(は|が|で[はも])/); if (m) K(s, `当社のすることは「作ります」と書く（もう実績があるように読める）：「${m[1].trim().slice(0, 40)}…」`); });
  const ic = (md.match(/いちばん/g) || []).length; if (ic > 4) W(s, `「いちばん」が${ic}回（4回くらいまで）`);
  const bun = moji(md.replace(/<details[\s\S]*?<\/details>/g, '').replace(/^[#|-].*$/gm, '')).split(/。/).filter(x => len(x) > 95); if (bun.length > 3) W(s, `長い文が${bun.length}個（95字より長い）。いちばん長いのは「${bun.sort((a, b) => len(b) - len(a))[0].slice(0, 30)}…」`);

  /* リンクと出典 */
  const L = [...md.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map(m => [m[1], m[2]]).concat([...md.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => [m[2], m[1]])), src = p.sources || [];
  L.forEach(([t, u]) => { if (/^https?:/.test(u)) { if (!src.some(x => x.url === u)) F(s, `本文のリンクが出典に無い：${u}`); if (/^(こちら|ここ|リンク)$/.test(t)) F(s, 'リンクの文字が「こちら」'); if (/^https?:\/\/(www\.)?teneramente\.jp/.test(u)) F(s, `自分のサイトへのリンクは「../」か「<slug>.html」で書く：${u}`); return; } if (u === '#soudan' || u === '../') return; const a = u.split('#')[0], k = (a.match(/^([a-z0-9-]+)\.html$/) || [])[1]; if (k) { if (!KNOWN.has(k)) F(s, `リンク先の記事が無い：${u}`); return; } const z = path.join(B, a.endsWith('/') ? a + 'index.html' : a), h = u.split('#')[1]; if (!a.startsWith('../') || !aru(z)) F(s, `リンク先が無い（大文字と小文字も見る）：${u}`); else if (h && !rd(z).includes(`id="${h}"`)) F(s, `リンク先のページに、その場所が無い：${u}`); });
  const hada = md.replace(/\]\([^)]*\)/g, ']').replace(/<a [^>]*>/g, '').match(/https?:\/\/\S{0,30}|www\.\S{0,30}/); if (hada) F(s, `住所がそのまま書いてある：${hada[0]}`);
  if (!L.some(x => x[1] === '#soudan')) F(s, '［下の欄］（#soudan）への案内が無い'); if (!L.some(x => /^\.\.\/([a-z]+\.html)?(#.*)?$/.test(x[1]))) F(s, '業態のページへの案内が無い'); const ko = L.filter(x => x[1] === '#soudan' || /^\.\.\//.test(x[1])).length; if (ko > 6) W(s, `自社のページへのリンクが${ko}個`);
  src.forEach(x => { if (!x.name || !/^https:\/\//.test(x.url || '') || !/^\d{4}-\d{2}-\d{2}$/.test(x.date || '')) F(s, `出典の形が違う：${x.name || x.url}`); });

  /* ほかの記事との重なり */
  const me = kasanari.get(s); let max = [0, '']; kasanari.forEach((o, k) => { if (k === s) return; let c = 0; me.forEach(x => { if (o.has(x)) c++; }); const r = c / Math.min(me.size, o.size); if (r > max[0]) max = [r, k]; }); if (max[0] > .1) F(s, `${max[1]} と、同じ文が${Math.round(max[0] * 100)}%（10%まで）`); else if (max[0] > .06) W(s, `${max[1]} と、同じ文が${Math.round(max[0] * 100)}%`);

  /* 書体・写真 */
  const fj = path.join(B, `fonts/${s}.json`); if (!fs.existsSync(fj)) F(s, '題名の書体が無い（python -X utf8 scripts/golf-blog-sozai.py moji ' + s + '）'); else {
    const has = range(JSON.parse(rd(fj)).range), t = [p.title, p.answer, ...h2, ...[...md.matchAll(/^### (.+)$/gm)].map(m => m[1]), ...q.map(m => m[1])].join('').replace(/<[^>]+>|\*\*|`/g, ''), tari = [...new Set(t)].filter(c => !/\s/.test(c) && c.codePointAt(0) > 32 && !BASE.has(c.codePointAt(0)) && !has.has(c.codePointAt(0))); if (tari.length) F(s, `見出しの字が書体に無い：${tari.join('')}（moji ${s} を動かす）`);
  }
  const im = ['.webp', '-800.webp', '-og.jpg'].filter(x => !fs.existsSync(path.join(B, 'img', s + x))); if (im.length === 3) { const y = ['.webp', '-800.webp', '-og.jpg'].filter(x => !fs.existsSync(path.join(B, `img/yobi-${p.category}${x}`))); y.length ? F(s, '写真も、予備の写真も無い') : W(s, '写真がまだ（業態の予備の写真で出る）'); } else if (im.length) F(s, `写真の大きさが足りない：${im.join(' ')}`); else { ['.webp', '-800.webp', '-og.jpg'].forEach(x => { const k = kowareta(path.join(B, 'img', s + x)); if (k) F(s, `写真 ${s + x} が${k}`); }); IMG.forEach(v => { if (v.length > 1 && v.includes(s)) F(s, `写真が ${v.filter(x => x !== s).join('、')} と同じ`); }); }
});

/* 書き出したページ。画面に見える文字に、記号や印がそのまま残っていないかも見る */
const mieru = s => s.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|svg|head|code)[ >][\s\S]*?<\/\1>/g, '').replace(/<(p|li|td|th|tr|h[1-6]|div|section|summary|details|br)\b[^>]*>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const KIGO = [[/\*\*/, '太字の記号'], [/\]\((https?:|#|\.\.?\/|[a-z0-9-]+\.html)/, 'リンクの記号'], [/^\s*\|.*\|\s*$/m, '表の記号'], [/^\s*(-|\d+\.)\s*\[[ x]\]\s/m, '一覧の記号'], [/^\s*#{1,6}\s/m, '見出しの記号'], [/^(<{7}|={7}|>{7})/m, '取り込みのぶつかりの印'], [/\uFFFD/, '文字化けの印'], [/<\/?[a-z]+[ >]/, 'タグ']];
const CAMP = (f => fs.existsSync(f) ? (rd(f).match(/var CAMP = '([^']*)'/) || [])[1] : undefined)(path.join(ROOT, 'assets/hp.js'));
const html = fs.existsSync(B) ? fs.readdirSync(B).filter(f => f.endsWith('.html')) : [];
if (!only.length) {
  const KO = ['index.html', 'lesson.html', 'indoor.html', 'simulation.html', 'course.html', 'range.html', 'hiyou.html', 'renewal.html'].map(f => [f, path.join(G, f), SITE + (f === 'index.html' ? '' : f)]), KI = html.map(f => ['blog/' + f, path.join(B, f), SITE + 'blog/' + (f === 'index.html' ? '' : f)]), T = new Map(), D = new Map();
  KO.concat(KI).forEach(([n, f, u]) => {
    if (!fs.existsSync(f)) return F(n, 'ページが無い'); const s = rd(f), g = re => (s.match(re) || [])[1];
    if ((s.match(/<h1[ >]/g) || []).length !== 1) F(n, 'h1 が1つでない'); if (g(/<link rel="canonical" href="([^"]+)"/) !== u) F(n, '正しい住所（canonical）が違う'); if (/undefined|\[object |NaN/.test(s.replace(/<script[\s\S]*?<\/script>/g, ''))) F(n, '書き出しの失敗の印がある'); if (/noindex/.test(s)) F(n, '検索に出さない設定が付いている'); if (CAMP !== undefined && ([...s.replace(/<span class="nb">([^<]*)<\/span>/g, '$1').matchAll(/<(?:strong|span) data-camp(?:="([^"]*)")?>([^<]*)</g)].some(m => m[2] !== (CAMP || m[1] || '')) || (!CAMP && /data-camp-dake>/.test(s)))) K(n, 'キャンペーンの文が assets/hp.js の CAMP と違う（node scripts/build-golf-blog.js でそろう）'); if (/^(<{7} |>{7} )/m.test(s)) F(n, '取り込みのぶつかりの印がある'); const mj = mieru(s); KIGO.forEach(([re, k]) => { const m = mj.match(re); if (m) F(n, `${k}が、そのまま画面に出ている：「${mj.slice(Math.max(0, m.index - 12), m.index + 26).replace(/\s+/g, ' ')}」`); });
    const t = g(/<title>([^<]+)</), d = g(/<meta name="description" content="([^"]+)"/); if (!t || !d) F(n, '題名か説明が無い'); if (T.has(t)) F(n, `題名が ${T.get(t)} と同じ`); if (D.has(d)) F(n, `説明が ${D.get(d)} と同じ`); T.set(t, n); D.set(d, n);
    [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].forEach(m => { try { const j = JSON.parse(m[1]), fq = (j['@graph'] || [j]).find(x => x['@type'] === 'FAQPage'); if (fq) fq.mainEntity.forEach(q => { if (!s.replace(/<wbr \/>|<span class="nb">|<\/span>/g, '').includes(q.name.replace(/&/g, '&amp;'))) F(n, `構造化データの質問が画面に無い：${q.name}`); }); } catch (e) { F(n, '構造化データが読めない：' + e.message); } });
    const ids = new Set([...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])), dir = path.dirname(f);
    [...s.replace(/<!--[\s\S]*?-->/g, '').matchAll(/\s(?:href|src|data-v)="([^"]+)"/g)].map(m => m[1]).forEach(a => { if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(a)) return; const [x, h] = a.split('#'), y = x.split('?')[0]; if (!y) { if (h && h !== 'top' && !ids.has(h)) F(n, `ページの中の行き先が無い：${a}`); return; } const z = path.join(dir, y); if (!fs.existsSync(z) || (fs.statSync(z).isDirectory() && !fs.existsSync(path.join(z, 'index.html')))) F(n, `リンク切れ：${a}`); });
    [...s.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').matchAll(/<img (?![^>]*\balt=)[^>]*>/g)].forEach(() => F(n, '説明（alt）の無い画像がある'));
  });
  const sm = rd(path.join(G, 'sitemap.xml')), ix = fs.existsSync(path.join(B, 'index.html')) ? rd(path.join(B, 'index.html')) : ''; KO.concat(KI).forEach(([n, , u]) => { if (!sm.includes(`<loc>${u}</loc>`)) F(n, '検索向けの地図（golf-hp/sitemap.xml）に無い'); });
  html.filter(f => f !== 'index.html').forEach(f => { const s = f.slice(0, -5), p = ALL.find(x => x.slug === s); if (!p) return F('blog/' + f, '原稿の無いページ'); if (!ix.includes(`href="${f}"`)) F('blog/' + f, '一覧に無い'); if (p.date > jst) (KYOU ? F : W)('blog/' + f, `公開は ${p.date}。手元で先に見るための書き出しなら、最後に --until を付けずに書き出し直す`); });
  const mada = FILES.map(hiduke).filter(d => d > jst).sort(); console.log(`${KYOU ? '今日までの' : ''}原稿${ALL.length}本・ページ${html.length - 1}本・在庫${mada.length}本${mada.length ? `（${mada[0]}〜${mada[mada.length - 1]}）` : ''}`);
}
console.log(ng ? `不合格：直す所 ${ng}、目安 ${warn}` : `合格（目安 ${warn}）`); process.exit(ng ? 1 : 0);
