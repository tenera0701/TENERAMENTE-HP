/**
 * ミエルームの無料ひな形（一覧＋5ページ）・開業・会社情報のページを作る（2026-12-23〜）
 * ------------------------------------------------------------------
 *   中身  : scripts/mieroom-pages-data.js
 *   骨格  : scripts/mieroom-shell.js（機能ページと共通）
 *   見た目: mieroom/assets/pages.css（＋ site.css・guide.css）
 *   出力  : mieroom/template/*.html・mieroom/kaigyo.html・mieroom/about.html・SNS用の画像 mieroom/assets/templates/og/*.jpg
 *
 * 使い方: node scripts/build-mieroom-pages.js（中身を直したときだけ手で実行。毎朝の自動投稿では動かない）
 * ひな形の Excel と見本画像を作り直す順番: make-mieroom-templates.py → finish-mieroom-templates.ps1 → finish-mieroom-templates.py → これ
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { esc, og } = require('./mieroom-text');
const shell = require('./mieroom-shell');
const { inject } = require('./mieroom-popular');
const { HIKAKU_OPEN } = require('./mieroom-hikaku-switch');   // 不動産ツール比較を出すか（今は非公開）
const { templates, templateFaq, templateIndex, kaigyo, about, SOURCES } = require('./mieroom-pages-data');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'mieroom');
const TPL = path.join(SITE, 'assets', 'templates');
const URL0 = 'https://mieroom.cloud';
const PUBLISHED = '2026-12-23';
const MODIFIED = '2026-12-23';   // 中身を大きく直したら更新

const ph = list => list.map(t => `<span class="ph">${esc(t)}</span>`).join('');
const DL = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10.5l5 5 5-5M4 20h16"/></svg>';
const DOC = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';

function webp(file) {
  const b = fs.readFileSync(path.join(TPL, file));
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}
const img = (P, file, alt, lazy = true, cls = '') => {
  const { w, h } = webp(file);
  return `<img${cls ? ` class="${cls}"` : ''} src="${P}assets/templates/${file}" alt="${esc(alt)}" width="${w}" height="${h}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">`;
};
const kb = t => Math.round(fs.statSync(path.join(TPL, t.slug + '.xlsx')).size / 1024);
const dlBtn = (P, t, label = 'Excelをダウンロード', cls = '') =>
  `<a class="btn btn-dl${cls ? ' ' + cls : ''}" href="${P}assets/templates/${t.slug}.xlsx" download="${esc(t.save)}.xlsx">${DL}${label}</a>`;

const crumbLd = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});
const faqLd = faq => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
const ORG = { '@type': 'Organization', '@id': `${URL0}/#org`, name: '株式会社TENERAMENTE', url: 'https://teneramente.jp/' };
const crumb = (P, items) => `<nav class="crumb" aria-label="パンくずリスト"><a href="${P}index.html">ホーム</a>${items.map(([n, h]) => `<span class="sep">/</span>${h ? `<a href="${h}">${esc(n)}</a>` : `<span>${esc(n)}</span>`}`).join('')}</nav>`;
const faqHtml = faq => faq.map(f => `  <details class="faq"><summary>${esc(f.q)}</summary><div class="faq-a">${og(f.a)}</div></details>`).join('\n');
const checks = (list, cls = '') => `  <dl class="g-check${cls ? ' ' + cls : ''}">\n${list.map(([t, d]) => `    <div><dt>${og(t)}</dt><dd>${og(d)}</dd></div>`).join('\n')}\n  </dl>`;
const steps = list => `  <ol class="g-steps">\n${list.map(([t, d], i) => `    <li class="g-step"><span class="g-num">${i + 1}</span><div class="g-step-body"><h3>${og(t)}</h3><p>${og(d)}</p></div></li>`).join('\n')}\n  </ol>`;

function artList(P, slugs, title = 'あわせて読みたい記事') {
  const items = slugs.map(s => {
    const m = fs.readFileSync(path.join(SITE, 'posts', s + '.md'), 'utf8').match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    return `    <li><a href="${P}articles/${s}.html">${esc(JSON.parse('"' + m[1] + '"'))}</a></li>`;
  });
  return `  <h2>${title}</h2>\n  <ul class="g-arts">\n${items.join('\n')}\n  </ul>`;
}

/** ひな形を行で並べる（同じ形のカードを並べない）。skip は今のページ */
const tplRows = (P, skip) => `  <div class="tprows">
${templates.filter(t => t.slug !== skip).map(t => `    <a class="tprow" href="${P}template/${t.slug}.html"><b>${esc(t.name)}</b><span>${og(t.catch)}</span></a>`).join('\n')}
  </div>`;

const ctaBox = (P, title, text) => `<div class="inline-cta">
  <div class="box">
    <div>
      <h3>${og(title)}</h3>
      <p>${og(text)}</p>
    </div>
    <div class="cta-pair"><a class="btn btn-doc" href="${P}request.html">${DOC}資料請求（無料）</a><a class="btn btn-ghost" href="https://app.mieroom.cloud/apply" target="_blank" rel="noopener">無料デモアカウント発行</a><a class="cta-res" href="${P}reserve.html">オンライン説明を予約する</a></div>
  </div>
</div>`;

function write(rel, prefix, head, main) {
  const html = inject(shell.top({ prefix, css: ['pages.css'], ...head }) + main + '\n' + shell.bottom(prefix), prefix, SITE);
  const out = path.join(SITE, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html, 'utf8');
}

/* ---------- ひな形：1冊ずつ ---------- */
function templatePage(t) {
  const P = '../', url = `${URL0}/template/${t.slug}.html`, ogImg = `${URL0}/assets/templates/og/${t.slug}.jpg`;
  const faq = [...t.faq, ...templateFaq];
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['無料ひな形', `${URL0}/template/`], [t.name, url]]),
    {
      '@context': 'https://schema.org', '@type': 'WebPage', name: t.title, description: t.desc, url, inLanguage: 'ja',
      datePublished: PUBLISHED, dateModified: MODIFIED, publisher: ORG, primaryImageOfPage: ogImg,
      mainEntity: {
        '@type': 'DigitalDocument', name: `${t.save}（Excelのひな形）`, isAccessibleForFree: true, creator: ORG, inLanguage: 'ja',
        encoding: { '@type': 'MediaObject', contentUrl: `${URL0}/assets/templates/${t.slug}.xlsx`, encodingFormat: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
      },
    },
    faqLd(faq),
  ];
  const three = t.colsHead.length === 3;
  const main = `<article class="g-page t-page">
<section class="post-hero t-hero">
  <div class="wrap t-hero-in">
    <div>
      ${crumb(P, [['無料ひな形', './'], [t.name]])}
      <h1>${ph(t.h1)}</h1>
      <p class="g-lead">${og(t.lead)}</p>
      <div class="t-dl">
        ${dlBtn(P, t, 'Excelをダウンロード（無料）', 'btn-lg')}
        <p>登録なし・メールアドレスの入力なし<br>Excel形式（.xlsx）・${kb(t)}KB・マクロなし</p>
      </div>
    </div>
    <div class="t-vis t-vis--dup" aria-hidden="true">${img(P, `${t.slug}-card.webp`, '', false)}</div>
  </div>
</section>
<div class="t-shots">
${t.shots.map(([cap, wide], i) => `  <figure class="t-shot${wide ? ' t-shot--wide' : ''}">${wide ? '<div class="t-scroll" tabindex="0" role="region" aria-label="見本の画像（横に動かせます）">' : ''}${img(P, `${t.slug}-${i + 1}.webp`, `${t.name}のひな形：${cap}`)}${wide ? '</div>' : ''}<figcaption>${og(cap)}${wide ? '<span class="t-hint">横に動かせます</span>' : ''}</figcaption></figure>`).join('\n')}
</div>
<div class="post-body">
${t.intro ? `  <h2>${esc(t.intro[0])}</h2>\n  <p>${og(t.intro[1])}</p>\n` : ''}
  <h2><span class="ph">このひな形で</span><span class="ph">できること</span></h2>
${checks(t.can)}

  <h2>${ph(t.colsTitle)}</h2>
  <div class="tw"><table class="t-cols${three ? '' : ' t-cols--2'}">
    <thead><tr>${t.colsHead.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>
${t.cols.map(r => `      <tr><th scope="row">${esc(r[0])}</th><td>${og(r[1])}</td>${three ? `<td class="${r[2] === '自動' ? 'is-auto' : ''}">${esc(r[2])}</td>` : ''}</tr>`).join('\n')}
    </tbody>
  </table></div>

  <h2><span class="ph">使い方</span><span class="ph">（4ステップ）</span></h2>
${steps(t.steps)}

  <h2><span class="ph">よくある失敗と、</span><span class="ph">避け方</span></h2>
${checks(t.fails.map(([a, b], i) => [a, b, i]), 'g-check--warn').replace(/<dd>([^]*?)<\/dd>/g, (() => { let n = -1; return (m, inner) => { n++; const l = t.failLink; return l && l[0] === n ? `<dd>${esc(t.fails[n][1])}<a href="./${l[1]}.html">${esc(l[2])}</a>${esc(l[3])}</dd>` : m; }; })())}

  <h2><span class="ph">Excelのままでよい店、</span><span class="ph">システムに移す目安</span></h2>
  <div class="t-fork">
    <div><h3>${og('Excelのままで十分')}</h3><ul>${t.stay.map(x => `<li>${og(x)}</li>`).join('')}</ul></div>
    <div class="is-inv"><h3>${og('システムに移す時期')}</h3><ul>${t.move.map(x => `<li>${og(x)}</li>`).join('')}</ul></div>
  </div>
  <p>${og(t.product)}</p>
  <p class="t-next"><a href="${P}guide/${t.feature[0]}.html">${esc(t.feature[1])}</a></p>

  <h2>よくある質問</h2>
${faqHtml(faq)}

  <div class="t-dl t-dl--again">
    ${dlBtn(P, t, `${t.name}をダウンロード`)}
    <p>登録なしで、そのまま使えます。社内での書き換えは自由です。</p>
  </div>

  <h2>ほかのひな形</h2>
${tplRows(P, t.slug)}

${artList(P, t.articles)}
</div>
${ctaBox(P, '書き写す作業を、なくしたくなったら。', 'ミエルームの画面と機能をまとめた資料を、メールでお送りします。初期設定の代行にも対応しています。いまお使いのExcelからの移し方も、表の形を見てご案内します。')}
</article>`;
  write(`template/${t.slug}.html`, P, { url, title: t.title, description: t.desc, image: ogImg, ld }, main);
}

/* ---------- ひな形：一覧 ---------- */
function templateIndexPage() {
  const P = '../', url = `${URL0}/template/`, x = templateIndex, ogImg = `${URL0}/assets/templates/og/index.jpg`;
  const by = Object.fromEntries(templates.map(t => [t.slug, t]));
  const faq = [...x.faq, ...templateFaq];
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['無料ひな形', url]]),
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: x.title, description: x.desc, url, inLanguage: 'ja',
      datePublished: PUBLISHED, dateModified: MODIFIED, publisher: ORG,
      mainEntity: { '@type': 'ItemList', itemListElement: templates.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: `${t.save}（Excel）`, url: `${URL0}/template/${t.slug}.html` })) },
    },
    faqLd(faq),
  ];
  const main = `<article class="g-page t-page">
<section class="post-hero t-hero t-hero--index">
  <div class="wrap t-hero-in">
    <div>
      ${crumb(P, [['無料ひな形']])}
      <h1>${ph(x.h1)}</h1>
      <p class="g-lead">${og(x.lead)}</p>
      <p class="t-free">${['無料', '登録なし', 'マクロなし'].map(s => `<span>${s}</span>`).join('')}</p>
    </div>
    <div class="t-stack" aria-hidden="true">${['hankyo-kanrihyo', 'uriage-kanrihyo', 'moushikomi-kanrihyo'].map(s => img(P, `${s}-card.webp`, '', false)).join('')}</div>
  </div>
</section>
<div class="wrap t-list">
${templates.map((t, i) => `  <section class="t-item tpl-card" id="${t.slug}">
    <a class="t-item-img" href="./${t.slug}.html" tabindex="-1" aria-hidden="true">${img(P, `${t.slug}-card.webp`, '')}</a>
    <div class="t-item-body">
      <i>0${i + 1}</i>
      <h2><a href="./${t.slug}.html">${esc(t.name)}</a></h2>
      <p class="t-catch">${og(t.catch)}</p>
      <ul>${t.can.map(([c]) => `<li>${og(c)}</li>`).join('')}</ul>
      <div class="t-item-btn">${dlBtn(P, t, 'ダウンロード')}<a class="t-more" href="./${t.slug}.html">列の意味と使い方を見る</a></div>
    </div>
  </section>`).join('\n')}
</div>
<div class="post-body">
  <h2><span class="ph">迷ったら、</span><span class="ph">困りごとから</span></h2>
  <div class="tprows">
${x.pick.map(([q, s]) => `    <a class="tprow" href="./${s}.html"><b>${og(q)}</b><span>${esc(by[s].name)}</span></a>`).join('\n')}
  </div>

  <h2>よくある質問</h2>
${faqHtml(faq)}

  <h2><span class="ph">これから</span><span class="ph">開業する方へ</span></h2>
  <p>${og('免許の申請から営業開始までの流れと、開業の日までにそろえる仕組みを、ひとつのページにまとめています。')}</p>
  <p class="t-next"><a href="${P}kaigyo.html">賃貸仲介の開業ガイドを見る</a></p>
</div>
${ctaBox(P, '表が増えてきたら、ひとつの画面に。', '反響・接客・申込・入金・売上を、ひとつの画面でつなぐのがミエルームです。画面と機能をまとめた資料を、メールでお送りします。')}
</article>`;
  write('template/index.html', P, { url, title: x.title, description: x.desc, image: ogImg, ld, type: 'website' }, main);
}

/* ---------- 開業 ---------- */
function kaigyoPage() {
  const P = '', url = `${URL0}/kaigyo.html`, k = kaigyo;
  const by = Object.fromEntries(templates.map(t => [t.slug, t]));
  const src = key => `<a href="${SOURCES[key][1]}" target="_blank" rel="noopener">${SOURCES[key][2]}</a>`;
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['賃貸仲介の開業ガイド', url]]),
    {
      '@context': 'https://schema.org', '@type': 'Article', headline: k.title, description: k.desc, image: `${URL0}/assets/og-mieroom.png`,
      inLanguage: 'ja', mainEntityOfPage: url, datePublished: PUBLISHED, dateModified: MODIFIED,
      author: { '@type': 'Organization', name: '株式会社TENERAMENTE ミエルーム編集部', url: `${URL0}/about.html` }, publisher: ORG,
      citation: Object.values(SOURCES).map(s => s[1]),
    },
    faqLd(k.faq),
  ];
  const main = `<article class="g-page t-page">
<section class="post-hero t-hero">
  <div class="wrap t-hero-in">
    <div>
      ${crumb(P, [['開業する方へ']])}
      <h1>${ph(k.h1)}</h1>
      <p class="g-lead">${og(k.lead)}</p>
    </div>
    <div class="t-stack" aria-hidden="true"><img src="assets/guide/hankyo-top.webp" alt="" width="1400" height="875" decoding="async"><img src="assets/guide/uriage-top.webp" alt="" width="1400" height="875" decoding="async"><img src="assets/guide/moushikomi-list.webp" alt="" width="1400" height="875" decoding="async"></div>
  </div>
</section>
<div class="post-body">
  <div class="conclusion"><h4>開業までの順番</h4><p>${k.conclusion}</p></div>

  <h2><span class="ph">営業を始めるまでの、</span><span class="ph">6つの段階</span></h2>
${steps(k.flow)}

  <h2><span class="ph">かかるお金と、</span><span class="ph">日数の目安</span></h2>
  <div class="tw"><table class="t-cols">
    <thead><tr><th>項目</th><th>金額・日数</th><th>出典</th></tr></thead>
    <tbody>
${k.money.map(([a, b, c]) => `      <tr><th scope="row">${esc(a)}</th><td>${og(b)}</td><td>${src(c)}</td></tr>`).join('\n')}
    </tbody>
  </table></div>
  <div class="callout"><div class="ct"><span class="ci">!</span><span>窓口で、最新の内容を確かめてください</span></div><p>上の表は、${Object.values(SOURCES).map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join('と')}を、${esc(k.checked)}に確かめた内容です。手数料・日数・書類は、都道府県や時期によって違います。事務所の費用、入会金、広告費は含まれていません。</p></div>

  <h2><span class="ph">免許で</span><span class="ph">つまずきやすい所</span></h2>
${checks(k.trap, 'g-check--warn')}

  <h2><span class="ph">待っている間に、</span><span class="ph">管理の形を決めておく</span></h2>
  <p>${og('免許を待つ間は、営業ができません。この時間に、開業した日から毎日つける記録の形を決めておくと、最初の反響から数字が残ります。はじめは、次の5つの表で足ります。どれも無料のひな形があります。')}</p>
  <div class="tprows">
${k.prep.map(([a, b, s]) => `    <a class="tprow" href="template/${s}.html"><b>${esc(a)}：${esc(by[s].name)}</b><span>${og(b)}</span></a>`).join('\n')}
  </div>

  <h2><span class="ph">システムは、</span><span class="ph">いつ入れるか</span></h2>
  <div class="t-fork">
    <div><h3>${og('はじめはExcelで足りる')}</h3><ul><li>${og('1人で、反響も入金も覚えていられる')}</li><li>${og('使う媒体が1つか2つ')}</li><li>${og('あとから入る広告料が、ほとんど無い')}</li></ul></div>
    <div class="is-inv"><h3>${og('最初から入れたほうが早い')}</h3><ul><li>${og('開業の日から、人を雇う')}</li><li>${og('ポータルサイトを、複数使う')}</li><li>${og('営業時間の外の反響も、すぐ拾いたい')}</li><li>${og('2店舗目を、早めに出したい')}</li></ul></div>
  </div>
  <p>${og('ミエルームは、賃貸仲介の店舗を10店舗経営する会社が作った業務管理システムです。1店舗から使えて、反響・接客・申込・入金・売上がひとつの画面でつながります。Excelのひな形で始めて、件数が増えてから切り替えるときは、初期設定の代行もご相談いただけます。')}</p>
  <p class="t-next"><a href="features.html">できることを、画面つきで見る</a></p>

  <h2>よくある質問</h2>
${faqHtml(k.faq)}

${artList(P, k.articles, '開業の準備を、もっとくわしく')}
</div>
${ctaBox(P, '開業の日から、ひとつの画面で。', '1店舗から使えて、最短即日で始められます。画面と機能をまとめた資料を、メールでお送りします。')}
</article>`;
  write('kaigyo.html', P, { url, title: k.title, description: k.desc, image: `${URL0}/assets/og-mieroom.png`, ld }, main);
}

/* ---------- 会社情報と記事の作り方 ---------- */
function aboutPage() {
  const P = '', url = `${URL0}/about.html`, a = about;
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['会社情報と記事の作り方', url]]),
    {
      '@context': 'https://schema.org', '@type': 'AboutPage', name: a.title, description: a.desc, url, inLanguage: 'ja', dateModified: MODIFIED,
      mainEntity: {
        ...ORG, foundingDate: '2022-07-01', founder: { '@type': 'Person', name: '加藤 聖矢' },
        description: '賃貸仲介の店舗を10店舗経営し、賃貸仲介の業務管理システム「ミエルーム」を開発・提供する会社です。',
        address: { '@type': 'PostalAddress', addressCountry: 'JP', addressRegion: '愛知県', addressLocality: '名古屋市西区', streetAddress: '牛島町6-1 名古屋ルーセントタワー 40階' },
        publishingPrinciples: `${url}#rules`,
      },
    },
  ];
  const main = `<article class="g-page t-page">
<section class="post-hero t-hero">
  <div class="wrap t-hero-in">
    <div>
      ${crumb(P, [['会社情報と記事の作り方']])}
      <h1>${ph(a.h1)}</h1>
      <p class="g-lead">${og(a.lead)}</p>
    </div>
    <div class="t-vis" aria-hidden="true"><img src="assets/guide/moushikomi-list.webp" alt="" width="1400" height="875" decoding="async"></div>
  </div>
</section>
<div class="post-body">
  <h2>会社情報</h2>
  <div class="tw"><table class="t-cols t-cols--2"><tbody>
${a.company.map(([k, v]) => `    <tr><th scope="row">${esc(k)}</th><td>${og(v)}</td></tr>`).join('\n')}
  </tbody></table></div>
  <p class="t-next"><a href="../company.html">運営会社のサイトを見る</a></p>

  <h2><span class="ph">なぜ、賃貸仲介の会社が</span><span class="ph">作っているのか</span></h2>
${checks(a.why)}

  <h2 id="rules"><span class="ph">ブログの作り方</span></h2>
${steps(a.rules)}

  <h2>ミエルームについて</h2>
  <p>${og('反響・接客・申込・入金・売上から、契約書類、物確、LINE・SMSの追客、経理・勤怠・給与まで、賃貸仲介の仕事をひとつの画面にまとめた業務管理システムです。1店舗から使えます。')}</p>
  <div class="tprows">
    <a class="tprow" href="features.html"><b>機能一覧</b><span>${og('実際の画面で、できることを確かめる')}</span></a>
${HIKAKU_OPEN ? `    <a class="tprow" href="hikaku/"><b>不動産ツール比較</b><span>${og('業務管理・追客・業者間サイトなどを、公式サイトの情報で並べた表')}</span></a>\n` : ''}    <a class="tprow" href="template/"><b>無料のひな形</b><span>${og('申込・売上・反響の管理表と、来店アンケート')}</span></a>
  </div>
</div>
${ctaBox(P, 'ご質問は、資料請求のフォームから。', '「ご質問・ご要望」の欄に、いま困っていることをお書きください。資料は、メールでお送りします。')}
</article>`;
  write('about.html', P, { url, title: a.title, description: a.desc, image: `${URL0}/assets/og-mieroom.png`, ld, type: 'website' }, main);
}

/* ---------- SNSで共有されたときの画像（1200×630の JPEG） ---------- */
function makeOg() {
  const dir = path.join(TPL, 'og');
  fs.mkdirSync(dir, { recursive: true });
  const jobs = [...templates.map(t => ({ out: t.slug, src: `${t.slug}-1.webp`, name: t.name, sub: '賃貸仲介のExcelひな形（無料）' })),
    { out: 'index', src: 'moushikomi-kanrihyo-1.webp', name: 'エクセルひな形', sub: '賃貸仲介の管理表 5種類（無料）' }];
  const py = `
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
tpl, out, jobs = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
fd = os.path.expanduser('~/.teneramente/cover-tools/fonts/')
big = ImageFont.truetype(fd + 'ZenKakuGothicNew-Black.ttf', 84)
mid = ImageFont.truetype(fd + 'ZenKakuGothicNew-Bold.ttf', 32)
for j in jobs:
    c = Image.new('RGB', (1200, 630), '#0c1110'); d = ImageDraw.Draw(c)
    for x in range(0, 1200, 60): d.line([(x, 0), (x, 630)], fill='#151c1a')
    for y in range(0, 630, 60): d.line([(0, y), (1200, y)], fill='#151c1a')
    d.text((64, 58), j['sub'], font=mid, fill='#3ee6a8')
    d.text((60, 104), j['name'], font=big, fill='#ffffff')
    d.text((1140, 64), 'ミエルーム', font=mid, fill='#c3d6cf', anchor='ra')
    im = Image.open(os.path.join(tpl, j['src'])).convert('RGB')
    s = 0.86 if im.width > 1300 else 1.0
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    c.paste(im, (64, 252)); c.save(os.path.join(out, j['out'] + '.jpg'), 'JPEG', quality=84, optimize=True)
`;
  for (const cmd of ['python', 'python3']) {
    try { execFileSync(cmd, ['-c', py, TPL, dir, JSON.stringify(jobs)], { stdio: ['ignore', 'ignore', 'pipe'] }); return; } catch (e) { var err = e; }
  }
  console.warn('△ SNS用の画像を作れませんでした（Python/Pillow とカバー用のフォントが必要）:', String(err.stderr || err).slice(-200));
}

for (const t of templates) {
  if (t.steps.length !== 4) throw new Error(`${t.slug}: 使い方は4つにそろえてください（見出しが「4ステップ」のため）`);
  t.shots.forEach((_, i) => { if (!fs.existsSync(path.join(TPL, `${t.slug}-${i + 1}.webp`))) throw new Error(`見本画像がありません: ${t.slug}-${i + 1}.webp`); });
}
makeOg();
// フッターは無いページへのリンクを省くので、先に全部のファイルを置いてから、もう一度書く
for (let i = 0; i < 2; i++) { templates.forEach(templatePage); templateIndexPage(); kaigyoPage(); aboutPage(); }
console.log(`✓ ひな形 ${templates.length + 1}枚・開業・会社情報のページを出力しました`);
