// ミエルームHPの生成ページの骨格（head・ヘッダー・フッター）。機能ページ（build-mieroom-guide.js）と、ひな形・開業・会社情報（build-mieroom-pages.js）が使う
// ・メニューとフッターの列の中身は mieroom-popular.js が入れ替えるので、ここの <nav> と foot-cols は置き場所の印だけ
// ・検索向けURLは https://mieroom.cloud/…。data-moved の2行は、旧URL（teneramente.jp/mieroom/…）から移すためのもの（公開用の一式を作るときに外れる）
const { esc, og, pageTitle } = require('./mieroom-text');

/** o: { prefix, url, title, description, image, ld, css, type } */
function top(o) {
  const P = o.prefix;
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<script data-moved>if(location.hostname==='teneramente.jp'){var p=location.pathname;if(p.indexOf('/mieroom')===0)p=p.slice(8)||'/';location.replace('https://mieroom.cloud'+p+location.search+location.hash)}</script>
<meta http-equiv="refresh" content="0;url=${o.url}" data-moved>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(pageTitle(o.title))}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${o.url}">
<meta property="og:type" content="${o.type || 'article'}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${o.url}">
<meta property="og:site_name" content="ミエルーム">
<meta property="og:image" content="${o.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=Zen+Kaku+Gothic+New:wght@500;700;900&family=Oswald:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${P}assets/site.css">
<script src="${P}assets/bp-bg.js" defer></script>
<script src="${P}assets/fx.js" defer></script>
<link rel="stylesheet" href="${P}assets/guide.css">${(o.css || []).map(f => `\n<link rel="stylesheet" href="${P}assets/${f}">`).join('')}
<link rel="icon" type="image/png" href="${P}assets/logo-mark-sm.png">
<link rel="apple-touch-icon" href="${P}assets/logo-mark-sm.png">
<script type="application/ld+json">${JSON.stringify(o.ld).replace(/</g, '\\u003c')}</script>
<style id="mp-nav-fit">
/* 狭い画面ではヘッダーのボタンを小さくして、右にはみ出さないようにする */
@media (max-width: 640px) {
  .nav-cta { gap: 6px; }
  .nav-cta .btn { padding: 9px 11px; font-size: 13px; }
}
</style>
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <a class="brand" href="${P}index.html">
      <img class="logo" src="${P}assets/logo-mark-sm.webp" alt="ミエルーム">
      <span class="name"><b>ミエ</b><i>ルーム</i></span>
    </a>
    <nav class="nav-links"></nav>
    <div class="nav-cta">
      <a class="btn btn-ghost" href="https://app.mieroom.cloud/app-login" style="border-color:transparent;opacity:.8">ログイン</a>
      <a class="btn btn-doc" href="${P}request.html"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>資料請求</a>
      <a class="btn btn-line btn-line-sub" href="https://line-harness.teneramente0701.workers.dev/r/lp" target="_blank" rel="noopener"><svg class="ico" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.5 2 2 5.7 2 10.3c0 4.1 3.6 7.5 8.5 8.1.3.1.8.2.9.5.1.3.1.7 0 1l-.1.8c-.1.4-.4 1.5 1.3.8s8.9-5.2 12.1-9c2.2-2.4-1.2-10.3-12.7-10.3Z"/></svg>LINEで相談</a>
    </div>
  </div>
</header>
`;
}

function bottom(prefix) {
  const P = prefix;
  return `<footer class="site">
  <div class="wrap">
    <div class="foot-top">
      <div class="foot-brand">
        <div class="foot-logo">
          <img src="${P}assets/logo-mark-sm.webp" alt="ミエルーム" loading="lazy">
          <span class="name">ミ<b>エ</b>ルーム</span>
        </div>
        <p>${og('反響・接客・売上・申込・契約書類から物件入力・業者間サイト連携・LINE追客・経理まで、40以上の機能をひとつに。1〜複数店舗の賃貸仲介会社に特化した業務管理システムです。')}</p>
      </div>
      <div class="foot-cols"></div>
    </div>
    <div class="foot-bottom">© 2026 ミエルーム. All rights reserved.</div>
  </div>
</footer>
<script src="${P}assets/site.js"></script>
<script src="${P}assets/guide.js" defer></script>
<script src="${P}../assets/milpage.js" async></script>
<script src="/assets/analytics.js" defer data-analytics></script>
</body>
</html>
`;
}

module.exports = { top, bottom };
