// ミエルームHPの全ページのフッターに「おすすめの記事」の列を入れる（2026-12-18〜。編集部の選定。閲覧数の裏付けが無いので「よく読まれている」とは書かない。GA4 にデータが溜まったら実績で選び直す）
// 目的: Google がまだ読みに来ていない記事（Search Console の「検出 - インデックス未登録」）へ、全ページからリンクを張って
//       読みに来る順番を上げる。導入を考えている人が読む「選び方・比較」の記事を並べる。
// 並びを変えるときは LIST だけ直して node scripts/build-mieroom.js を実行する（全ページの列が入れ替わる）。
const fs = require('fs');
const path = require('path');

// [フッターに出す短い名前, mieroom/ からの場所]
const LIST = [
  ['業務管理システム比較8選', 'compare.html'],
  ['物件コンバーター比較15選', 'articles/bukken-converter-hikaku.html'],
  ['一元管理システムの選び方', 'articles/chintai-ichigen-kanri-system.html'],
  ['申込管理システムの選び方', 'articles/moushikomi-kanri-system-erabikata.html'],
  ['反響管理システムの選び方', 'articles/hankyo-kanri-system-erabikata.html'],
  ['売上管理ソフトの選び方', 'articles/uriage-kanri-soft-erabikata.html'],
  ['追客システムの選び方', 'articles/tsuikyaku-system-erabikata.html'],
  ['後ADの未入金を防ぐ管理表', 'articles/go-ad-nyukin-kanrihyo.html'],
];
const START = '<!--popular-->', END = '<!--/popular-->';

// prefix: そのページから mieroom/ の直下への道のり（直下のページは ''、articles/ と guide/ は '../'）
function block(prefix, root) {
  const links = LIST
    .filter(([, href]) => !root || fs.existsSync(path.join(root, href)))
    .map(([label, href]) => `          <a href="${prefix}${href}">${label}</a>`).join('\n');
  return `${START}
        <div class="foot-pop">
          <h4>おすすめの記事</h4>
${links}
        </div>
        ${END}`;
}

// html の .foot-cols の最後の列として入れる（入っていれば中身だけ入れ替える）
function inject(html, prefix, root) {
  const b = block(prefix, root);
  if (html.includes(START) && html.includes(END)) {
    return html.replace(new RegExp(START + '[\\s\\S]*?' + END.replace(/\//g, '\\/')), () => b);
  }
  const open = html.indexOf('<div class="foot-cols">');
  if (open < 0) return html;
  // 対応する閉じタグを、div の入れ子を数えて探す
  const re = /<div\b|<\/div>/g;
  re.lastIndex = open + 1;
  let depth = 1, m;
  while ((m = re.exec(html))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) {
      return html.slice(0, m.index) + '  ' + b + '\n      ' + html.slice(m.index);
    }
  }
  return html;
}

// mieroom/ の中の、フッターがある全ページに入れる（転送だけの古いページ・下書き・公開用の写しは除く）
function applyAll(root) {
  const targets = [];
  const add = (dir, prefix) => {
    const d = path.join(root, dir);
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).filter(f => /^[a-z0-9-]+\.html$/.test(f)).forEach(f => targets.push([path.join(d, f), prefix]));
  };
  add('', ''); add('articles', '../'); add('guide', '../');
  let n = 0;
  targets.forEach(([file, prefix]) => {
    const html = fs.readFileSync(file, 'utf8');
    if (!html.includes('<div class="foot-cols">')) return;
    const out = inject(html, prefix, root);
    if (out !== html) { fs.writeFileSync(file, out, 'utf8'); }
    n++;
  });
  return n;
}

module.exports = { LIST, block, inject, applyAll };
