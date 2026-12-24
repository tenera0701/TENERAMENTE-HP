// 記事・機能ページの本文の下に出す「この内容に合う無料ひな形／開業ガイド」の帯（2026-12-23〜）
// 本文の途中には入れない（途中で自社の案内をしない決まりのため）。どの記事に何を出すかは RULES の上から順に、slug で決める。当たらない記事には出さない
const fs = require('fs');
const path = require('path');
const { esc } = require('./mieroom-text');
const { templates } = require('./mieroom-pages-data');
const { HIKAKU_OPEN } = require('./mieroom-hikaku-switch');

const DIR = path.join(__dirname, '..', 'mieroom', 'assets', 'templates');
const RULES = [
  [/kaigyo|dokuritsu/, 'kaigyo'],
  [/^(go-ad|keiyakukin|futai-shueki|kanri-gaisha-yaritori)/, 'ato-ad-nyukinhyo'],
  [/^(moushikomi|nyukyo-shinsa|hosho-gaisha|shinsa-tsuka|houjin-keiyaku|kyakuzuke|anken-status)/, 'moushikomi-kanrihyo'],
  [/^(month-end-closing|staff-visualization)$|uriage|kpi|soneki|buai|seiseki|keiri|nitenpome|fukusu-tenpo|tencho-maiasa|kyuyo/, 'uriage-kanrihyo'],
  [/^(lead-response-speed|media-roi)$|hankyo|tsuikyaku|kokokuhi|shitchu|eigyo-jikangai|kokyaku-kanrihyo|kokyaku-data|crm/, 'hankyo-kanrihyo'],
  [/raiten|sekkyaku|gakusei|gaikokujin|naiken-junbi/, 'raiten-enquete'],
];

// 記事の下に出す「この記事に近い不動産ツールの比較」（2026-12-24〜）。上から順に見て、最初に当たった1つ。本文の途中には入れない
const HIKAKU = [
  [/^bukken-converter-hikaku$/, null],
  [/converter|nyuko|bukken-data|niju-nyuryoku/, 'articles/bukken-converter-hikaku.html', '物件コンバーターを、公式サイトの情報で比べる'],
  [/gyoshakan|bukkaku|keisai-bukken|kagi-kanri|kanri-gaisha/, 'hikaku/gyoshakan-site.html', '業者間サイトの違いと、使い分けを比べる'],
  [/madorizu|zumen|shashin/, 'hikaku/madorizu-maisoku.html', '間取り図・マイソクの作成ソフトを比べる'],
  [/(^|-)ai-|shokaibun/, 'hikaku/ai-tool.html', '不動産のAIツールを、仕事別に比べる'],
  [/denshi|moushikomi|keiyakusho|hosho-gaisha|shinsa|houjin-keiyaku|online-naiken/, 'hikaku/denshi-moushikomi-keiyaku.html', '電子申込・電子契約のシステムを比べる'],
  [/tsuikyaku|crm|kokyaku-|kokyaku$|shitchu|repeat|tantou-hikitsugi/, 'hikaku/kokyaku-tsuikyaku.html', '追客システム・顧客管理ツールを比べる'],
  [/hankyo|lead-response|media-roi|jikangai|raiten/, 'hikaku/hankyo-kanri.html', '賃貸の反響管理システムを比べる'],
  [/system|tool|ichigen|excel|dx|uriage|kpi|kaigyo|fukusu|month-end|staff-visualization|keiri|kyuyo|gyomu|nyukin|go-ad|buai|soneki|tencho|zokujinka|seiseki|anken-status/, 'compare.html', '賃貸仲介の業務管理システムを比べる'],
];
function hikakuBand(prefix, articleSlug) {
  if (!HIKAKU_OPEN) return '';   // 比較を非公開にしているあいだは、帯も出さない
  const hit = HIKAKU.find(([re]) => re.test(articleSlug));
  if (!hit || !hit[1]) return '';
  return `  <a class="g-tpl g-tpl--hk" href="${prefix}${hit[1]}"><span><small>不動産ツール比較（各社の公式サイトで確認）</small><b>${esc(hit[2])}</b></span></a>\n`;
}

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

/** 記事の下の帯：ひな形・開業ガイドと、不動産ツールの比較 */
const articleBand = (prefix, articleSlug) => tplArticleBand(prefix, articleSlug) + hikakuBand(prefix, articleSlug);
/** 記事の slug から、合うひな形の帯を選ぶ */
function tplArticleBand(prefix, articleSlug) {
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
