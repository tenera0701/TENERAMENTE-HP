#!/usr/bin/env node
/* ゴルフのブログ（golf-hp/blog/）を書き出す（2027-01-02）
 * 使い方: node scripts/build-golf-blog.js [--until=YYYY-MM-DD] [--kyou]
 *   原稿  : golf-hp/posts/<slug>.md（先頭に <!--META {…} META-->）。META の date が「公開する日」
 *           日本時間の今日までの物だけをページにする。先の日付の原稿は「在庫」で、その日の朝に .github/workflows/golf-blog.yml が出す
 *   出す物: golf-hp/blog/<slug>.html・golf-hp/blog/index.html・golf-hp/blog/feed.xml・golf-hp/sitemap.xml
 *           golf-hp/ の各ページの <!--KIJI 名前-->〜<!--/KIJI--> の中（新しい記事の欄）と、data-camp の中（キャンペーンの文。正は assets/hp.js の CAMP）
 *   --until: 手元で在庫まで見たいときだけ。見終わったら、付けずにもう一度動かす
 *   --kyou : 朝の公開用。先の日付の原稿が読めなくても飛ばして、今日までの記事は出す（読めないことは、公開のあとの点検が知らせる）
 * 書き方の決まりは docs/golf-blog.md、点検は scripts/check-golf-blog.js
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), G = path.join(ROOT, 'golf-hp'), B = path.join(G, 'blog'), P = path.join(G, 'posts');
const SITE = 'https://teneramente.jp/golf-hp/', { marked } = require('./vendor/marked.min.js');
marked.setOptions({ gfm: true, breaks: false });

/* 業態の分け方。page＝くわしい作り方のページ、demo＝さわれる見本 */
const CATS = {
  indoor: { n: 'インドアゴルフ', page: 'indoor.html', demo: 'golf-sim', gy: 'インドアゴルフ' },
  sim: { n: 'シミュレーションゴルフ', page: 'simulation.html', demo: 'golf-sim', gy: 'シミュレーションゴルフ' },
  lesson: { n: 'レッスン・スクール', page: 'lesson.html', demo: 'golf-lesson', gy: 'ゴルフレッスン・スクール' },
  course: { n: 'ゴルフ場', page: 'course.html', demo: 'golf-course', gy: 'ゴルフ場' },
  range: { n: '練習場・工房', page: 'range.html', demo: 'golf-range', gy: '練習場・工房・ショップ' },
  web: { n: 'ゴルフ全般', page: 'hiyou.html', demo: '', gy: '' }
};
const DEMO = {   /* p＝記事の途中の案内で、絵のどちらの端を残すか（題名が切れないほう） */
  'golf-sim': { n: '25時ゴルフ', k: 'シミュレーションゴルフの見本（架空のお店）', t: '下へ送ると、夕方五時から朝五時へ。色も人も時計も変わり、来たい時刻の料金までその場で出ます。', b: '#2a1a92', p: '0 50%', c: '#fff' },
  'golf-lesson': { n: '一点ゴルフ', k: 'ゴルフレッスンの見本（架空の教室）', t: '見出しの赤い丸が動き出し、直す所を指していきます。教室の考え方が、読む前に伝わります。', b: '#dd2409', p: '0 50%', c: '#fff' },
  'golf-course': { n: '雲居の杜カントリー倶楽部', k: 'ゴルフ場の見本（架空のゴルフ場）', t: '立ちこめた霧が晴れて、コースが現れます。十八ホールの図は、番号を押すたびに形が変わります。', b: '#dfe6e1', p: '100% 50%', c: '#0d2017' },
  'golf-range': { n: 'ひので打球場', k: 'ゴルフ練習場の見本（架空の練習場）', t: '黄色い練習球が、日の出のように昇ります。券売機を押すと、選んだ数だけ球が落ちてきます。', b: '#ffd21a', p: '50% 50%', c: '#17120c' }
};
/* 検索向けの地図に載せる、記事以外のページ（直したら日付も直す） */
const KOTEI = [['', '2027-01-02'], ['lesson.html', '2027-01-02'], ['simulation.html', '2027-01-02'], ['indoor.html', '2027-01-02'], ['course.html', '2027-01-02'], ['range.html', '2027-01-02'], ['hiyou.html', '2027-01-02'], ['renewal.html', '2027-01-02']];

/* 数字と単位（「1万円」「36か月」「24時間」）を、行の途中で折らない。iPhone には言葉の切れ目で折る機能が無いので、文（p・dd・li・td・一覧の紹介文）の中だけ、ここで包む。
   見出し・質問・表の見出し（途中で折れない作り）と、ボタン・入力の部品・見本の絵の中は触らない（記事の確かめる一覧〔li.ck〕は包む）。何度動かしても同じ */
const KAZU = '[0-9０-９][0-9０-９,.]*(?:万|千|億)?(?:[0-9][0-9,]*)?(?:円|人|名|か月|か所|営業日|年度|年|月|日|時間|時|分|秒|回|つ|枚|行|本|通|週間|歳|%|％|ホール|ヤード|ページ|階|店|社|件|台|打席|打|球|組|番|項目|倍|割)(?:前|目|分|単位|間)?〜?', KZ1 = new RegExp(KAZU, 'g'), KZ0 = new RegExp(`<span class="nb">(${KAZU})</span>`, 'g'), nbh = h => h.replace(KZ0, '$1');
const nbw = h => {
  const st = []; let y = 0, n = 0;
  return nbh(h).match(/<!--[\s\S]*?-->|<(script|style|svg|form|noscript|button)[ >][\s\S]*?<\/\1>|<[^>]+>|[^<]+/g).map(x => {
    if (x[0] !== '<') return y && !n ? x.replace(KZ1, '<span class="nb">$&</span>') : x;
    const m = x.match(/^<(\/?)([a-z][a-z0-9]*)/); if (!m || /^(script|style|svg|form|noscript|button|img|br|wbr|hr|input|meta|link|source)$/.test(m[2]) || /\/>$/.test(x)) return x;
    if (m[1]) { const i = st.map(e => e.t).lastIndexOf(m[2]); if (i >= 0) st.splice(i).forEach(e => { y -= e.y; n -= e.n; }); return x; }
    const c = (x.match(/ class="([^"]*)"/) || [, ''])[1], e = { t: m[2], y: +(/^(p|dd|li|td)$/.test(m[2]) || /\bex\b/.test(c)), ck: /\bck\b/.test(c), n: +(/^(h[1-6]|th|dt|summary|b|output|time)$/.test(m[2]) || (m[2] === 'label' && !st.some(z => z.ck)) || /(^| )(k|hd3|bt|nb|nu|kd|pan|henkan|tw-hp|yd)( |$)/.test(c)) };
    st.push(e); y += e.y; n += e.n; return x;
  }).join('');
};

const jst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), arg = process.argv.find(a => a.startsWith('--until=')), UNTIL = arg ? arg.slice(8) : jst;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const hi = d => d.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1年$2月$3日');
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const rd = f => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
let kaeta = 0; function wr(f, s) { s = s.replace(/\r\n/g, '\n'); if (fs.existsSync(f) && rd(f) === s) return; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); kaeta++; }

/* 見出しを、言葉の途中で折らないための切れ目。単語に分け、助詞や語尾は前の言葉に付ける */
const SG = new Intl.Segmenter('ja', { granularity: 'word' });
// 長いひらがなの続きを途中で分けてよいか見るための、前の言葉にくっつく言葉
const TSUKU = /^(です|ます|でし|まし|ませ|せん|ない|なかっ|から|まで|より|など|だけ|しか|ほど|くらい|ぐらい|って|ても|でも|では|には|とは|へは|のは|のが|のに|ので|のも|たら|なら|れば|ながら|よう|という|として|られ|れる|られる|せる|させる|たい|たく|たり|てい|いる|いた|おく|くる|みる|かも|けど|けれど|さん|さま|ごと|もの|こと|ところ)/;
function kugiri(t) {
  const r = []; let prev = '';
  for (const { segment: w } of SG.segment(t)) {
    const last = r[r.length - 1], tuku = last !== undefined && (/^[ぁ-んー]+$/.test(w) || /^[、。，．！？!?）」』】〉》”’・…：:；;％%〜～\s)\]]/.test(w) || /[（「『【〈《“‘(\[]$/.test(last) || /[0-9０-９]$/.test(last) || (/^[0-9０-９]/.test(w) && /[第約一-龥々ァ-ヴー]$/.test(last)) || (/^[ァ-ヴー]+$/.test(w) && /^[ァ-ヴー]+$/.test(prev) && (prev + w).length <= 8) || (/^[一-龥々]$/.test(w) && /[一-龥々ァ-ヴー]$/.test(last)) || (/^[所月国店年]/.test(w) && /[何数0-9０-９]か$/.test(last)) || (/^[方所時日人前後中先間]$/.test(w) && /[ぁ-ん]$/.test(last) && last.length <= 6) || (/^[一-龥々]$/.test(last) && /^[一-龥々]/.test(w)));
    const nagai = tuku && /^[ぁ-ん]{2,}$/.test(w) && /[ぁ-ん]$/.test(last) && last.length >= 7 && !TSUKU.test(w);
    if (tuku && !nagai) r[r.length - 1] += w; else r.push(w); prev = w;
  }
  const o = []; for (const x of r) { if (o.length && (x.length === 1 || o[o.length - 1].length === 1)) o[o.length - 1] += x; else o.push(x); }
  return o;
}
if (process.argv[2] === '--kugiri') { console.log(JSON.stringify(kugiri(process.argv[3] || ''))); process.exit(0); }
const kz = h => h.split(/(<[^>]+>|&[a-z#0-9]+;)/).map(x => /^[<&]/.test(x) ? x : kugiri(x).map(y => /[%％][ぁ-ん]/.test(y) ? `<span class="nb">${y}</span>` : y.replace(/[」』）】][ぁ-ん][、。]?/g, '<span class="nb">$&</span>')).join('<wbr />')).join('');   // 「」を」の間でも折れないようにする

/* 共通の部品は golf-hp/index.html が正。ここでは読んで、階層だけ直す */
const IDX = rd(path.join(G, 'index.html'));
const pick = (re, n) => { const m = IDX.match(re); if (!m) throw new Error('golf-hp/index.html に「' + n + '」が見つからない'); return m[0]; };
const up = h => h.replace(/\b(href|src)="([^"]*)"/g, (m, a, u) => { if (/^(https?:|mailto:|tel:|data:)/.test(u)) return m; if (u[0] === '#') return `${a}="../${u === '#top' ? '' : u}"`; if (u.startsWith('blog/')) return `${a}="./${u.slice(5)}"`; if (u === './') return `${a}="../"`; if (u.startsWith('./')) return `${a}="../${u.slice(2)}"`; return `${a}="../${u}"`; });
const HEADER = up(pick(/<header class="gh">[\s\S]*?<\/header>/, 'ヘッダー')), FOOTER = up(pick(/<footer class="foot">[\s\S]*?<\/footer>/, 'フッター')), PIXEL = pick(/<!-- Meta Pixel Code -->[\s\S]*?<!-- End Meta Pixel Code -->/, '計測');
const ORG = { '@type': 'Organization', '@id': 'https://teneramente.jp/#org', name: '株式会社TENERAMENTE', url: 'https://teneramente.jp/', logo: { '@type': 'ImageObject', url: 'https://teneramente.jp/assets/img/favicon-512.png', width: 512, height: 512 } };

/* 原稿を読む */
const JST0 = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), KYOU = process.argv.includes('--kyou'), FILES = (fs.existsSync(P) ? fs.readdirSync(P) : []).filter(f => f.endsWith('.md'));
const yomu = f => {
  const raw = rd(path.join(P, f)), m = raw.match(/^<!--META\s*([\s\S]*?)\s*META-->/); if (!m) throw new Error(f + '：先頭の META が無い');
  let meta; try { meta = JSON.parse(m[1]); } catch (e) { throw new Error(f + '：META が読めない ' + e.message); }
  const slug = f.slice(0, -3); if (!CATS[meta.category]) throw new Error(f + '：category が違う ' + meta.category); if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '')) throw new Error(f + '：date が無い');
  return { ...meta, slug, md: raw.slice(m[0].length).trim() };
};
const ALL = FILES.map(f => { try { return yomu(f); } catch (e) { const d = (rd(path.join(P, f)).match(/"date"\s*:\s*"(\d{4}-\d{2}-\d{2})"/) || [])[1]; if (KYOU && !(d <= JST0)) { console.log('△ 先の日付の原稿が読めないので、飛ばす：' + e.message); return null; } throw e; } }).filter(Boolean).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.kw_id || a.slug) < (b.kw_id || b.slug) ? -1 : 1);
const POSTS = ALL.filter(p => p.date <= UNTIL); POSTS.forEach((p, i) => { p.no = i + 1; }); const OPEN = new Set(POSTS.map(p => p.slug)), KNOWN = new Set(FILES.map(f => f.slice(0, -3))), NEW = [...POSTS].reverse();
const has = f => fs.existsSync(path.join(B, f)), fo = p => p.focus ? ` style="object-position:${esc(p.focus)}"` : '', pic = (p, s) => has(`img/${p.slug}${s || ''}.webp`) ? `img/${p.slug}${s || ''}.webp` : `img/yobi-${p.category}${s || ''}.webp`;

/* 本文：表・チェック・リンクを整える */
function honbun(p) {
  let h = marked.parse(p.md), toc = [], faq = [];
  h = h.replace(/<table>([\s\S]*?)<\/table>/g, (m, t) => { const th = [...t.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map(x => plain(x[1])); t = t.replace(/<tr>([\s\S]*?)<\/tr>/g, (r, c) => { let i = 0; return /<td/.test(c) ? '<tr>' + c.replace(/<td([^>]*)>([\s\S]*?)<\/td>/g, (x, a, b) => { const k = i++; return k === 0 ? `<th scope="row"${a}>${kz(b)}</th>` : `<td${a} data-l="${esc(kugiri(th[k] || '').join('\u200b'))}"><span>${b}</span></td>`; }) + '</tr>' : r.replace(/<th([^>]*)>([\s\S]*?)<\/th>/g, (x, a, b) => `<th scope="col"${a}>${kz(b)}</th>`); }); const k1 = [...t.matchAll(/<th scope="row"[^>]*>([\s\S]*?)<\/th>/g)].map(x => plain(x[1])); const all = [...t.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(x => plain(x[1]).length); return `<table class="hy${th.length < 3 ? '' : th.length <= 4 && Math.max(...all) <= 9 ? ' ht' : ' hs'}${k1.length && k1.every(x => /^\d{1,3}$/.test(x)) ? ' hb' : ''}">${t}</table>`; });
  h = h.replace(/<li><input (checked="" )?disabled="" type="checkbox">\s*([\s\S]*?)<\/li>/g, (m, c, t) => `<li class="ck"><label><input type="checkbox" /><span>${t.trim()}</span></label></li>`).replace(/<ul>\s*<li class="ck">/g, '<ul class="cks"><li class="ck">');
  h = h.replace(/<a href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m, u, a, t) => { const s = (u.match(/^([a-z0-9-]+)\.html(#.*)?$/) || [])[1]; if (s && KNOWN.has(s) && !OPEN.has(s)) return t; /* まだ出していない記事へのリンクは、出る日まで文字だけにする */ if (s && !KNOWN.has(s)) throw new Error(`${p.slug}：リンク先の記事が無い ${u}`); return /^https?:/.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : m; });
  h = h.replace(/<h4>([\s\S]*?)<\/h4>/g, '<p class="cot">$1</p>');
  let n = 0; h = h.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, t) => { n++; toc.push({ id: 'h' + n, t: plain(t) }); return `<h2 id="h${n}">${kz(t)}</h2>`; }).replace(/<h3>([\s\S]*?)<\/h3>/g, (m, t) => `<h3>${kz(t)}</h3>`);
  h = h.replace(/<details class="faq"><summary>([\s\S]*?)<\/summary>\s*<div class="faq-a">([\s\S]*?)<\/div>\s*<\/details>/g, (m, q, a) => { faq.push([plain(q), plain(a)]); return `<details class="kf"><summary>${kz(q)}</summary><div>${/^\s*<p>/.test(a) ? a : '<p>' + a + '</p>'}</div></details>`; });
  const d = DEMO[CATS[p.category].demo], hs = [...h.matchAll(/<h2 id="h(\d+)">/g)], at = hs[Math.min(hs.length - 1, Math.max(2, Math.round(hs.length * .5)))];
  const an = d ? `<aside class="tn" style="--b:${d.b};--c:${d.c};--mp:${d.p}"><a class="mv" href="../../demo/${CATS[p.category].demo}/" aria-label="見本「${d.n}」を開く"><span class="mv" data-v="../../assets/img/mihon/${CATS[p.category].demo}.mp4"><img src="../../assets/img/mihon/${CATS[p.category].demo}-760.webp" width="760" height="475" alt="見本「${d.n}」の最初の画面" loading="lazy" decoding="async" /></span></a><div><p class="k">${d.k.replace(/（[^）]+）/, '<span class="nb">$&</span>')}</p><p class="n">${kz(d.n)}</p><p>${d.t}</p><p class="cs"><a class="bt" href="../../demo/${CATS[p.category].demo}/">見本をさわる</a><a class="lk" href="../${CATS[p.category].page}">作り方を見る</a></p></div></aside>`
    : `<aside class="tn" style="--b:#5bd41f;--c:#05110b"><a class="mv" href="../#mihon" aria-label="ゴルフの見本を見る"><span class="mv" data-v="../../assets/img/mihon/golf-range.mp4"><img src="../../assets/img/mihon/golf-range-760.webp" width="760" height="475" alt="見本「ひので打球場」の最初の画面" loading="lazy" decoding="async" /></span></a><div><p class="k">ゴルフの見本は4つ<span class="nb">（どれも架空のお店）</span></p><p class="n">${kz('開いて、さわれます。')}</p><p>レッスン、シミュレーションゴルフ、ゴルフ場、練習場。色も書体も動きも、業態ごとに別々に作りました。</p><p class="cs"><a class="bt" href="../#mihon">見本をさわる</a><a class="lk" href="../hiyou.html">費用の考え方を見る</a></p></div></aside>`;
  if (at) h = h.slice(0, at.index) + an + h.slice(at.index);
  return { h, toc, faq, ji: plain(h.replace(/<aside[\s\S]*?<\/aside>/g, '')).replace(/\s/g, '').length };
}
function kanren(p) { const r = []; (p.related || []).concat(NEW.filter(q => q.category === p.category).map(q => q.slug), NEW.map(q => q.slug)).forEach(s => { if (s !== p.slug && OPEN.has(s) && !r.includes(s) && r.length < 3) r.push(s); }); return r.map(s => POSTS.find(q => q.slug === s)); }
const fontTag = (L, dir) => { const r = L.filter(f => has(`fonts/${f}.json`)).map(f => { const j = JSON.parse(rd(path.join(B, `fonts/${f}.json`))); return j.range ? `@font-face{font-family:"LINE Seed JP";font-style:normal;font-weight:800;font-display:swap;src:url(${dir || ''}fonts/${f}.woff2?v=${j.v}) format("woff2");unicode-range:${j.range}}` : ''; }).join(''); return r ? `<style>${r}</style>` : ''; };
const HEAD = (t, d, u, img, type) => `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<script>(function(d,n){d.classList.add('js');if(location.hash||n&&(n.type!=='navigate'||/:~:/.test(n.name)))return;d.classList.add('saki');function off(){d.classList.remove('saki')}addEventListener('click',off,true);addEventListener('keydown',off,true);addEventListener('load',function(){setTimeout(off,3000)})})(document.documentElement,performance.getEntriesByType('navigation')[0]);</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}" />
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1" />
<link rel="canonical" href="${u}" />
<link rel="alternate" type="application/rss+xml" title="ゴルフの記事｜TENERAMENTE" href="${SITE}blog/feed.xml" />
<meta name="theme-color" content="#050d0c" />
<meta property="og:type" content="${type}" />
<meta property="og:site_name" content="株式会社TENERAMENTE" />
<meta property="og:locale" content="ja_JP" />
<meta property="og:title" content="${esc(t)}" />
<meta property="og:description" content="${esc(d)}" />
<meta property="og:url" content="${u}" />
<meta property="og:image" content="${img}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preload" href="../fonts/lineseedjp-800.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="../fonts.css" />
<link rel="stylesheet" href="../golf.css" />
<link rel="stylesheet" href="kiji.css" />
<link rel="icon" href="../../assets/img/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="../../assets/img/favicon-32.png" sizes="32x32" type="image/png" />
<link rel="apple-touch-icon" href="../../assets/img/favicon-180.png" />`;
const SCRIPTS = `<script src="../../assets/toiawase.js" defer></script>
<script src="../../assets/hp.js" defer></script>
<script src="../golf.js" defer onerror="document.documentElement.classList.remove('js')"></script>
<script src="kiji.js" defer></script>
<script src="../../assets/analytics.js" defer></script>
<script src="../../assets/milpage.js" async></script>
</body>
</html>
`;
const ogp = p => SITE + 'blog/' + (has(`img/${p.slug}-og.jpg`) ? `img/${p.slug}-og.jpg` : `img/yobi-${p.category}-og.jpg`);
const FORM = (gy, ph) => `<section class="s sdn" id="soudan"><div class="w">
<div><h2 class="h2" style="font-size:clamp(36px,5vw,84px)">${kz('読んだことを、')}<br />${kz('御社の話に。')}</h2><p class="ld" style="color:inherit">「うちの場合はどうか」だけで大丈夫です。いまのホームページを見ながら、直す順番を一緒に決めます。</p><ul class="ato"><li>フォームには、1営業日以内に代表からメールでお返事します。</li><li>オンラインで30分ほど、今の集客と載せたいことをお聞きします。</li><li>構成と月額をお伝えします。合わなければ、そこで終わりで大丈夫です。</li></ul><p class="ln0"><a class="bt l" href="https://line-harness.teneramente0701.workers.dev/r/hp">LINEで相談する</a></p></div>
<div class="fm" data-mini-form data-svc="hp" data-root="../../"${gy ? ` data-gyoshu="${gy}"` : ' data-gyoshu-opts="ゴルフレッスン・スクール|シミュレーションゴルフ|ゴルフ場|練習場・工房・ショップ|インドアゴルフ|そのほか"'} data-ph="${esc(ph)}"><p>フォームを読み込んでいます。表示されないときは<a class="lk" href="../../contact.html?svc=hp">お問い合わせページ</a>か、<a class="lk" href="https://line-harness.teneramente0701.workers.dev/r/hp">LINE</a>へ。</p></div>
</div></section>`;
const gyo = (p, big) => `<a class="ki${big ? ' ki1' : ''}" href="${p.slug}.html" data-g="${p.category}"><span class="ph">${big ? `<picture><source media="(max-width:820px)" srcset="${pic(p, '-800')}" />` : ''}<img src="${pic(p, big ? '' : '-800')}" width="${big ? 1600 : 800}" height="${big ? 900 : 450}" alt="${esc(p.alt || '')}"${fo(p)} ${big ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />${big ? '</picture>' : ''}</span><span class="tx"><span class="mt"><b>${CATS[p.category].n}</b><time datetime="${p.date}">${hi(p.date)}</time></span><strong>${kz(esc(p.title))}</strong><span class="ex">${esc(p.excerpt)}</span></span></a>`;

/* 記事ページ */
POSTS.forEach(p => {
  const u = `${SITE}blog/${p.slug}.html`, c = CATS[p.category], { h, toc, faq, ji } = honbun(p), t = (p.seoTitle || p.title) + '｜TENERAMENTE', rel = kanren(p), min = Math.max(3, Math.round(ji / 550)), src = p.sources || [];
  const graph = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BlogPosting', '@id': u + '#article', headline: p.title, description: p.excerpt, abstract: p.answer, datePublished: p.date + 'T00:00:00+09:00', dateModified: (p.updated || p.date) + 'T00:00:00+09:00', inLanguage: 'ja', mainEntityOfPage: u, url: u, image: [SITE + 'blog/' + pic(p), ogp(p)], articleSection: c.n, keywords: [p.keyword].concat(p.tags || []).filter(Boolean).join(', '), wordCount: ji, author: { '@id': 'https://teneramente.jp/#org' }, publisher: { '@id': 'https://teneramente.jp/#org' }, isPartOf: { '@type': 'Blog', '@id': SITE + 'blog/#blog', name: 'ゴルフの記事｜TENERAMENTE', url: SITE + 'blog/' }, ...(src.length ? { citation: src.map(s => ({ '@type': 'CreativeWork', name: s.name, url: s.url })) } : {}) },
    ORG,
    { '@type': 'BreadcrumbList', itemListElement: [['ホーム', 'https://teneramente.jp/'], ['ゴルフのホームページ制作', SITE], ['ゴルフの記事', SITE + 'blog/'], [p.title, u]].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: x[1] })) },
    ...(faq.length ? [{ '@type': 'FAQPage', '@id': u + '#faq', mainEntity: faq.map(f => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })) }] : [])] };
  wr(path.join(B, p.slug + '.html'), nbw(`${HEAD(t, p.excerpt, u, ogp(p), 'article')}
<link rel="preload" as="image" href="${pic(p)}" media="(min-width:821px)" />
<link rel="preload" as="image" href="${pic(p, '-800')}" media="(max-width:820px)" />
<meta property="article:published_time" content="${p.date}T00:00:00+09:00" />
<meta property="article:modified_time" content="${p.updated || p.date}T00:00:00+09:00" />
${fontTag(['ichiran', p.slug])}
${ld(graph)}
${PIXEL}
</head>
<body class="kj">
${HEADER}
<main id="top">
<article>
<header class="kh"><picture><source media="(max-width:820px)" srcset="${pic(p, '-800')}" /><img src="${pic(p)}" width="1600" height="900" alt="${esc(p.alt || '')}"${fo(p)} fetchpriority="high" /></picture><div class="w"><p class="pan"><a href="../../index.html">ホーム</a><i>/</i><a href="../">ゴルフのホームページ制作</a><i>/</i><a href="./">記事</a></p><h1>${kz(esc(p.title))}</h1><p class="kd"><a href="./?g=${p.category}">${c.n}</a><time datetime="${p.date}">${hi(p.date)}</time>${p.updated && p.updated !== p.date ? `<span>${hi(p.updated)}に直しました</span>` : ''}<span>読む時間 約${min}分</span></p></div></header>
<section class="kot" id="kotae" aria-label="この記事の答え"><div class="w"><p class="k">先に、答え。</p><p class="a">${marked.parseInline(esc(p.answer))}</p>${(p.points || []).length ? `<ul>${p.points.map(x => `<li>${marked.parseInline(esc(x))}</li>`).join('')}</ul>` : ''}</div></section>
<div class="kw"><div class="w"><details class="mk" open><summary>この記事の目次</summary><ol>${toc.map(x => `<li><a href="#${x.id}">${esc(x.t)}</a></li>`).join('')}</ol></details><script>if(innerWidth<=1100)document.currentScript.previousElementSibling.removeAttribute('open')</script>
<div class="kb">
${h}
${src.length ? `<section class="de"><p class="k">出典</p><ul>${src.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>${s.date ? `（${hi(s.date)}に確認）` : ''}</li>`).join('')}</ul></section>` : ''}
<p class="kn">この記事は、<a href="../../company.html">株式会社TENERAMENTE</a>${src.length ? 'が公開されている資料をもとに作り、出典・数字・リンクを点検してから載せています。' : 'が作り、内容とリンクを点検してから載せています。'}文章の下書きと写真には、AIを使っています。制度や料金は変わることがあるため、決める前に公式の案内も確かめてください。</p>
</div></div></div>
</article>
${rel.length ? `<section class="s kr"><div class="w"><h2 class="h2">${kz('つづけて読む')}</h2><div class="kg">${rel.map(q => gyo(q)).join('')}</div><p class="mo"><a class="bt l" href="./">記事の一覧へ</a></p></div></section>` : ''}
${FORM(c.gy, '例：記事を読んで、うちの場合を聞きたいです。')}
</main>
${FOOTER}
<div class="bar"><a href="../#mihon">見本をさわる</a><a href="#soudan">無料で相談する</a></div>
${SCRIPTS}`));
});

/* 一覧 */
const LT = 'ゴルフの集客とホームページの記事｜インドア・スクール・ゴルフ場・練習場｜TENERAMENTE', LD = 'インドアゴルフ、シミュレーションゴルフ、ゴルフスクール、ゴルフ場、練習場の運営者に向けた、集客とホームページの記事です。お客様が見ている所、料金の見せ方、地図と検索、開業の準備を、毎日1本ずつ足しています。';
if (POSTS.length) wr(path.join(B, 'index.html'), nbw(`${HEAD(LT, LD, SITE + 'blog/', ogp(NEW[0]), 'website')}
${fontTag(['ichiran'])}
${ld({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Blog', '@id': SITE + 'blog/#blog', name: 'ゴルフの記事｜TENERAMENTE', description: LD, url: SITE + 'blog/', inLanguage: 'ja', publisher: { '@id': 'https://teneramente.jp/#org' }, blogPost: NEW.slice(0, 30).map(p => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}blog/${p.slug}.html`, datePublished: p.date })) }, ORG, { '@type': 'BreadcrumbList', itemListElement: [['ホーム', 'https://teneramente.jp/'], ['ゴルフのホームページ制作', SITE], ['ゴルフの記事', SITE + 'blog/']].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: x[1] })) }] })}
${PIXEL}
</head>
<body class="kj">
${HEADER}
<main id="top">
<section class="kl"><div class="w"><p class="pan"><a href="../../index.html">ホーム</a><i>/</i><a href="../">ゴルフのホームページ制作</a><i>/</i>記事</p><h1>${kz('芝目を読む。')}<small>${kz('ゴルフの集客とホームページの記事')}</small></h1><p class="ld">お客様は、どこを見て決めているか。料金、地図、写真、予約の話を、毎日1本足しています。</p>
<div class="ks0" role="group" aria-label="業態でしぼる"><button type="button" data-g="" aria-pressed="true">すべて</button>${Object.keys(CATS).filter(k => POSTS.some(p => p.category === k)).map(k => `<button type="button" data-g="${k}" aria-pressed="false">${CATS[k].n}</button>`).join('')}</div>
<div class="kg kg0">${NEW.map((p, i) => gyo(p, i === 0)).join('\n')}</div><p class="mo" hidden><button type="button" class="bt l">もっと見る</button></p></div></section>
${FORM('', '例：インドアの打席が3つあります。平日の昼を埋めたいです。')}
</main>
${FOOTER}
<div class="bar"><a href="../#mihon">見本をさわる</a><a href="#soudan">無料で相談する</a></div>
${SCRIPTS}`));

/* RSS と、検索向けの地図 */
const x = s => esc(s), rfc = d => new Date(d + 'T00:00:00+09:00').toUTCString();
if (POSTS.length) wr(path.join(B, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>ゴルフの集客とホームページの記事｜TENERAMENTE</title><link>${SITE}blog/</link><description>${x(LD)}</description><language>ja</language><atom:link href="${SITE}blog/feed.xml" rel="self" type="application/rss+xml" /><lastBuildDate>${rfc(NEW[0].date)}</lastBuildDate>
${NEW.slice(0, 20).map(p => `<item><title>${x(p.title)}</title><link>${SITE}blog/${p.slug}.html</link><guid isPermaLink="true">${SITE}blog/${p.slug}.html</guid><pubDate>${rfc(p.date)}</pubDate><category>${CATS[p.category].n}</category><description>${x(p.answer)}</description></item>`).join('\n')}
</channel></rss>
`);
wr(path.join(G, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${KOTEI.filter(k => !k[0] || fs.existsSync(path.join(G, k[0]))).map(k => `  <url><loc>${SITE}${k[0]}</loc><lastmod>${k[1]}</lastmod></url>`).join('\n')}
${POSTS.length ? `  <url><loc>${SITE}blog/</loc><lastmod>${NEW[0].date}</lastmod></url>\n` : ''}${NEW.map(p => `  <url><loc>${SITE}blog/${p.slug}.html</loc><lastmod>${p.updated || p.date}</lastmod>${has(`img/${p.slug}.webp`) ? `<image:image><image:loc>${SITE}blog/img/${p.slug}.webp</image:loc></image:image>` : ''}</url>`).join('\n')}
</urlset>
`);

/* ほかのページの「新しい記事」の欄と、キャンペーンの文（assets/hp.js の CAMP に合わせる。CAMP が空なら、0円の数字も消す） */
const CAMP = (f => fs.existsSync(f) ? (rd(f).match(/var CAMP = '([^']*)'/) || [])[1] : undefined)(path.join(ROOT, 'assets/hp.js'));
const camp = s => CAMP === undefined ? s : s.replace(/(<(strong|span) data-camp(?:="([^"]*)")?>)[^<]*(<\/\2>)/g, (m, a, t, ato, z) => a + (CAMP || ato || '') + z).replace(/<p data-camp-dake(?: hidden)?>[\s\S]*?<\/p>/g, CAMP ? '<p data-camp-dake>制作費<span class="nu">0<small>円</small></span></p>' : '<p data-camp-dake hidden></p>');
fs.readdirSync(G).filter(f => f.endsWith('.html')).forEach(f => {
  const s = rd(path.join(G, f)); if (!s.includes('<!--KIJI')) return;
  wr(path.join(G, f), nbw(camp(nbh(s)).replace(/(<!--KIJI-MOJI-->)[\s\S]*?(<!--\/KIJI-MOJI-->)/, (m, a, z) => a + fontTag(['ichiran'], 'blog/') + z).replace(/(<!--KIJI ([a-z,]+)-->)[\s\S]*?(<!--\/KIJI-->)/g, (m, a, k, z) => {
    const ks = k.split(','), L = [...new Set(k === 'top' ? NEW : NEW.filter(p => ks.includes(p.category)).concat(NEW.filter(p => p.category === 'web'), ks.includes('web') ? NEW : []))].slice(0, 3); if (!L.length) return a + z;
    return a + L.map(p => gyo(p).replace(`href="${p.slug}.html"`, `href="blog/${p.slug}.html"`).replace('src="img/', 'src="blog/img/')).join('\n') + z;
  })));
});

/* 原稿が無くなった・公開日が先になった記事のページは片付ける（このフォルダの .html は全部ここが作った物） */
let keshita = 0; if (fs.existsSync(B)) fs.readdirSync(B).filter(f => f.endsWith('.html') && f !== 'index.html' && !OPEN.has(f.slice(0, -5))).forEach(f => { fs.unlinkSync(path.join(B, f)); keshita++; });
console.log(JSON.stringify({ today: jst, until: UNTIL, koukai: POSTS.length, zaiko: ALL.length - POSTS.length, atarashii: POSTS.filter(p => p.date === UNTIL).map(p => p.slug), kaeta, keshita }));
module.exports = { CATS };
