/*
 * SNS に貼る一覧ページ（goods/ と lesson/）。中身は affiliates.js の lists と items を使う。
 * url がある物＝広告（PR の印つき）。official だけの物＝提携していない公式サイトへのふつうのリンク。
 */
(function () {
  'use strict';
  var AFF = window.GOLF_AFFILIATES, box = document.getElementById('list');
  var kind = box.getAttribute('data-list');
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var TAB = '<span class="sr-only">（新しいタブで開きます）</span>';
  function px(u) { return u ? '<img class="pr-px" src="' + esc(u) + '" width="1" height="1" alt="">' : ''; }
  var keys = AFF.lists[kind].filter(function (k) { if (k.heading) return true; var it = AFF.items[k]; return it && (it.url || it.official); });
  var i = -1;
  box.innerHTML = keys.map(function (k) {
    if (k.heading) return '<div class="item-group"><h2>' + esc(k.heading) + '</h2><p>' + esc(k.note) + '</p></div>';
    i++;
    var it = AFF.items[k], ad = !!it.url, b = ad && it.banner;
    var rel = ad ? 'sponsored nofollow noopener' : 'noopener';
    var open = '<a href="' + esc(it.url || it.official) + '" target="_blank" rel="' + rel + '" ';
    return '<article class="item"><p class="item-head"><span class="item-no">' + (i + 1) + '</span>' +
      (ad ? '<span class="pr-badge">PR</span>' : '') +
      (it.free ? '<span class="pr-tag pr-tag-free">無料</span>' : '') + '</p>' +
      '<h2>' + esc(it.name) + '</h2>' +
      (it.img ? open + 'class="item-photo" tabindex="-1" aria-hidden="true"><img src="' + esc(it.img) + '" alt="" width="240" height="240"' + (i ? ' loading="lazy"' : '') + '></a>' : '') +
      (it.price ? '<p class="item-price">' + esc(it.price) + '</p>' : '') +
      '<p>' + esc(it.intro) + '</p>' +
      '<p class="item-fit"><b>こんな人に</b>' + esc(it.fit) + '</p>' +
      (it.place ? '<p class="item-place"><b>場所</b>' + esc(it.place) + '</p>' : '') +
      open + 'class="btn">' + esc(ad ? it.button : '公式サイトを見る') + TAB + '</a>' +
      (b ? '<a class="pr-banner" href="' + esc(b.url) + '" rel="' + rel + '" target="_blank"><img src="' + esc(b.img) + '" alt="' + esc(b.alt) + '" width="' + b.w + '" height="' + b.h + '">' + TAB + '</a>' : '') +
      (ad ? px(it.pixel) + (b ? px(b.pixel) : '') : '') + '</article>';
  }).join('');
  document.getElementById('date').textContent = AFF.checked;
})();
