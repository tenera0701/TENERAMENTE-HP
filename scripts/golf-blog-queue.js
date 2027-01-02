#!/usr/bin/env node
/* ゴルフの記事の台帳（data/seo-keywords-golf.json）の操作（2027-01-02）
 *   node scripts/golf-blog-queue.js next [n]          次に書く題（既定1件）と、公開する日。時期の決まった題（kara〜made）は、その日付のときだけ先に出す
 *   node scripts/golf-blog-queue.js done <id> <slug>  書いた印を付ける（原稿の META と突き合わせる）
 *   node scripts/golf-blog-queue.js zaiko             これから公開される原稿と、残りの題の数
 *   node scripts/golf-blog-queue.js list              全部の題
 *   node scripts/golf-blog-queue.js ato <id>          書けなかった題を、いちばん後ろへ回す（2回目は、人が見直すまで出さない）
 *   node scripts/golf-blog-queue.js nokori <n>        今日の記事が無い、または、これから公開される原稿が n 本以下なら失敗にする（GitHub Actions が知らせるため）
 *   node scripts/golf-blog-queue.js matsu             ほかの自動の仕事が同じリポジトリへ送る時間に当たったら、過ぎるまで待つ（GitHub Actions 用）
 *   node scripts/golf-blog-queue.js koukai [分]       いちばん新しい記事が、本番で開けるまで待って確かめる（既定6分）
 * 書き方の決まりは docs/golf-blog.md
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), FILE = path.join(ROOT, 'data/seo-keywords-golf.json'), P = path.join(ROOT, 'golf-hp/posts');
const Q = JSON.parse(fs.readFileSync(FILE, 'utf8')), [cmd, a, b] = process.argv.slice(2);
const save = () => fs.writeFileSync(FILE, '{\n "note": ' + JSON.stringify(Q.note) + ',\n "items": [\n' + Q.items.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n ]\n}\n');
const meta = f => JSON.parse(fs.readFileSync(path.join(P, f), 'utf8').replace(/^\uFEFF/, '').match(/^<!--META\s*([\s\S]*?)\s*META-->/)[1]);
const jst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), asu = d => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
/* 読めない原稿があっても、ほかの原稿の勘定は止めない（読めないことは check-golf-blog.js が知らせる） */
const posts = fs.readdirSync(P).filter(f => f.endsWith('.md')).map(f => { try { return { slug: f.slice(0, -3), ...meta(f) }; } catch (e) { console.error(`△ ${f} の META が読めない`); return null; } }).filter(p => p && p.date), zaiko = posts.filter(p => p.date > jst).sort((x, y) => x.date < y.date ? -1 : 1);
/* 公開する日：明日から見て、まだ1本も無い最初の日（抜けた日があれば、そこを先に埋める） */
const aki = n => { const use = new Set(fs.readdirSync(P).filter(f => f.endsWith('.md')).map(f => (fs.readFileSync(path.join(P, f), 'utf8').match(/"date"\s*:\s*"(\d{4}-\d{2}-\d{2})"/) || [])[1])), r = []; let d = asu(jst); while (r.length < n) { if (!use.has(d)) r.push(d); d = asu(d); } return r; };
const KAITA = new Set(posts.map(p => p.kw_id)), todo = Q.items.filter(i => i.status === 'todo' && !KAITA.has(i.id) && !i.shirabe && !(i.made && i.made < jst));
/* 題を日に割り当てる。時期の決まった題は、その間の日だけに当てる。ふつうの題は上から順 */
const erabu = n => { const L = todo.slice(), r = []; for (const h of aki(n + (parseInt(b, 10) || 0)).slice(parseInt(b, 10) || 0)) { let k = L.findIndex(i => i.kara && i.kara <= h && h <= i.made); if (k < 0) k = L.findIndex(i => !i.kara); if (k < 0) break; r.push({ hiduke: h, ...L.splice(k, 1)[0] }); } return r; };

if (cmd === 'next') {
  console.log(JSON.stringify(erabu(parseInt(a, 10) || 1), null, 1));
} else if (cmd === 'done') {
  const it = Q.items.find(i => i.id === a); if (!it) { console.error('台帳に無い番号：' + a); process.exit(1); } const p = posts.find(x => x.slug === b); if (!p) { console.error('原稿が無い：' + b); process.exit(1); }
  if (p.kw_id !== a || p.keyword !== it.keyword || p.category !== it.category) { console.error(`原稿の META が台帳と違う（台帳：${it.id}・${it.keyword}・${it.category}／原稿：${p.kw_id}・${p.keyword}・${p.category}）`); process.exit(1); }
  Q.items[Q.items.indexOf(it)] = { id: it.id, category: it.category, keyword: it.keyword, title: p.title, dake: p.dake, status: 'done', slug: b, date: p.date }; save(); console.log(`済み：${a} → ${b}（${p.date} に公開）`);
} else if (cmd === 'ato') {
  const k = Q.items.findIndex(i => i.id === a && i.status === 'todo'); if (k < 0) { console.error('まだ書いていない題に、その番号は無い：' + a); process.exit(1); }
  const [it] = Q.items.splice(k, 1); it.yoketa = (it.yoketa || 0) + 1; if (it.yoketa > 1) it.shirabe = it.shirabe || '2回書けなかった。人のいる回で、題か使える事実を見直す'; Q.items.push(it); save(); console.log(`後ろへ回した：${a} ${it.keyword}（${it.yoketa}回目）`);
} else if (cmd === 'zaiko') {
  console.log(JSON.stringify({ today: jst, zaiko: zaiko.length, hi: zaiko.map(p => `${p.date} ${p.slug}`), tsugi_no_aki: aki(1)[0], aki: aki(9), nokori_no_dai: todo.length, shirabete_kara: Q.items.filter(i => i.status === 'todo' && i.shirabe).map(i => i.id) }, null, 1));
} else if (cmd === 'list') {
  Q.items.forEach(i => console.log([i.status === 'done' ? '済' : i.shirabe ? '調' : '　', i.id, i.category.padEnd(6), i.keyword, '／', i.title, i.slug ? '→ ' + i.slug + ' ' + i.date : ''].join(' ')));
} else if (cmd === 'nokori') {
  const n = parseInt(a, 10) || 0; console.log(`今日の記事：${posts.filter(p => p.date === jst).map(p => p.slug).join('、') || '無し'}／これから公開される原稿：${zaiko.length}本`); if (!posts.some(p => p.date === jst)) { console.log('::error::今日（' + jst + '）公開する記事がありません。原稿の日付が抜けています'); process.exitCode = 1; }
  if (zaiko.length <= n) { console.log(`::error::ゴルフの記事の原稿が残り${zaiko.length}本です。毎日書く係（定期タスク golf-blog-daily）が止まっていないか見てください`); process.exit(1); }
} else if (cmd === 'matsu') {
  /* ほかのブログとトップ画像の係が送る時間（日本時間 5:45〜7:05・12:35〜12:50）。同時に送って、どちらかが断られるのを防ぐ */
  const d = new Date(Date.now() + 9 * 3600e3), m = d.getUTCHours() * 60 + d.getUTCMinutes(), w = [[345, 425], [755, 770]].find(([x, y]) => m >= x && m < y), s = w ? (w[1] - m) * 60 - d.getUTCSeconds() + 5 : 0;
  console.log(w ? `ほかの自動の仕事が送る時間なので、${Math.ceil(s / 60)}分待ちます` : '待たずに進みます'); if (s && a !== '--dry') setTimeout(() => {}, s * 1000);
} else if (cmd === 'koukai') {
  /* いちばん新しい日付の記事が、全部本番で開けるまで待つ（同じ日に2本以上あるとき、先に出ていた1本だけを見て「開けた」としない） */
  const deta = posts.filter(x => x.date <= jst), hi = deta.map(x => x.date).sort().pop(), owari = Date.now() + (parseFloat(a) || 6) * 6e4, L = deta.filter(x => x.date === hi);
  const miru = async u => { try { const x = await fetch(u + '?t=' + Date.now(), { signal: AbortSignal.timeout(20000) }), t = await x.text(); return x.status === 200 && t.includes(`<link rel="canonical" href="${u}"`) ? 'ok' : '応答 ' + x.status; } catch (e) { return e.message; } };
  (async () => { if (!L.length) { console.log('::error::公開する日になった原稿が、1本もありません'); process.exitCode = 1; }
    for (const p of L) { const u = `https://teneramente.jp/golf-hp/blog/${p.slug}.html`; for (;;) { const r = await miru(u); if (r === 'ok') { console.log(`公開を確かめました：${p.date} ${p.title} ${u}`); break; } if (Date.now() > owari) { console.log(`::error::${p.date} の記事が本番で開けません（${r}）：${u}`); process.exitCode = 1; break; } await new Promise(z => setTimeout(z, 15000)); } } })();
} else console.log('使い方: next [n] ｜ done <id> <slug> ｜ ato <id> ｜ zaiko ｜ list ｜ nokori <n> ｜ matsu ｜ koukai [分]');
