#!/usr/bin/env node
/* ゴルフのページを公開した・直したことを、検索エンジン（Bing ほか IndexNow に参加している所）へ知らせる（2027-01-02）
 *   node scripts/indexnow-golf.js           golf-hp/sitemap.xml のうち、今日（日本時間）変わったページ
 *   node scripts/indexnow-golf.js --all     ゴルフのページ全部（作り直しのあとに1回だけ）
 *   … --dry                                 送らずに、送る中身だけを見る
 * 送るのは、公開ずみの自社のURLだけ。Google は IndexNow を使っていないので、こちらはサイトマップで伝わる。
 * いちばん上の階層の <印>.txt は「このサイトの持ち主が送った」と示すための公開の印で、秘密の鍵ではない（消すと送れなくなる）
 */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), A = process.argv.slice(2), HOST = 'teneramente.jp';
const f = fs.readdirSync(R).find(n => /^[0-9a-f]{32}\.txt$/.test(n) && fs.readFileSync(path.join(R, n), 'utf8').trim() === n.slice(0, 32));
if (!f) { console.error('持ち主の印（32けたの名前の .txt）がありません'); process.exit(1); }
const jst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), key = f.slice(0, 32);
const U = [...fs.readFileSync(path.join(R, 'golf-hp/sitemap.xml'), 'utf8').matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)].filter(m => A.includes('--all') || m[2] === jst).map(m => m[1]).filter(u => u.startsWith(`https://${HOST}/golf-hp/`));
if (!U.length) { console.log('今日変わったページはありません'); process.exit(0); }
const body = JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${f}`, urlList: U });
if (A.includes('--dry')) { console.log(U.join('\n')); process.exit(0); }
(async () => {
  for (const u of [`https://${HOST}/${f}`, ...U]) { const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(20000) }).catch(e => ({ status: e.message })); if (r.status !== 200) { console.error(`まだ本番で開けないので送りません（${r.status}）：${u.replace(key, '＜印＞')}`); process.exitCode = 1; return; } }
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body, signal: AbortSignal.timeout(30000) });
  console.log(`${U.length}ページを知らせました（応答 ${r.status}）`); if (![200, 202].includes(r.status)) { console.error((await r.text()).slice(0, 400)); process.exitCode = 1; }
})().catch(e => { console.error('送れませんでした：' + e.message); process.exitCode = 1; });
