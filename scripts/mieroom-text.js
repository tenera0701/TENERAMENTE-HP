// ミエルームHPの生成ページで共通の、文字の処理（build-mieroom-guide.js・build-mieroom-pages.js が使う）
const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 日本語のぶら下がり防止：文末の4文字（「。」「？」で終わる文は3文字＋句点）以上を、文節の切れ目からひと固まり（折り返さない）にして、
 *  「す。」「集計。」だけが次の行に落ちるのを防ぐ。
 *  切れ目はまず「、」の後ろ・「（」の前・助詞（を に で が… から より）の後ろで探し、無ければ「・」「／」「〜した／〜する」の後ろで探す。
 *  単語の途中で固めると、そこが折り返し位置になって「お問い／合わせ」のように割れるため、切れ目が無ければ何もしない */
const OG_TAIL = '。、」』）!?！？';
// 1つの言葉なのに途中で折り返しやすいもの（「その／他」「切り／替える」）を、折り返さない固まりにする
const nb = s => esc(s).replace(/その他|切り替(?:える|えて|え|わる|わり)|入れ間違い|お?問い合わせ/g, '<span class="nb">$&</span>');
const og = s => {
  const t = String(s == null ? '' : s).replace(/\s+$/, '');
  const ch = Array.from(t);
  let end = ch.length;
  while (end > 0 && OG_TAIL.includes(ch[end - 1])) end--;
  if (end < 7) return nb(t);
  const min = /[。？！?!]$/.test(t) ? 3 : 4;   // 文末が「。」「？」なら「出ます。」の3文字＋句点までを最小の固まりにする（長すぎる固まりの手前に短い行ができるのを減らす）
  const pm = t.match(/（[^（）]{1,12}）[。、]?$/);   // 末尾の「（最初の1回だけ）」などは、かっこごとひと固まりにする
  if (pm && pm.index > 0) return nb(t.slice(0, pm.index)) + `<span class="og">${nb(pm[0])}</span>`;
  for (const weak of [false, true]) {
    for (let i = end - min; i >= Math.max(1, end - 14); i--) {
      const prev = ch[i - 1], next = ch[i], hira = /[ぁ-ゟ]/.test(next);
      if ('」』）'.includes(prev) && hira) continue;                  // 「既読」／で出ます、のように閉じかっこと助詞の間では切らない
      if (prev === 'の' && 'そこあど'.includes(ch[i - 2])) continue;   // その／他費用、その／場で、のように割らない
      const cut = weak
        ? '・／'.includes(prev) || ('たる'.includes(prev) && /[一-鿿゠-ヿ]/.test(next))   // 目標・／達成率、逆算した／期限
        : '、。」』） ›'.includes(prev) || '「（『'.includes(next)   // 半角スペースと「›」の後ろも切れ目（営業資料作成 › ／マイソクを作成）
          || ('をにでがはのともへや'.includes(prev) && (!hira || 'おご'.includes(next)   // 次がひらがなのときは切らない（「できます」の「で」など。「お問い合わせ」「ご利用」の お・ご は切ってよい）
            || 'をは'.includes(prev)))                                              // を・は はいつも助詞なので、次がひらがなでも切ってよい（LINEとは／つなげますか）
          || (['その', 'この'].includes(next + (ch[i + 1] || '')) && 'をにでがはともへやて'.includes(prev))   // お客様を／その場で確認、撮って／そのまま（「など／の」「横／の」は割らない）
          || (['から', 'より'].includes((ch[i - 2] || '') + prev) && !hira)         // どこから／集まりますか
          || (next + (ch[i + 1] || '') === 'こと' && /[ぁ-ゟ]/.test(prev));          // 入れる／こともできます（「から／直接入れることもできます。」の長い固まりを避ける）
      if (cut) return nb(ch.slice(0, i).join('')) + `<span class="og">${nb(ch.slice(i).join(''))}</span>`;
    }
  }
  return nb(t);
};

/** 検索結果の題名（<title>）。全角1字・半角0.5字で数えて40字に収まるときだけ「｜ミエルーム」を付ける（長い題名は検索結果で後ろが切れるため） */
function pageTitle(title) {
  const full = `${title}｜ミエルーム`;
  const width = [...full].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 0.5 : 1), 0);
  return width <= 40 ? full : title;
}

module.exports = { esc, og, pageTitle };
