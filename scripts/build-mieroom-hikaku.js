/**
 * ミエルームHPの「不動産ツール比較」（mieroom/hikaku/ と mieroom/compare.html）を作る（2026-12-24〜）
 * ------------------------------------------------------------------
 *   事実  : data/hikaku/*.json（各社の公式サイトに書いてあることだけ。1つずつ、公式の文字とURLを証拠として持つ）
 *   文章  : scripts/mieroom-hikaku-data.js（題名・選び方・質問・ミエルームの行）
 *   見た目: mieroom/assets/hikaku.css・hikaku.js（絞り込み）
 *   出力  : mieroom/hikaku/*.html・mieroom/compare.html・SNS用の画像 mieroom/assets/hikaku/*.jpg
 *
 * 使い方: node scripts/build-mieroom-hikaku.js → build-mieroom.js → build-index.js
 * 事実の見直し: python scripts/check-mieroom-hikaku.py（公式サイトを開き直して、証拠の文字が今もあるかを調べる）→ くわしい決まりは docs/mieroom-blog.md 12章
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { esc, og } = require('./mieroom-text');
const shell = require('./mieroom-shell');
const { inject } = require('./mieroom-popular');
const { PAGES: ALL, HUB, PAIR, MIEROOM, MODIFIED, CHECKED_JA, YM } = require('./mieroom-hikaku-data');
const PAGES = ALL.filter(p => p.order.length);
const { HIKAKU_OPEN } = require('./mieroom-hikaku-switch');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'mieroom');
const DATA = path.join(ROOT, 'data', 'hikaku');
const OGDIR = path.join(SITE, 'assets', 'hikaku');
const URL0 = 'https://mieroom.cloud';
const PUBLISHED = '2026-12-24';
const NONE = '記載なし';

/* ---------- 非公開のあいだ（mieroom-hikaku-switch.js が false）: 同じURLに「機能一覧へ送るだけのページ」を置いて終わる ---------- */
if (!HIKAKU_OPEN) {
  const files = ['compare.html', 'hikaku/index.html', ...PAGES.filter(p => !p.out).map(p => `hikaku/${p.slug}.html`), `hikaku/${PAIR.slug}.html`];
  files.forEach(f => {
    const to = `${f.includes('/') ? '../' : ''}features.html`;
    fs.mkdirSync(path.dirname(path.join(SITE, f)), { recursive: true });
    fs.writeFileSync(path.join(SITE, f), `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="robots" content="noindex">
<title>ミエルーム</title>
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace('${to}');</script>
</head><body><a href="${to}">ミエルームの機能一覧へ</a></body></html>
`, 'utf8');
  });
  console.log(`✓ 不動産ツール比較は非公開です。${files.length}ページを「機能一覧」へ送る形にしました（戻すときは scripts/mieroom-hikaku-switch.js）`);
  process.exit(0);
}

const ph = list => list.map(t => `<span class="ph">${esc(t)}</span>`).join('');
const DOC = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
const ORG = { '@type': 'Organization', '@id': `${URL0}/#org`, name: '株式会社TENERAMENTE', url: 'https://teneramente.jp/' };
const AUTHOR = { '@type': 'Organization', name: '株式会社TENERAMENTE ミエルーム編集部', url: `${URL0}/about.html` };

/* ---------- 事実を読む ---------- */
const cache = {};
function load(cat) {
  if (cache[cat]) return cache[cat];
  const d = JSON.parse(fs.readFileSync(path.join(DATA, `${cat}.json`), 'utf8'));
  return (cache[cat] = d.services);
}
const val = f => (f && f.value && f.value !== NONE ? f.value : '');
/** 絞り込みに使う「対応している」の印。no: true は「無い」「開発中」と公式に書いてある項目（表には出すが、絞り込みには当てない） */
const has = f => !!val(f) && !f.no;
/** 名前の中の SP-R のような英数字の並びを、途中で折らない */
// 折り返してよいのは、字の種類が変わる所（漢字とカタカナ・英字と日本語）と、括弧の前・中点のあとだけ。「カナリークラウ／ド」のような割れ方を防ぐ（CSS は word-break:keep-all）
const KANA = '\\u30a1-\\u30fa', JA = '\\u3041-\\u309f\\u4e00-\\u9fff々';
const CUT = new RegExp(`(?<=[${KANA}]ー?)(?=[${JA}])|(?<=[${JA}]ー?)(?=[${KANA}])|(?<=[A-Za-z0-9])(?=[${KANA}${JA}])|(?<=[${KANA}${JA}ー])(?=[A-Za-z0-9])|(?<=[^\\s（])(?=（)|(?<=[・／])`, 'g');
const LONG = ['バーチャル|ホーム|ステージング|セルフ', 'レリーズ|プラットフォーム', 'アット!ビービー', 'マイソク|メーカー', '電子契約は|連携'];   // 長い名前は、切ってよい所を決めておく（| はいつでも、! はスマホだけ）
const cut = s => LONG.reduce((t, w) => t.replace(w.replace(/[|!]/g, ''), w.replace(/\|/g, '\u0001').replace(/!/g, '\u0002')), String(s).replace(CUT, '\u0001'));
const nm = s => esc(cut(s)).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, '<span class="nb">$&</span>').replace(/\u0001/g, '<wbr>').replace(/\u0002/g, '<wbr class="s">');
/** そのページに並べるサービス。order の型の順 → 名前の順（当社はいつも先頭） */
function servicesOf(pg) {
  let list = [];
  for (const c of pg.from) list = list.concat(load(c).filter(s => !list.some(x => x.id === s.id)));
  if (pg.need) list = list.filter(s => pg.need.some(k => val(s.facts[k])));
  if (pg.only) list = pg.only.map(id => list.find(s => s.id === id)).filter(Boolean);
  if (pg.skip) list = list.filter(s => !pg.skip.includes(s.id));
  list = list.map(s => ({ ...s, type: (pg.types && pg.types[s.id]) || s.type, summary: (pg.summaries && pg.summaries[s.id]) || s.summary, good_for: (pg.fits && pg.fits[s.id]) || s.good_for }));
  const idx = t => { const i = pg.order.findIndex(([name]) => name === t); if (i < 0) throw new Error(`${pg.slug}: 型「${t}」が order にありません`); return i; };
  list.sort((a, b) => idx(a.type) - idx(b.type) || a.name.localeCompare(b.name, 'ja'));
  const me = MIEROOM[pg.slug];
  return me ? [{ id: 'mieroom', me: true, name: 'ミエルーム', company: '株式会社TENERAMENTE', official: '../index.html', target: ['賃貸仲介'], ...me }, ...list] : list;
}
const countOf = pg => servicesOf(pg).length;
const fill = (s, n) => String(s).replace(/\{n\}/g, n).replace(/\{ym\}/g, YM).replace(/\{date\}/g, CHECKED_JA);

/* ---------- 部品 ---------- */
const crumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const plain = s => String(s).replace(/<[^>]+>/g, '');
const faqLd = faq => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) });
const crumb = (P, items) => `<nav class="crumb" aria-label="パンくずリスト"><a href="${P}index.html">ホーム</a>${items.map(([n, h]) => `<span class="sep">/</span>${h ? `<a href="${h}">${esc(n)}</a>` : `<span>${esc(n)}</span>`}`).join('')}</nav>`;
/** 文章。リンクや強調の HTML を含むときはそのまま、含まないときは行末の1文字落ちを防ぐ */
const tx = s => (/<[a-z]/.test(s) ? s : og(s));
const faqHtml = faq => faq.map(([q, a]) => `    <details class="faq"><summary>${esc(q)}</summary><div class="faq-a">${tx(a)}</div></details>`).join('\n');
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
const ctaBox = (P, title, text) => `<div class="inline-cta">
  <div class="box">
    <div>
      <h3>${og(title)}</h3>
      <p>${og(text)}</p>
    </div>
    <div class="cta-pair"><a class="btn btn-doc" href="${P}request.html">${DOC}資料請求（無料）</a><a class="btn btn-ghost" href="https://app.mieroom.cloud/apply" target="_blank" rel="noopener">無料デモアカウント発行</a><a class="cta-res" href="${P}reserve.html">オンライン説明を予約する</a></div>
  </div>
</div>`;
/** 運営が当社であることの説明。mine=false は、当社のサービスが表に無いページ */
const disclose = (mine = true) => `<p class="hk-who"><b>作っている会社について</b>この比較は、賃貸仲介の業務管理システム「ミエルーム」を提供する株式会社TENERAMENTEが作っています。<strong>ミエルームは当社のサービスです${mine ? '' : '（このページの表には入っていません）'}。</strong>各社の情報は、${CHECKED_JA}に公式サイトで確かめた内容だけを載せています。他社から掲載の費用は受け取っていません。機能や料金は変わることがあるので、決める前に公式サイトで最新の内容をご確認ください。</p>`;

function artList(P, slugs) {
  return `<ul class="hk-arts">\n${slugs.map(s => {
    const f = path.join(SITE, 'posts', s + '.md');
    const m = fs.readFileSync(f, 'utf8').match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    return `      <li><a href="${P}articles/${s}.html">${esc(JSON.parse('"' + m[1] + '"'))}</a></li>`;
  }).join('\n')}\n    </ul>`;
}
const pageHref = (P, pg) => P + (pg.out || `hikaku/${pg.slug}.html`);
/** ほかの比較ページへの行 */
const others = (P, skip) => `<div class="hk-links">
${[...PAGES, ...(PAIR.h1 ? [PAIR] : [])].filter(p => p.slug !== skip).map(p => `      <a href="${pageHref(P, p)}"><b>${esc(p.short)}</b><span>${esc(p.short2)}</span></a>`).join('\n')}
      <a href="${P}articles/bukken-converter-hikaku.html"><b>物件コンバーター</b><span>ポータルへの一括入稿</span></a>
    </div>`;

function write(rel, P, head, main) {
  const html = inject(shell.top({ prefix: P, css: ['hikaku.css'], ...head }) + main + `\n<script src="${P}assets/hikaku.js" defer></script>\n` + shell.bottom(P), P, SITE).replace(/\{P\}/g, P);
  const out = path.join(SITE, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html, 'utf8');
}

/* ---------- 早見表 ---------- */
const cell = f => (val(f) ? `<td>${og(val(f))}</td>` : '<td class="is-none"><span title="公式サイトで記載を見つけられなかった項目です">—</span></td>');
const priceOf = s => (val(s.price) ? esc(val(s.price)) : '公式サイトに金額の記載なし');
const trialOf = s => (val(s.trial) ? esc(val(s.trial)) : '—');
const targets = ['賃貸仲介', '売買仲介', '賃貸管理'];
function table(pg, list) {
  const cols = pg.cols || Object.keys(load(pg.from[0])[0].facts);
  const chip = pg.chip || {};   // 絞り込みのボタンの名前。null にした項目はボタンを出さない
  const keys = cols.map((c, i) => [i, c]).filter(([, c]) => { if (chip[c] === null) return false; const n = list.filter(s => has(s.facts[c])).length; return n >= 2 && n < list.length; });
  const tg = pg.noTarget ? [] : targets.filter(t => { const n = list.filter(s => (s.target || []).includes(t) || (s.target || []).includes('共通')).length; return n >= 2 && n < list.length; });
  const short = c => chip[c] || c;
  return `<div class="hk-filter" data-hk-filter hidden>
      <p><b>条件で絞り込む</b><span data-hk-count aria-live="polite">${list.length}件を表示中</span></p>
      <div class="hk-chips">
${keys.map(([i, c]) => `        <button type="button" aria-pressed="false" data-f="c${i}">${esc(short(c))}</button>`).join('\n')}${tg.length ? `\n        <i aria-hidden="true"></i>\n${tg.map(t => `        <button type="button" aria-pressed="false" data-f="t${targets.indexOf(t)}">${t}で使う</button>`).join('\n')}` : ''}
        <button type="button" class="hk-clear" data-clear hidden>すべて表示に戻す</button>
      </div>
    </div>
    <p class="hk-hint hk-hint--all">表は横に動かせます。名前を押すと、くわしい説明に移ります。</p>
    <div class="hk-scroll" tabindex="0" role="region" aria-label="${esc(pg.short)}の比較表（横に動かせます）">
      <table class="hk-table">
        <thead><tr><th scope="col">サービス</th>${cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}<th scope="col">料金（公式の表記）</th><th scope="col">試し方・資料</th></tr></thead>
        <tbody>
${list.map(s => {
    const f = [...cols.map((c, i) => (has(s.facts[c]) ? `c${i}` : '')), ...targets.map((t, i) => ((s.target || []).includes(t) || (s.target || []).includes('共通') ? `t${i}` : ''))].filter(Boolean).join(' ');
    return `          <tr${s.me ? ' class="is-me"' : ''} data-has="${f}"><th scope="row"><a href="#${s.id}">${nm(s.name)}</a>${s.me ? '<em>当社</em>' : ''}<small>${esc(s.type)}</small></th>${cols.map(c => cell(s.facts[c])).join('')}<td class="w">${priceOf(s)}</td><td>${trialOf(s)}</td></tr>`;
  }).join('\n')}
        </tbody>
      </table>
      <p class="hk-empty" hidden>この組み合わせがそろうサービスは、公式サイトの記載では見つかりませんでした。条件を1つ減らしてください。</p>
    </div>
    <button type="button" class="hk-open" data-hk-open aria-expanded="false" hidden>${list.length}件を全部ひろげる</button>
    <p class="hk-note">「—」は、公式サイトで記載を見つけられなかった項目です。機能が無いという意味ではありません。絞り込みには、別の製品やオプションで対応しているものも含みます。並びは、${list[0].me ? '当社のミエルームを先頭に、' : ''}型ごとの名前の順です（おすすめ順ではありません）。確認日：${CHECKED_JA}。</p>`;
}

/* ---------- 1社ずつ ---------- */
function service(P, pg, s) {
  const facts = Object.entries(s.facts).filter(([k, f]) => val(f) && (!pg.showFacts || pg.showFacts.includes(k)));
  const src = [...new Set([s.official, s.about && s.about.url, ...facts.map(([, f]) => f.url), s.price && s.price.url].filter(u => /^https?:/.test(u || '')))].slice(0, 3);
  return `      <div class="hk-svc${s.me ? ' is-me' : ''}" id="${s.id}">
        <div class="hk-svc-l">
          <h3>${nm(s.name)}${s.me ? '<em>当社サービス</em>' : ''}</h3>
          <p class="hk-co">${esc(s.company)}</p>
          <p class="hk-type">${esc(s.type)}</p>
          <dl><div><dt>料金</dt><dd>${priceOf(s)}</dd></div>${val(s.trial) ? `<div><dt>試し方・資料</dt><dd>${esc(val(s.trial))}</dd></div>` : ''}</dl>
        </div>
        <div class="hk-svc-r">
          <p class="hk-sum">${og(s.summary)}</p>
          <dl class="hk-facts">
${facts.map(([k, f]) => `            <div><dt>${esc(k)}</dt><dd>${og(val(f))}</dd></div>`).join('\n')}
          </dl>
          <p class="hk-for"><b>合いそうな店</b>${og(s.good_for)}</p>
          <p class="hk-src">${s.me ? `<a href="${P}index.html">ミエルームのサービス紹介</a><a href="${P}features.html">機能一覧</a>` : `出典（公式サイト）：${src.map((u, i) => ext(u, i ? `公式ページ${i + 1}` : s.name)).join('')}`}</p>
        </div>
      </div>`;
}

/* ---------- 比較ページ（1分野） ---------- */
function categoryPage(pg) {
  const rel = pg.out || `hikaku/${pg.slug}.html`, P = pg.out ? '' : '../', url = `${URL0}/${rel}`, list = servicesOf(pg), n = list.length;
  const title = fill(pg.title, n), desc = fill(pg.desc, n), ogImg = `${URL0}/assets/hikaku/${pg.slug}.jpg`;
  const faq = pg.faq.map(([q, a]) => [q, fill(a, n)]);
  const byType = pg.order.map(([t, d]) => [t, d, list.filter(s => s.type === t)]).filter(x => x[2].length);
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['不動産ツール比較', `${URL0}/hikaku/`], [pg.short, url]]),
    {
      '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, image: ogImg, inLanguage: 'ja', mainEntityOfPage: url,
      datePublished: pg.published || PUBLISHED, dateModified: MODIFIED, author: AUTHOR, publisher: ORG,
      mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListOrder: 'https://schema.org/ItemListUnordered', itemListElement: list.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${url}#${s.id}` })) },
    },
    faqLd(faq),
  ];
  const main = `<article class="g-page hk">
<section class="hk-hero">
  <div class="wrap hk-hero-in">
    <div>
      ${crumb(P, [['不動産ツール比較', pg.out ? 'hikaku/' : './'], [pg.short]])}
      <h1>${ph(pg.h1.map(t => fill(t, n)))}</h1>
      <p class="hk-lead">${og(fill(pg.lead, n))}</p>
      <p class="hk-meta"><span><b>${n}</b>サービス</span><span>公式サイトの記載だけ</span><span>${CHECKED_JA}に確認</span></p>
    </div>
    <nav class="hk-quick" aria-label="困りごとから選ぶ">
      <h2>困りごとから選ぶ</h2>
${pg.quick.map(([q, t]) => `      <a href="#${t[0] === '#' ? t.slice(1) : 'type-' + pg.order.findIndex(([x]) => x === t)}"><span>${og(q)}</span><b>${esc(t[0] === '#' ? pg.anchors[t] : t)}</b></a>`).join('\n')}
    </nav>
  </div>
</section>

<div class="wrap">${disclose(!!MIEROOM[pg.slug])}</div>

<section class="hk-sec">
  <div class="wrap">
    <h2 class="hk-h">${ph(pg.h2table.map(t => fill(t, n)))}</h2>
    ${table(pg, list)}
  </div>
</section>

<section class="hk-sec">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">${ph(pg.h2type)}</h2>
    <p class="hk-p">${tx(fill(pg.typeLead, n))}</p>
    <div class="hk-types">
${byType.map(([t, d, ss]) => `      <div id="type-${pg.order.findIndex(([x]) => x === t)}"><h3>${esc(t)}</h3><p>${tx(d)}</p><p class="hk-tags">${ss.map(s => `<a href="#${s.id}">${nm(s.name)}</a>`).join('')}</p></div>`).join('\n')}
    </div>
  </div>
</section>
${(pg.extra || []).map(x => `
<section class="hk-sec${x.inv ? ' hk-inv' : ''}"${x.id ? ` id="${x.id}"` : ''}>
  <div class="wrap hk-narrow">
    <h2 class="hk-h">${ph(x.h2)}</h2>
${x.body.map(b => extra(P, b)).join('\n')}
  </div>
</section>`).join('\n')}

<section class="hk-sec">
  <div class="wrap">
    <h2 class="hk-h">${ph(pg.h2list.map(t => fill(t, n)))}</h2>
    <div class="hk-svcs">
${list.map(s => service(P, pg, s)).join('\n')}
    </div>
  </div>
</section>

<section class="hk-sec hk-inv" id="erabikata">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">${ph(pg.h2how)}</h2>
    <ol class="hk-how">
${pg.how.map(([t, d]) => `      <li><h3>${og(t)}</h3><p>${tx(d)}</p></li>`).join('\n')}
    </ol>
    <div class="hk-ask">
      <h3>${og('説明を受けるときに、そのまま使える質問')}</h3>
      <ul>
${pg.ask.map(a => `        <li>${og(a)}</li>`).join('\n')}
      </ul>
      <button type="button" class="hk-copy" data-hk-copy hidden>質問をまとめてコピー</button>
    </div>
  </div>
</section>

<section class="hk-sec">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">よくある質問</h2>
${faqHtml(faq)}

    <h2 class="hk-h hk-h--sub">${ph(['ほかの不動産ツールも、', '同じ方法で比べています'])}</h2>
    ${others(P, pg.slug)}

    <h2 class="hk-h hk-h--sub">あわせて読みたい記事</h2>
    ${artList(P, pg.articles)}
  </div>
</section>
${ctaBox(P, ...pg.cta)}
</article>`;
  write(rel, P, { url, title, description: desc, image: ogImg, ld }, main);
  return { slug: pg.slug, name: pg.short, n };
}

/** 追加の段の中身：['p', 文] ['table', 見出し[], 行[][]] ['rows', [題, 文][]] ['links', [名前, 場所, 一言][]] */
function extra(P, [kind, a, b]) {
  if (kind === 'p') return `    <p class="hk-p">${tx(a)}</p>`;
  if (kind === 'rows') return `    <dl class="hk-rows">\n${a.map(([t, d]) => `      <div><dt>${og(t)}</dt><dd>${tx(d)}</dd></div>`).join('\n')}\n    </dl>`;
  if (kind === 'table') return `    <p class="hk-hint">表は横に動かせます。</p>\n    <div class="hk-scroll hk-scroll--s" tabindex="0" role="region" aria-label="表（横に動かせます）"><table class="hk-table hk-table--s"><thead><tr>${a.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>\n${b.map(r => `      <tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(c => `<td>${tx(c)}</td>`).join('')}</tr>`).join('\n')}\n    </tbody></table></div>`;
  if (kind === 'links') return `    <div class="hk-links">\n${a.map(([t, h, d]) => `      <a href="${P}${h}"><b>${esc(t)}</b><span>${esc(d)}</span></a>`).join('\n')}\n    </div>`;
  throw new Error('追加の段の種類が分かりません: ' + kind);
}

/* ---------- 4社の違い ---------- */
function pairPage() {
  const pg = PAIR, P = '../', url = `${URL0}/hikaku/${pg.slug}.html`, ogImg = `${URL0}/assets/hikaku/${pg.slug}.jpg`;
  const all = load('chukai'), S = pg.ids.map(id => { const s = all.find(x => x.id === id); if (!s) throw new Error('4社の比較に使うサービスがありません: ' + id); return { ...s, type: PAGES[0].types[id] }; });
  const rows = pg.rows.filter(k => S.some(s => val(s.facts[k])));
  const faq = pg.faq;
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['不動産ツール比較', `${URL0}/hikaku/`], [pg.short, url]]),
    { '@context': 'https://schema.org', '@type': 'Article', headline: fill(pg.title), description: fill(pg.desc), image: ogImg, inLanguage: 'ja', mainEntityOfPage: url, datePublished: PUBLISHED, dateModified: MODIFIED, author: AUTHOR, publisher: ORG },
    faqLd(faq),
  ];
  const main = `<article class="g-page hk">
<section class="hk-hero">
  <div class="wrap hk-hero-in">
    <div>
      ${crumb(P, [['不動産ツール比較', './'], [pg.short]])}
      <h1>${ph(pg.h1)}</h1>
      <p class="hk-lead">${og(pg.lead)}</p>
      <p class="hk-meta"><span><b>4</b>サービス</span><span>公式サイトの記載だけ</span><span>${CHECKED_JA}に確認</span></p>
    </div>
    <nav class="hk-quick" aria-label="どの2つを比べるか">
      <h2>どの2つを比べますか</h2>
${pg.pairs.map((p, i) => `      <a href="#pair-${i + 1}"><span>${esc(p.name)}</span><b>違いを見る</b></a>`).join('\n')}
    </nav>
  </div>
</section>
<div class="wrap">${disclose(false)}</div>

<section class="hk-sec">
  <div class="wrap">
    <h2 class="hk-h">${ph(pg.h2table)}</h2>
    <p class="hk-hint">表は横に動かせます。</p>
    <div class="hk-scroll hk-scroll--full" tabindex="0" role="region" aria-label="4サービスの比較表（横に動かせます）">
      <table class="hk-table hk-table--v">
        <thead><tr><th scope="col">項目</th>${S.map(s => `<th scope="col">${esc(s.name)}<small>${esc(s.company)}</small></th>`).join('')}</tr></thead>
        <tbody>
          <tr><th scope="row">型</th>${S.map(s => `<td>${esc(s.type)}</td>`).join('')}</tr>
          <tr><th scope="row">公式サイトの説明</th>${S.map(s => `<td>${og(s.about.value)}</td>`).join('')}</tr>
${rows.map(k => `          <tr><th scope="row">${esc(k)}</th>${S.map(s => cell(s.facts[k])).join('')}</tr>`).join('\n')}
          <tr><th scope="row">料金（公式の表記）</th>${S.map(s => `<td>${priceOf(s)}</td>`).join('')}</tr>
          <tr><th scope="row">試し方・資料</th>${S.map(s => `<td>${trialOf(s)}</td>`).join('')}</tr>
          <tr><th scope="row">公式サイト</th>${S.map(s => `<td>${ext(s.official, '公式サイトを開く')}</td>`).join('')}</tr>
        </tbody>
      </table>
    </div>
    <p class="hk-note">「—」は、公式サイトで記載を見つけられなかった項目です。機能が無いという意味ではありません。確認日：${CHECKED_JA}。</p>
  </div>
</section>

<section class="hk-sec">
  <div class="wrap hk-narrow">
${pg.pairs.map((p, i) => `    <div class="hk-pair" id="pair-${i + 1}">
      <h2 class="hk-h">${ph(p.h2)}</h2>
${p.body.map(t => `      <p class="hk-p">${tx(t)}</p>`).join('\n')}
      <dl class="hk-rows">
${p.pick.map(([t, d]) => `        <div><dt>${og(t)}</dt><dd>${tx(d)}</dd></div>`).join('\n')}
      </dl>
    </div>`).join('\n')}
    <p class="hk-src">出典（公式サイト）：${pg.src.map(([t, u]) => ext(u, t)).join('')}</p>
  </div>
</section>

<section class="hk-sec hk-inv">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">${ph(pg.h2how)}</h2>
    <ol class="hk-how">
${pg.how.map(([t, d]) => `      <li><h3>${og(t)}</h3><p>${tx(d)}</p></li>`).join('\n')}
    </ol>
  </div>
</section>

<section class="hk-sec">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">よくある質問</h2>
${faqHtml(faq)}
    <h2 class="hk-h hk-h--sub">ほかの比較も見る</h2>
    ${others(P, pg.slug)}
    <h2 class="hk-h hk-h--sub">あわせて読みたい記事</h2>
    ${artList(P, pg.articles)}
  </div>
</section>
${ctaBox(P, ...pg.cta)}
</article>`;
  write(`hikaku/${pg.slug}.html`, P, { url, title: fill(pg.title), description: fill(pg.desc), image: ogImg, ld }, main);
}

/* ---------- 入口（全部の分野） ---------- */
function hubPage(stats) {
  const h = HUB, P = '../', url = `${URL0}/hikaku/`, ogImg = `${URL0}/assets/hikaku/index.jpg`;
  // 名前から探す表：同じサービスは1行にまとめ、載っている分野へリンクする
  const all = new Map();
  for (const pg of PAGES) for (const s of servicesOf(pg)) {
    const name = h.same[s.name] || s.name, key = name.replace(/\s/g, '');   // 分野によって名前の書き方が違う同じサービスは、1つにまとめて数える
    if (!all.has(key)) all.set(key, { name, words: new Set([name, s.company]), company: s.company, me: s.me, in: [] });
    const row = all.get(key); row.words.add(s.name);
    if (!row.in.some(([t]) => t === pg.short)) row.in.push([pg.short, `${pageHref(P, pg)}#${s.id}`]);
  }
  const list = [...all.values()].sort((a, b) => a.name.localeCompare(b.name, 'ja')), n = list.length;
  const f = s => fill(s, n), faq = h.faq.map(([q, a]) => [q, f(a)]);
  const num = Object.fromEntries(stats.map(s => [s.slug, s.n]));
  const ld = [
    crumbLd([['ミエルーム', `${URL0}/`], ['不動産ツール比較', url]]),
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: f(h.title), description: f(h.desc), url, inLanguage: 'ja', datePublished: PUBLISHED, dateModified: MODIFIED, publisher: ORG, author: AUTHOR,
      mainEntity: { '@type': 'ItemList', itemListElement: h.flow.map(([, t, , href], i) => ({ '@type': 'ListItem', position: i + 1, name: t, url: `${URL0}/${href}` })) },
    },
    faqLd(faq),
  ];
  const main = `<article class="g-page hk">
<section class="hk-hero hk-hero--hub">
  <div class="wrap hk-hero-in">
    <div>
      ${crumb(P, [['不動産ツール比較']])}
      <h1>${ph(h.h1)}</h1>
      <p class="hk-lead">${og(f(h.lead))}</p>
      <p class="hk-meta"><span><b>${n}</b>サービス</span><span>公式サイトの記載だけ</span><span>${CHECKED_JA}に確認</span></p>
    </div>
    <nav class="hk-quick" aria-label="困りごとから選ぶ">
      <h2>困りごとから選ぶ</h2>
${h.quick.map(([q, href, b]) => `      <a href="${P}${href}"><span>${og(q)}</span><b>${esc(b)}</b></a>`).join('\n')}
    </nav>
  </div>
</section>
<div class="wrap">${disclose()}</div>

<section class="hk-sec">
  <div class="wrap">
    <h2 class="hk-h">${ph(h.h2flow)}</h2>
    <p class="hk-p">${og(h.flowLead)}</p>
    <ol class="hk-flow">
${h.flow.filter(x => num[x[4]] || h.fixed[x[4]]).map(([step, t, d, href, slug]) => `      <li><i>${esc(step)}</i><div><h3><a href="${P}${href}">${esc(t)}</a></h3><p>${og(d)}</p></div><span class="hk-n">${num[slug] || h.fixed[slug]}<small>サービス</small></span></li>`).join('\n')}
    </ol>
${PAIR.h1 ? `    <p class="hk-p"><a class="hk-more" href="./${PAIR.slug}.html">${esc(PAIR.name)}</a></p>` : ''}
  </div>
</section>

<section class="hk-sec" id="namae">
  <div class="wrap">
    <h2 class="hk-h">${ph(['名前から探す', `（${n}サービス）`])}</h2>
    <div class="hk-search" data-hk-search hidden><label for="hk-q">サービス名・会社名</label><input id="hk-q" type="search" placeholder="例：いえらぶ" autocomplete="off"><span data-hk-hit aria-live="polite"></span></div>
    <ul class="hk-index">
${list.map(s => `      <li data-name="${esc([...s.words].join(' ').toLowerCase())}"><b>${nm(s.name)}${s.me ? '<em>当社</em>' : ''}</b><small>${esc(s.company)}</small><span>${s.in.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</span></li>`).join('\n')}
    </ul>
  </div>
</section>

<section class="hk-sec hk-inv">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">${ph(h.h2how)}</h2>
    <ol class="hk-how">
${h.how.map(([t, d]) => `      <li><h3>${og(t)}</h3><p>${tx(d)}</p></li>`).join('\n')}
    </ol>
  </div>
</section>

<section class="hk-sec">
  <div class="wrap hk-narrow">
    <h2 class="hk-h">${ph(h.h2rule)}</h2>
    <dl class="hk-rows">
${h.rule.map(([t, d]) => `      <div><dt>${og(t)}</dt><dd>${tx(f(d))}</dd></div>`).join('\n')}
    </dl>
    <h2 class="hk-h hk-h--sub">よくある質問</h2>
${faqHtml(faq)}
    <h2 class="hk-h hk-h--sub">あわせて読みたい記事</h2>
    ${artList(P, h.articles)}
  </div>
</section>
${ctaBox(P, ...h.cta)}
</article>`;
  write('hikaku/index.html', P, { url, title: f(h.title), description: f(h.desc), image: ogImg, ld, type: 'website' }, main);
  return n;
}

/* ---------- SNSで共有されたときの画像 ---------- */
function makeOg(jobs) {
  fs.mkdirSync(OGDIR, { recursive: true });
  const py = `
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
out, jobs = sys.argv[1], json.loads(sys.argv[2])
fd = os.path.expanduser('~/.teneramente/cover-tools/fonts/')
F = lambda n, s: ImageFont.truetype(fd + n, s)
mid = F('ZenKakuGothicNew-Bold.ttf', 32)
for j in jobs:
    c = Image.new('RGB', (1200, 630), '#0c1110'); d = ImageDraw.Draw(c)
    for x in range(0, 1200, 60): d.line([(x, 0), (x, 630)], fill='#151c1a')
    for y in range(0, 630, 60): d.line([(0, y), (1200, y)], fill='#151c1a')
    d.text((64, 60), '不動産ツール比較', font=mid, fill='#3ee6a8')
    d.text((1140, 60), 'ミエルーム', font=mid, fill='#c3d6cf', anchor='ra')
    size = 92
    while max(d.textlength(t, font=F('ZenKakuGothicNew-Black.ttf', size)) for t in j['name']) > 1070: size -= 4
    big = F('ZenKakuGothicNew-Black.ttf', size); y = 196 if len(j['name']) == 2 else 250
    for t in j['name']: d.text((60, y), t, font=big, fill='#ffffff'); y += int(size * 1.36)
    d.rectangle([64, 516, 1136, 518], fill='#2b3a35')
    d.text((64, 544), j['sub'], font=mid, fill='#c3d6cf')
    c.save(os.path.join(out, j['out'] + '.jpg'), 'JPEG', quality=86, optimize=True)
`;
  for (const cmd of ['python', 'python3']) {
    try { execFileSync(cmd, ['-c', py, OGDIR, JSON.stringify(jobs)], { stdio: ['ignore', 'ignore', 'pipe'] }); return; } catch (e) { var err = e; }
  }
  console.warn('△ SNS用の画像を作れませんでした（Python/Pillow とカバー用のフォントが必要）:', String(err.stderr || err).slice(-200));
}

const stats = PAGES.map(p => ({ slug: p.slug, name: p.short, n: countOf(p) }));
let total = 0;
for (let i = 0; i < 2; i++) { PAGES.forEach(categoryPage); if (PAIR.h1) pairPage(); total = hubPage(stats); }   // フッターは無いページへのリンクを省くので、2回書く
makeOg([
  ...PAGES.map((p, i) => ({ out: p.slug, name: p.og, sub: `${stats[i].n}サービスを、公式サイトの記載だけで比較（${YM}）` })),
  PAIR.h1 && { out: PAIR.slug, name: PAIR.og, sub: `公式サイトの記載だけで比較（${YM}）` },
  { out: 'index', name: HUB.og, sub: `${total}サービスを、公式サイトの記載だけで比較（${YM}）` },
].filter(Boolean));
console.log(`✓ 不動産ツール比較 ${stats.length + 1 + (PAIR.h1 ? 1 : 0)}ページ・${total}サービスを出力しました（${stats.map(s => `${s.name}${s.n}`).join('・')}）`);
