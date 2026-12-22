/**
 * ミエルーム「機能の使い方」ページを作る
 * ------------------------------------------------------------------
 *   中身  : scripts/mieroom-guide-data.js（16機能ぶん。出典はアプリの使い方ガイドだけ）
 *   画像  : mieroom/assets/guide/<名前>.webp（scripts/make-mieroom-guide-shots.py で切り出し）
 *   出力  : mieroom/guide/<slug>.html ＋ SNS用の画像 mieroom/assets/guide/og/<slug>.jpg
 *   入口  : トップ（mieroom/index.html）の「主要機能」16カードから各ページへリンク
 *
 * 使い方: node scripts/build-mieroom-guide.js
 * 毎朝の自動投稿（build-mieroom.js / build-index.js）とは別。中身を直したときだけ手で実行する。
 * sitemap.xml への掲載は build-index.js が mieroom/guide/*.html を拾って行う。
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE_URL = 'https://teneramente.jp';
// ミエルームのサイトは mieroom.cloud で公開している（scripts/build-mieroom-site.js）。検索向けURLはこちら
const MIEROOM_URL = 'https://mieroom.cloud';
const OUT_DIR = path.join(ROOT, 'mieroom', 'guide');
const SHOT_DIR = path.join(ROOT, 'mieroom', 'assets', 'guide');
const OG_DIR = path.join(SHOT_DIR, 'og');
// 題名・説明・選ぶときに確かめること・関連記事は mieroom-guide-seo.js（製品の事実は mieroom-guide-data.js）
const SEO = require('./mieroom-guide-seo');
const FEATURES = require('./mieroom-guide-data').map(p => {
  const x = SEO[p.slug] || {};
  return { ...p, title: x.title || p.title, description: x.desc || p.description, h1: x.h1 || [p.name, 'の使い方'], check: x.check || [], articles: x.articles || [], tpl: x.tpl || '' };
});
const { tplBand } = require('./mieroom-tpl-card');
const PUBLISHED = '2026-09-24';   // 構造化データの公開日（中身を大きく直したら MODIFIED を更新）
const MODIFIED = '2026-12-23';

const { esc, og } = require('./mieroom-text');
const shell = require('./mieroom-shell');

/** 関連機能の名前：切れ目の前も固まりにして、折り返す場所を文節の切れ目1か所だけにする（Safari の「契約書類｜の自動作成」を防ぐ） */
const ogName = s => {
  const h = og(s);
  const i = h.indexOf('<span class="og">');
  return i > 0 ? '<span class="og">' + h.slice(0, i) + '</span>' + h.slice(i) : h;
};

/** 画像の縦横（HTML の width/height に入れて、読み込み中のガタつきを防ぐ） */
function imgSize(file) {
  const b = fs.readFileSync(file);
  // WebP: VP8 / VP8L / VP8X の3形式
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8L') {
    const n = b.readUInt32LE(21);
    return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  throw new Error('WebP の大きさを読めません: ' + file);
}

function shot(name, alt, cls, eager) {
  const file = path.join(SHOT_DIR, name + '.webp');
  if (!fs.existsSync(file)) throw new Error('画像がありません: ' + file);
  const { w, h } = imgSize(file);
  const tall = h > w * 1.2 ? ' g-shot--tall' : '';   // スマホの縦長の画面だけ細く出す
  return `<figure class="g-shot${tall}${cls ? ' ' + cls : ''}"><a href="../assets/guide/${name}.webp" target="_blank" rel="noopener" title="画像を大きく開く"><img src="../assets/guide/${name}.webp" alt="${esc(alt)}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></a></figure>`;
}

/** SNS で共有されたときの画像（WebP を読めない SNS があるので JPEG で作る）。
 *  見出し画像を別の画像に替えたときも取りこぼさないよう、毎回ぜんぶ作り直す（中身が同じなら同じファイルになる） */
function makeOgAll(features) {
  fs.mkdirSync(OG_DIR, { recursive: true });
  const args = features.flatMap(p => [path.join(SHOT_DIR, p.hero + '.webp'), path.join(OG_DIR, p.slug + '.jpg')]);
  const py = [
    'import sys',
    'from PIL import Image',
    'a = sys.argv[1:]',
    'for src, out in zip(a[0::2], a[1::2]):',
    '    im = Image.open(src).convert("RGB")',
    '    W, H = 1200, 630',
    '    r = max(W / im.width, H / im.height)',
    '    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)',
    '    im = im.crop((0, 0, W, H))',
    '    im.save(out, "JPEG", quality=82, optimize=True)',
  ].join('\n');
  for (const cmd of ['python', 'python3']) {
    try { execFileSync(cmd, ['-c', py, ...args], { stdio: 'ignore' }); return; } catch (e) { /* 次へ */ }
  }
  console.warn('△ SNS用の画像を作れませんでした（Python/Pillow が必要）');
}

// 関連する記事（題名は元の原稿から拾う。原稿が無ければ出さない）
function artList(slugs) {
  const items = slugs.map(s => {
    const md = path.join(ROOT, 'mieroom', 'posts', s + '.md');
    const m = fs.existsSync(md) && fs.readFileSync(md, 'utf8').match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    if (!m) { console.warn('△ 関連記事が見つかりません:', s); return ''; }
    return `    <li><a href="../articles/${s}.html">${esc(JSON.parse('"' + m[1] + '"'))}</a></li>`;
  }).filter(Boolean);
  return items.length ? `
  <h2>あわせて読みたい記事</h2>
  <ul class="g-arts">
${items.join('\n')}
  </ul>` : '';
}

function pageHtml(p) {
  const url = `${MIEROOM_URL}/guide/${p.slug}.html`;
  const ogUrl = `${MIEROOM_URL}/assets/guide/og/${p.slug}.jpg`;
  const bySlug = Object.fromEntries(FEATURES.map(f => [f.slug, f]));
  const related = p.related.map(s => bySlug[s]).filter(Boolean);
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'ミエルーム', item: `${MIEROOM_URL}/` },
        { '@type': 'ListItem', position: 2, name: '機能一覧', item: `${MIEROOM_URL}/features.html` },
        { '@type': 'ListItem', position: 3, name: p.name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: p.title, description: p.description, image: ogUrl,
      inLanguage: 'ja', mainEntityOfPage: url, datePublished: PUBLISHED, dateModified: MODIFIED,
      author: { '@type': 'Organization', name: '株式会社TENERAMENTE ミエルーム編集部', url: `${MIEROOM_URL}/about.html` },
      publisher: {
        '@type': 'Organization', name: '株式会社TENERAMENTE',
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/img/favicon-512.png` },
      },
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: p.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  const steps = p.steps.map((s, i) => `      <li class="g-step">
        <span class="g-num">${i + 1}</span>
        <div class="g-step-body">
          <h3>${og(s.t)}</h3>
          <p>${og(s.d)}</p>
          ${s.img && s.img !== p.hero ? shot(s.img, `${p.name}：${s.t}（デモ画面）`) : ''}
        </div>
      </li>`).join('\n');

  return `${shell.top({ prefix: '../', url, title: p.title, description: p.description, image: ogUrl, ld })}<article class="g-page">
<section class="post-hero">
  <span class="blob" style="width:240px;height:240px;top:-70px;right:-40px;background:radial-gradient(circle,#74d3bd,#bdeede);opacity:.5;animation:sway 9s ease-in-out infinite"></span>
  <div class="wrap">
    <div class="post-narrow">
      <nav class="crumb" aria-label="パンくずリスト">
        <a href="../index.html">ホーム</a><span class="sep">/</span>
        <a href="../features.html">機能一覧</a><span class="sep">/</span>
        <span>${esc(p.name)}</span>
      </nav>
      <div class="g-head">
        <img class="g-icon" src="../assets/icons/${p.icon}.webp" alt="" width="720" height="480">
        <div class="g-head-text">
          <div class="g-label">FEATURE ${p.no}　${esc(p.name)}${p.option ? `<span class="g-opt">${p.optionPart ? '一部オプション' : 'オプション'}</span>` : ''}</div>
          <h1>${p.h1.map(t => `<span class="ph">${esc(t)}</span>`).join('')}</h1>
        </div>
      </div>
      <p class="g-lead">${og(p.lead)}</p>
    </div>
  </div>
</section>
<div class="g-cover">
  ${shot(p.hero, `${p.name}の画面（デモ画面）`, 'g-shot--hero', true)}
  <p class="g-note">${og('画面はデモ用のデータです。画像を押すと大きく開きます。')}</p>
</div>
<div class="post-body">
  <h2><span class="ph">こんな</span><span class="ph">困りごとに</span></h2>
  <ul class="g-pains">
${p.pains.map(t => `    <li>${og(t)}</li>`).join('\n')}
  </ul>

  <h2><span class="ph">この機能で</span><span class="ph">できること</span></h2>
  <ul>
${p.can.map(t => `    <li>${og(t)}</li>`).join('\n')}
  </ul>
  <p class="g-where"><span class="g-where-l">メニューの場所</span>${og(p.where)}</p>
${p.option ? `
  <div class="callout"><div class="ct"><span class="ci">!</span><span>${p.optionPart ? '<span class="ph">一部の機能は</span><span class="ph">オプションです</span>' : '<span class="ph">オプション</span><span class="ph">機能です</span>'}</span></div><p>${og(p.option)}<br>${og('ご利用の条件は、お気軽にお問い合わせください。')}</p></div>
` : ''}
  <h2><span class="ph">使い方</span><span class="ph">（3ステップ）</span></h2>
  <ol class="g-steps">
${steps}
  </ol>

${p.check.length ? `  <h2><span class="ph">選ぶときに</span><span class="ph">確かめること</span></h2>
  <p>${og('同じ種類のシステムを比べるときは、どの会社のものでも、次の3つを自分の店の案件で確かめるのがおすすめです。')}</p>
  <dl class="g-check">
${p.check.map(([t, d]) => `    <div><dt>${og(t)}</dt><dd>${og(d)}</dd></div>`).join('\n')}
  </dl>
` : ''}${tplBand('../', p.tpl)}
  <h2>よくある質問</h2>
${p.faq.map(f => `  <details class="faq"><summary>${esc(f.q)}</summary><div class="faq-a">${og(f.a)}</div></details>`).join('\n')}

  <h2><span class="ph">あわせて</span><span class="ph">使いたい機能</span></h2>
  <div class="g-related">
${related.map(r => `    <a class="g-rel" href="./${r.slug}.html">
      <img src="../assets/icons/${r.icon}.webp" alt="" width="720" height="480" loading="lazy" decoding="async">
      <span class="g-rel-body"><span class="g-rel-no">FEATURE ${r.no}</span><span class="g-rel-name">${ogName(r.name)}</span><span class="g-rel-catch">${og(r.catch)}</span></span>
    </a>`).join('\n')}
  </div>
${artList(p.articles)}
  <p class="g-back"><a href="../features.html">← 機能一覧にもどる</a></p>
</div>
<div class="inline-cta">
  <div class="box">
    <div>
      <h3>${og('賃貸仲介の業務を、ミエルームひとつに。')}</h3>
      <p>${og('後AD・申込管理から媒体別ROIまで。賃貸仲介の数字を、ひとつの画面に。お申し込みから最短即日でスタートできます。')}</p>
    </div>
    <div class="cta-pair"><a class="btn btn-doc" href="../request.html"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>資料請求（無料）</a><a class="btn btn-ghost" href="https://app.mieroom.cloud/apply" target="_blank" rel="noopener">無料デモアカウント発行</a><a class="cta-res" href="../reserve.html">オンライン説明を予約する</a></div>
  </div>
</div>
</article>
${shell.bottom('../')}`;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const slugs = new Set();
  for (const p of FEATURES) {
    if (slugs.has(p.slug)) throw new Error('slug が重複しています: ' + p.slug);
    slugs.add(p.slug);
    for (const r of p.related) if (!FEATURES.some(f => f.slug === r)) throw new Error(`${p.slug} の関連機能が見つかりません: ${r}`);
    // フッターの「おすすめの記事」も入れる（build-mieroom.js と同じ部品）
    fs.writeFileSync(path.join(OUT_DIR, p.slug + '.html'), require('./mieroom-popular').inject(pageHtml(p), '../', path.join(OUT_DIR, '..')));
  }
  makeOgAll(FEATURES);
  // もう使っていないページ（データから消した機能）を片づける
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (f.endsWith('.html') && !slugs.has(f.replace(/\.html$/, ''))) {
      fs.unlinkSync(path.join(OUT_DIR, f));
      console.log('  消しました:', f);
    }
  }
  console.log(`✓ 機能の使い方ページを ${FEATURES.length} 枚出力しました（mieroom/guide/）`);
}

main();
