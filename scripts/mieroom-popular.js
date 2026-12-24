// ミエルームHPの全ページで共通のメニュー（ヘッダー）とフッターを、1か所から入れる（2026-12-23〜）
// ・メニューの並び … NAV、フッターの列 … footCols、「おすすめの記事」… LIST。ここだけ直して node scripts/build-mieroom.js を実行すると、全ページが入れ替わる
// ・各ページの <nav class="nav-links"> と <div class="foot-cols"> の中身は、このファイルの内容で上書きされる（ページの側を直しても戻る）
// ・「おすすめの記事」は編集部の選定。閲覧数の裏付けが無いので「よく読まれている」とは書かない（GA4 にデータが溜まったら実績で選び直す）
//   目的は、Google がまだ読みに来ていない記事へ全ページからリンクを張り、読みに来る順番を上げること（2026-12-18〜）
// ・狭い画面で開くメニュー（右上の2本線）は assets/fx.js が、ここで入れた <nav class="nav-links"> から作る
const fs = require('fs');
const path = require('path');
const { HIKAKU_OPEN } = require('./mieroom-hikaku-switch');   // 不動産ツール比較を出すか（今は非公開）

const LINE = 'https://line-harness.teneramente0701.workers.dev/r/lp';

// [見出し, mieroom/ からの場所, 現在地の印に使う名前]
const NAV = [
  ['機能一覧', 'features.html', 'features'],
  ...(HIKAKU_OPEN ? [['ツール比較', 'hikaku/', 'compare']] : []),
  ['無料ひな形', 'template/', 'template'],
  ['開業する方へ', 'kaigyo.html', 'kaigyo'],
  ['ブログ', 'blog.html', 'blog'],
  ['よくある質問', 'index.html#faq', 'faq'],
];

// [フッターに出す短い名前, mieroom/ からの場所]
const LIST = [
  ['追客メールの例文', 'articles/tsuikyaku-mail-reibun.html'],
  ['業者間サイトの使い分け', 'articles/gyoshakan-site-tsukaiwake.html'],
  ['一元管理システムの選び方', 'articles/chintai-ichigen-kanri-system.html'],
  ['申込管理システムの選び方', 'articles/moushikomi-kanri-system-erabikata.html'],
  ['反響管理システムの選び方', 'articles/hankyo-kanri-system-erabikata.html'],
  ['売上管理ソフトの選び方', 'articles/uriage-kanri-soft-erabikata.html'],
  ['追客システムの選び方', 'articles/tsuikyaku-system-erabikata.html'],
  ['後ADの未入金を防ぐ管理表', 'articles/go-ad-nyukin-kanrihyo.html'],
  ...(HIKAKU_OPEN ? [] : [['物件コンバーター比較15選', 'articles/bukken-converter-hikaku.html']]),   // 比較を出しているあいだは、下の HIKAKU の列に載る。他社を並べた記事なので、いちばん後ろに置く（2026-12-24）
];

// 「不動産ツール比較」の列（2026-12-24〜。中身は scripts/mieroom-hikaku-data.js）
const HIKAKU = [
  ['比較の一覧', 'hikaku/'],
  ['業務管理システム', 'compare.html'],
  ['顧客管理・追客システム', 'hikaku/kokyaku-tsuikyaku.html'],
  ['反響管理システム', 'hikaku/hankyo-kanri.html'],
  ['業者間サイト・物確', 'hikaku/gyoshakan-site.html'],
  ['物件コンバーター', 'articles/bukken-converter-hikaku.html'],
  ['電子申込・電子契約', 'hikaku/denshi-moushikomi-keiyaku.html'],
  ['間取り図・マイソク作成', 'hikaku/madorizu-maisoku.html'],
  ['不動産のAIツール', 'hikaku/ai-tool.html'],
];

const FEATURES = [
  ['機能一覧', 'features.html'],
  ['申込・入金管理', 'guide/moushikomi-nyukin.html'],
  ['売上管理', 'guide/uriage-kanri.html'],
  ['反響分析', 'guide/hankyo-bunseki.html'],
  ['接客管理', 'guide/sekkyaku-kanri.html'],
  ['成績の可視化', 'guide/seiseki-kashika.html'],
  ['SMS・AI追客', 'guide/sms-tsuikyaku.html'],
  ['物確・掲載ウォッチ', 'guide/bukkaku.html'],
  ['契約書類の自動作成', 'guide/keiyaku-shorui.html'],
];
const TEMPLATES = [
  ['ひな形の一覧', 'template/'],
  ['申込管理表', 'template/moushikomi-kanrihyo.html'],
  ['後ADの入金表', 'template/ato-ad-nyukinhyo.html'],
  ['売上管理表', 'template/uriage-kanrihyo.html'],
  ['反響管理表', 'template/hankyo-kanrihyo.html'],
  ['来店アンケート', 'template/raiten-enquete.html'],
  ['開業する方へ', 'kaigyo.html'],
];

// prefix: そのページから mieroom/ の直下への道のり（直下のページは ''、articles/・guide/・template/・hikaku/ は '../'）
function link(prefix, isTop) {
  return (label, href, cls) => {
    let url, extra = '';
    if (/^https?:/.test(href)) { url = href; extra = ' target="_blank" rel="noopener"'; }
    else if (isTop && href.startsWith('index.html#')) url = href.slice('index.html'.length);
    else url = prefix + href;
    return `<a href="${url}"${cls ? ` class="${cls}" aria-current="page"` : ''}${extra}>${label}</a>`;
  };
}

function navHtml(prefix, key) {
  const a = link(prefix, key === 'top');
  return `<nav class="nav-links" aria-label="メニュー">
${NAV.map(([label, href, k]) => `      ${a(label, href, k === key ? 'on' : '')}`).join('\n')}
    </nav>`;
}

function footCols(prefix, key, root) {
  const a = link(prefix, key === 'top');
  const has = href => !root || /^https?:|^\.\.\//.test(href) || fs.existsSync(path.join(root, href.replace(/#.*$/, '')));
  const col = (title, items, cls) => `        <div${cls ? ` class="${cls}"` : ''}>
          <h4>${title}</h4>
${items.filter(([, href]) => has(href)).map(([label, href]) => `          ${a(label, href)}`).join('\n')}
        </div>`;
  return `<div class="foot-cols${HIKAKU_OPEN ? ' six' : ''}">
${col('機能', FEATURES)}
${HIKAKU_OPEN ? col('不動産ツール比較', HIKAKU) + '\n' : ''}${col('無料ひな形・開業', TEMPLATES)}
${col('おすすめの記事', LIST, 'foot-pop')}
${col('ご検討中の方', [
    ['資料請求・お問い合わせ', 'request.html'],
    ['オンライン説明の予約', 'reserve.html'],
    ['LINEで相談', LINE],
    ['よくある質問', 'index.html#faq'],
    ['ブログ', 'blog.html'],
  ])}
${col('会社', [
    ['会社情報と記事の作り方', 'about.html'],
    ['運営会社 TENERAMENTE', '../index.html'],
    ['プライバシーポリシー', '../privacy.html'],
    ['利用規約', 'https://app.mieroom.cloud/terms'],
  ])}
      </div>`;
}

// 開きタグの位置から、対応する閉じタグの後ろの位置を返す（div の入れ子を数える）
function endOfDiv(html, open) {
  const re = /<div\b|<\/div>/g;
  re.lastIndex = open + 1;
  let depth = 1, m;
  while ((m = re.exec(html))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}

// そのページがメニューのどこに当たるか（canonical から決める）
function keyOf(html) {
  const m = html.match(/<link rel="canonical" href="https:\/\/mieroom\.cloud\/([^"]*)"/);
  const p = m ? m[1] : null;
  if (p === null) return '';
  if (p === '' || p === 'index.html') return 'top';
  if (/^(guide\/|features\.html)/.test(p)) return 'features';
  if (/^(articles\/|blog\.html)/.test(p)) return 'blog';
  if (/^template\//.test(p)) return 'template';
  if (/^hikaku\//.test(p)) return 'compare';
  return (p.match(/^(compare|kaigyo)\.html/) || [])[1] || '';
}

// メニューとフッターの列を、今の内容に入れ替える
function inject(html, prefix, root) {
  const key = keyOf(html);
  let out = html.replace(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/, () => navHtml(prefix, key));
  const open = out.search(/<div class="foot-cols[^"]*">/);
  if (open >= 0) {
    const end = endOfDiv(out, open);
    if (end > 0) out = out.slice(0, open) + footCols(prefix, key, root) + out.slice(end);
  }
  return out;
}

// mieroom/ の中の、フッターがある全ページに入れる（転送だけの古いページ・下書き・公開用の写しは除く）
function applyAll(root) {
  const targets = [];
  const add = (dir, prefix) => {
    const d = path.join(root, dir);
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).filter(f => /^[a-z0-9-]+\.html$/.test(f)).forEach(f => targets.push([path.join(d, f), prefix]));
  };
  add('', ''); add('articles', '../'); add('guide', '../'); add('template', '../'); add('hikaku', '../');
  let n = 0;
  targets.forEach(([file, prefix]) => {
    const html = fs.readFileSync(file, 'utf8');
    if (!html.includes('<div class="foot-cols')) return;
    const out = inject(html, prefix, root);
    if (out !== html) { fs.writeFileSync(file, out, 'utf8'); }
    n++;
  });
  return n;
}

module.exports = { NAV, LIST, inject, applyAll };
