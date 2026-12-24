/* 不動産ツール比較：早見表の絞り込み・質問のコピー・名前の検索（HTML は scripts/build-mieroom-hikaku.js が作る）。
   動かなくても、表・質問・一覧は全部そのまま読める */
(function () {
  var d = document;
  var box = d.querySelector('[data-hk-filter]');
  if (box) {
    var wrap = box.parentNode.querySelector('.hk-scroll'), table = wrap.querySelector('table'), empty = wrap.querySelector('.hk-empty');
    var rows = [].slice.call(table.querySelectorAll('tbody tr')), btns = [].slice.call(box.querySelectorAll('button[data-f]'));
    var clear = box.querySelector('[data-clear]'), count = box.querySelector('[data-hk-count]');
    var apply = function () {
      var on = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return b.dataset.f; }), n = 0;
      rows.forEach(function (r) {
        var has = (r.dataset.has || '').split(' '), ok = on.every(function (f) { return has.indexOf(f) >= 0; });
        r.hidden = !ok; if (ok) n++;
      });
      count.textContent = n + '件を表示中';
      clear.hidden = !on.length; empty.hidden = n > 0; table.hidden = n === 0;
      wrap.scrollTop = 0;
      fit(n);
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); apply(); }); });
    clear.addEventListener('click', function () { btns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); apply(); btns[0] && btns[0].focus(); });
    box.hidden = false;
    // 枠の中に収まらないときだけ「全部ひろげる」を出す
    var open = box.parentNode.querySelector('[data-hk-open]'), head = table.tHead;
    var isOpen = function () { return wrap.classList.contains('is-open'); };
    var fit = function (n) {
      open.hidden = !n || (!isOpen() && wrap.scrollHeight <= wrap.clientHeight + 24);
      open.textContent = isOpen() ? '表をたたむ' : n + '件を全部ひろげる';
      stick();
    };
    // ひろげたあとも、下へ送ったときに見出しの行を画面の上に残す（枠の中の位置を、送った分だけ下げる）
    var stick = function () {
      var y = 0;
      if (isOpen()) {
        var bar = d.querySelector('.nav'), r = wrap.getBoundingClientRect(), top = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
        y = Math.max(0, Math.min(top - r.top, r.height - head.offsetHeight - 90));
      }
      wrap.style.setProperty('--hk-top', Math.round(y) + 'px');
    };
    window.addEventListener('scroll', function () { if (isOpen()) requestAnimationFrame(stick); }, { passive: true });
    var nav = d.querySelector('.nav');   // 上のメニューは、送ると少し上へずれる。ずれ終わった位置に合わせ直す
    if (nav) nav.addEventListener('transitionend', function () { if (isOpen()) stick(); });
    fit(rows.length);
    open.addEventListener('click', function () {
      var on = wrap.classList.toggle('is-open');
      open.setAttribute('aria-expanded', String(on)); fit(rows.filter(function (r) { return !r.hidden; }).length);
      if (!on) { wrap.scrollTop = 0; box.scrollIntoView({ block: 'start' }); }
    });
  }

  // 枠に収まって動かない表では、「横に動かせます」を出さない
  var hints = [].slice.call(d.querySelectorAll('.hk-hint'));
  var hint = function () { hints.forEach(function (h) { var w = h.nextElementSibling; if (w && w.classList.contains('hk-scroll')) h.hidden = w.scrollWidth <= w.clientWidth + 2; }); };
  hint();
  window.addEventListener('resize', hint);

  var copy = d.querySelector('[data-hk-copy]');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', function () {
      var t = [].map.call(copy.parentNode.querySelectorAll('li'), function (li) { return '・' + li.textContent.trim(); }).join('\n');
      navigator.clipboard.writeText(t).then(function () { copy.textContent = 'コピーしました'; }, function () { copy.textContent = 'コピーできませんでした'; });
      setTimeout(function () { copy.textContent = '質問をまとめてコピー'; }, 2400);
    });
  }

  var s = d.querySelector('[data-hk-search]');
  if (s) {
    var input = s.querySelector('input'), hit = s.querySelector('[data-hk-hit]'), items = [].slice.call(d.querySelectorAll('.hk-index li'));
    // 全角・半角・ひらがな・カタカナ・空白の違いをそろえて探す
    var norm = function (t) { return t.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 96); }).replace(/\s/g, ''); };
    var keys = items.map(function (li) { return norm(li.dataset.name); });
    input.addEventListener('input', function () {
      var q = norm(input.value), n = 0;
      items.forEach(function (li, i) { var ok = keys[i].indexOf(q) >= 0; li.hidden = !ok; if (ok) n++; });
      hit.textContent = !q ? '' : n ? n + '件' : '見つかりませんでした';
    });
    s.hidden = false;
  }
})();
