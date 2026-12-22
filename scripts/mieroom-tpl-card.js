// 記事・機能ページの本文の下に出す「この内容に合う無料ひな形／開業ガイド」の帯（2026-12-23〜）
// 本文の途中には入れない（途中で自社の案内をしない決まりのため）。どの記事に何を出すかは RULES の上から順に、slug で決める。当たらない記事には出さない
const fs = require('fs');
const path = require('path');
const { esc } = require('./mieroom-text');
const { templates } = require('./mieroom-pages-data');

const DIR = path.join(__dirname, '..', 'mieroom', 'assets', 'templates');
const RULES = [
  [/kaigyo|dokuritsu/, 'kaigyo'],
  [/^(go-ad|keiyakukin|futai-shueki|kanri-gaisha-yaritori)/, 'ato-ad-nyukinhyo'],
  [/^(moushikomi|nyukyo-shinsa|hosho-gaisha|shinsa-tsuka|houjin-keiyaku|kyakuzuke|anken-status)/, 'moushikomi-kanrihyo'],
  [/^(month-end-closing|staff-visualization)$|uriage|kpi|soneki|buai|seiseki|keiri|nitenpome|fukusu-tenpo|tencho-maiasa|kyuyo/, 'uriage-kanrihyo'],
  [/^(lead-response-speed|media-roi)$|hankyo|tsuikyaku|kokokuhi|shitchu|eigyo-jikangai|kokyaku-kanrihyo|kokyaku-data|crm/, 'hankyo-kanrihyo'],
  [/raiten|sekkyaku|gakusei|gaikokujin|naiken-junbi/, 'raiten-enquete'],
];

function band(prefix, href, slug, small, title) {
  const b = fs.readFileSync(path.join(DIR, `${slug}-card.webp`));   // 幅と高さを HTML に書いて、読み込み中のガタつきを防ぐ
  const kind = b.toString('ascii', 12, 16);
  const [w, h] = kind === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return `  <a class="g-tpl" href="${prefix}${href}"><img src="${prefix}assets/templates/${slug}-card.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"><span><small>${esc(small)}</small><b>${esc(title)}</b></span></a>\n`;
}

/** slug のひな形の帯。無い slug なら空 */
function tplBand(prefix, slug, small = 'まずはExcelで始めたい方に') {
  const t = templates.find(x => x.slug === slug);
  return t ? band(prefix, `template/${slug}.html`, slug, small, `${t.name}のひな形（無料）`) : '';
}

/** 記事の slug から、合う帯を選ぶ */
function articleBand(prefix, articleSlug) {
  const hit = RULES.find(([re]) => re.test(articleSlug));
  if (!hit) return '';
  if (hit[1] === 'kaigyo') return band(prefix, 'kaigyo.html', 'moushikomi-kanrihyo', '免許の申請から、開業の日の準備まで', '賃貸仲介の開業ガイドを見る');
  return tplBand(prefix, hit[1], 'この記事とあわせて使える');
}

/** 手書きの記事（作り直さない7本）にも、同じ帯を入れる。印のあいだだけを書き換えるので、何度流しても同じ */
function applyHandmade(articlesDir, slugs) {
  let n = 0;
  for (const slug of slugs) {
    const f = path.join(articlesDir, `${slug}.html`), html = fs.readFileSync(f, 'utf8'), nl = html.includes('\r\n') ? '\r\n' : '\n';
    const b = articleBand('../', slug).trim();
    let out = html.replace(/[ \t]*<!--TPL-BAND-->[\s\S]*?<!--\/TPL-BAND-->\r?\n/, '');
    if (b) out = out.replace(/([ \t]*<div class="post-tags">)/, (m) => { n++; return `  <!--TPL-BAND-->${b}<!--/TPL-BAND-->${nl}${m}`; });
    if (out !== html) fs.writeFileSync(f, out);
  }
  return n;
}

module.exports = { tplBand, articleBand, applyHandmade };
