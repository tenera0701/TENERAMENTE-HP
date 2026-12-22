/* ミエルームの全ページ共通の動き（2026-12-07 社長の指示「今のHPが面白みがない。ルームピックや逆転ホーム八丁堀のHPを参考に動きを付けて」）
 * 入っているもの:
 *   1. ページを移るとき、幕を閉じてから移る（開くときの幕は CSS だけで動く。index.html と site.css の「幕」）
 *   2. スクロールすると縮むヘッダーと、読み進み具合の線
 *   3. カードの縁が、カーソルを追って光る
 *   4. 数字の数え上げ [data-count]
 *   5. 大きな英字の見出し [data-fx-drift] がスクロールで横に流れる
 *   6. カバーフロー [data-fx-cover]（実画面が奥行きつきで切り替わる。ルームピックの型）
 *   7. カルーセル [data-fx-carousel]（つかんで動かせる・前後のボタン・自動で送る）
 *   8. 狭い画面のメニュー（ヘッダー右上の2本線。中身は <nav class="nav-links"> から作る。2026-12-23）
 * 動かすのは transform と opacity だけ（ヘッダーも高さは変えず、帯の見た目だけ縮める＝下の内容がずれない）。
 * 動きを減らす設定の人には、幕・自動送り・横流れ・数え上げを止める。
 * JS が動かないときは、どの部品も今までの並び（グリッドや横スクロール）のまま見える。
 * カバーフローは、人が操作したら自動で送るのをやめる（読んでいる途中で動かさない）。 */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  if (root.classList.contains('fx-on')) return;
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var still = mq('(prefers-reduced-motion: reduce)');
  var fine = mq('(hover: hover) and (pointer: fine)');
  var arr = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  root.classList.add('fx-on');
  if (still) root.classList.add('fx-still');

  /* ---------- 動きの見た目（この部品が動いたときだけ効く） ---------- */
  var E = 'cubic-bezier(.22,1,.36,1)';
  var css = [
    /* 縮むヘッダー: 帯の見た目を ::before に移し、その高さだけ縮める。中身は上へ寄せてロゴを小さく */
    'html.fx-on header{background:transparent!important;border-bottom-color:transparent!important;box-shadow:none!important}',
    'html.fx-on header::before{content:"";position:absolute;left:0;right:0;top:0;height:100%;z-index:-1;background:#fff;',
    'border-bottom:1px solid rgba(15,40,30,.1);transition:height .45s ' + E + ',box-shadow .45s}',
    'html.fx-scrolled header::before{height:calc(100% - 16px);box-shadow:0 14px 30px -22px rgba(15,40,30,.5)}',
    'html.fx-on header .nav{transition:transform .45s ' + E + '}',
    'html.fx-scrolled header .nav{transform:translateY(-8px)}',
    'html.fx-on header .brand img{transition:transform .45s ' + E + '}',
    'html.fx-scrolled header .brand img{transform:scale(.8)}',
    /* 縮んだあと、帯の下の透明な所は下の内容を押せるように。帯そのもの（::before）とリンク・ボタンはヘッダーが受ける（帯の余白やロゴを押して、裏のカードが開かないように） */
    'html.fx-scrolled header{pointer-events:none}html.fx-scrolled header::before,html.fx-scrolled header a,html.fx-scrolled header button{pointer-events:auto}',
    /* 読み進み具合の線 */
    '.fx-prog{position:fixed;left:0;top:0;width:100%;height:3px;z-index:70;pointer-events:none}',
    '.fx-prog i{display:block;height:100%;background:#06C755;transform-origin:0 50%;transform:scaleX(0)}',
    /* カーソルを追って光る縁 */
    '.fx-ring{position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;opacity:0;transition:opacity .35s;z-index:3;',
    'background:radial-gradient(260px circle at var(--gx,50%) var(--gy,50%),var(--bp-ac,#0a9a6c),transparent 62%);',
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}',
    '.fx-glow:hover>.fx-ring{opacity:1}',
    /* カバーフロー */
    '.cf-on{display:block!important;position:relative;height:var(--cf-h,480px);perspective:1700px;margin:0 auto!important;padding:0!important;',
    'overflow:visible!important;touch-action:pan-y;-webkit-user-select:none;user-select:none;outline:none}',
    '.cf-on>.cf-i{position:absolute;left:50%;top:0;width:min(58%,700px);margin:0!important;flex:none;cursor:pointer;will-change:transform;',
    'transition:transform .85s ' + E + ',opacity .6s ease,box-shadow .6s,border-color .6s!important}',
    '.cf-on>.cf-i.is-cur{cursor:default;border-color:rgba(62,230,168,.6)!important;box-shadow:0 44px 90px -44px rgba(62,230,168,.55)!important}',
    '.cf-on>.cf-i img{pointer-events:none}',
    '@media(max-width:700px){.cf-on>.cf-i{width:84%}}',
    '.cf-nav,.fxc-nav{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:22px;position:relative;z-index:2}',
    '.fxc-nav{justify-content:flex-end;margin-top:14px}',
    '.cf-btn{width:44px;height:44px;border-radius:50%;border:1px solid var(--card-line,rgba(15,40,30,.2));background:transparent;color:var(--ink,#0f1f1a);',
    'font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0 0 3px;font-family:inherit;transition:background .25s,color .25s,border-color .25s,opacity .25s}',
    '.cf-btn:hover{background:var(--ink,#0f1f1a);color:var(--ink-rev,#fff);border-color:var(--ink,#0f1f1a)}',
    /* 前後のボタンは縮めない */
    '.cf-btn{flex:none}',
    '.cf-btn:disabled{opacity:.3;cursor:default;background:transparent;color:var(--ink,#0f1f1a);border-color:var(--card-line,rgba(15,40,30,.2))}',
    /* 点: 見た目は小さく、押せる広さは 24px */
    '.cf-dots{display:flex;gap:0;align-items:center}',
    '.cf-dots button{width:22px;height:24px;border:0;padding:0;background:none;cursor:pointer;position:relative;transition:width .35s}',
    '.cf-dots button::after{content:"";position:absolute;left:7px;right:7px;top:8px;height:8px;border-radius:99px;background:var(--card-line,rgba(15,40,30,.25));transition:background .35s}',
    '.cf-dots button.on{width:42px}.cf-dots button.on::after{background:var(--bp-ac,#0a9a6c)}',
    '.cf-on:focus-visible,.cf-btn:focus-visible,.cf-dots button:focus-visible{outline:2px solid var(--bp-ac,#0a9a6c);outline-offset:4px;border-radius:12px}',
    /* 狭い画面では点の間を詰める（点の定義より後ろに書く。前に書くと上書きされて効かない） */
    '@media(max-width:360px){.cf-nav{gap:8px}.cf-dots button{width:16px}.cf-dots button::after{left:4px;right:4px}.cf-dots button.on{width:32px}}',
    /* 狭い画面のメニュー */
    '.fxm-btn{display:none;flex:none;width:44px;height:44px;border:0;padding:0;background:none;cursor:pointer;position:relative;border-radius:10px}',
    '.fxm-btn i{position:absolute;left:11px;right:11px;height:2px;border-radius:2px;background:#0f1f1a}.fxm-btn i:first-child{top:17px}.fxm-btn i:last-child{top:25px;right:17px}',
    '@media(max-width:1080px){.fxm-btn{display:block;margin-right:-10px}}',
    '@media(max-width:560px){.nav-cta a[href*="app-login"]{display:none!important}}',
    '.fxm{position:fixed;inset:0;z-index:80;background:#fff;color:#0f1f1a;overflow-y:auto;overscroll-behavior:contain;visibility:hidden;clip-path:inset(0 0 100% 0);',
    'transition:clip-path .5s ' + E + ',visibility 0s .5s;padding:14px 22px 34px}',
    '.fxm.on{visibility:visible;clip-path:inset(0);transition:clip-path .5s ' + E + ',visibility 0s}',
    '.fx-still .fxm,.fx-still .fxm.on{transition:none}',
    '.fxm-in{max-width:560px;margin:0 auto}',
    '.fxm-top{display:flex;align-items:center;justify-content:space-between;height:52px;font:900 18px "Zen Kaku Gothic New",sans-serif}',
    '.fxm-x{width:44px;height:44px;margin-right:-8px;border:0;background:none;cursor:pointer;position:relative}',
    '.fxm-x::before,.fxm-x::after{content:"";position:absolute;left:11px;right:11px;top:21px;height:2px;background:#0f1f1a;transform:rotate(45deg)}.fxm-x::after{transform:rotate(-45deg)}',
    '.fxm-list{border-top:1px solid rgba(15,40,30,.14);margin:8px 0 24px}',
    '.fxm-list a{display:flex;align-items:center;gap:16px;padding:15px 2px;border-bottom:1px solid rgba(15,40,30,.14);font:900 20px/1.4 "Zen Kaku Gothic New",sans-serif;color:#0f1f1a;text-decoration:none}',
    '.fxm-list a span{font:600 12px Oswald,sans-serif;letter-spacing:.08em;color:#0a7f5a;width:20px}.fxm-list a::after{content:"";margin-left:auto;width:8px;height:8px;border-top:2px solid #0a9a6c;border-right:2px solid #0a9a6c;transform:rotate(45deg)}',
    '.fxm-act{display:grid;gap:10px}.fxm-act a{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:12px;font:700 15.5px "Zen Kaku Gothic New",sans-serif;text-decoration:none;border:1.5px solid rgba(15,40,30,.2);color:#0f1f1a}',
    '.fxm-act a.main{background:#06C755;border-color:#06C755;color:#fff}',
    '.fxm a:focus-visible,.fxm-x:focus-visible,.fxm-btn:focus-visible{outline:2px solid #0a9a6c;outline-offset:2px}',
    /* カルーセル（横に流れる並び） */
    '.fxc{scrollbar-width:none}.fxc::-webkit-scrollbar{display:none}',
    '@media(hover:hover) and (pointer:fine){.fxc{cursor:grab}}',
    '.fxc.is-drag{cursor:grabbing;scroll-snap-type:none!important;scroll-behavior:auto!important}.fxc.is-drag *{pointer-events:none}'
  ].join('');
  var st = d.createElement('style');
  st.id = 'fx-css';
  st.textContent = css;
  d.head.appendChild(st);

  /* ---------- 1. ページを移るとき、幕を閉じてから移る ---------- */
  if (!still) {
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      var u;
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname && u.search === location.search) return;       // 同じページの中の移動（#）
      if (/\.(pdf|zip|png|jpe?g|webp|svg|xml|txt)$/i.test(u.pathname)) return;
      e.preventDefault();
      root.classList.add('fx-leave');
      setTimeout(function () { location.href = a.href; }, 240);
      // 読み込みを止めた（停止ボタン・Esc）などで移らなかったとき、幕が閉じたままにならないように
      setTimeout(function () { root.classList.remove('fx-leave'); }, 3000);
    });
    // 「戻る」で前の画面が保存から出てきたとき、幕が閉じたままにならないように
    window.addEventListener('pageshow', function () { root.classList.remove('fx-leave'); });
  }

  /* ---------- 2. 縮むヘッダー・読み進み具合の線 ／ 5. 英字見出しの横流れ ---------- */
  var prog = d.createElement('div');
  prog.className = 'fx-prog';
  prog.setAttribute('aria-hidden', 'true');
  prog.innerHTML = '<i></i>';
  var bar = prog.firstChild;
  var drifts = still ? [] : arr('[data-fx-drift]');
  var raf = 0;
  function frame() {
    raf = 0;
    var y = window.scrollY || 0, vh = window.innerHeight, max = root.scrollHeight - vh;
    root.classList.toggle('fx-scrolled', y > 60);
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
    for (var i = 0; i < drifts.length; i++) {
      var b = drifts[i].getBoundingClientRect();
      if (b.bottom < -40 || b.top > vh + 40) continue;
      drifts[i].style.setProperty('--dx', (((b.top + b.height / 2) / vh - 0.5) * -90).toFixed(1) + 'px');
    }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick, { passive: true });

  function btn(txt, label) {
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'cf-btn';
    b.textContent = txt;
    b.setAttribute('aria-label', label);
    return b;
  }

  function ready() {
    d.body.appendChild(prog);
    frame();

    /* ---------- 記事: スマホの「資料請求」ボタンは、本文を半分ほど読んでから下に出す（2026-12-18〜）。
       記事の締めの案内（.inline-cta）が画面に見えている間は、同じ案内が二重にならないよう引っ込める ---------- */
    var late = d.querySelector('.mobile-cta--late'), lateBody = d.querySelector('.post-body');
    if (late && lateBody) {
      var lateEnd = d.querySelector('.inline-cta'), lateBusy = false;
      var lateCheck = function () {
        lateBusy = false;
        var b = lateBody.getBoundingClientRect(), vh = window.innerHeight;
        var read = vh - b.top > b.height * 0.45;
        var e = lateEnd ? lateEnd.getBoundingClientRect() : null;
        var endVisible = e ? e.top < vh && e.bottom > 0 : false;
        late.classList.toggle('on', read && !endVisible);
      };
      window.addEventListener('scroll', function () { if (!lateBusy) { lateBusy = true; requestAnimationFrame(lateCheck); } }, { passive: true });
      window.addEventListener('resize', lateCheck);
      lateCheck();
    }

    /* ---------- 4. 数字の数え上げ ---------- */
    var counts = arr('[data-count]');
    if (counts.length && !still && 'IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          cio.unobserve(en.target);
          var el = en.target, to = parseFloat(el.getAttribute('data-count')) || 0, t0 = performance.now(), dur = 1100;
          (function tick(now) {
            var k = Math.max(0, Math.min(1, (now - t0) / dur));
            el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        });
      }, { threshold: 0.6 });
      counts.forEach(function (el) { cio.observe(el); });
    }

    /* ---------- 6. カバーフロー ---------- */
    arr('[data-fx-cover]').forEach(function (box) {
      var items = Array.prototype.slice.call(box.children);
      var n = items.length;
      if (n < 3) return;
      box.classList.add('cf-on');
      box.tabIndex = 0;
      box.setAttribute('role', 'group');
      box.setAttribute('aria-roledescription', 'カルーセル');
      items.forEach(function (el) { el.classList.add('cf-i'); });
      var cur = 0, hover = false, seen = false, timer = 0, x0 = null, moved = false;
      var nav = d.createElement('div');
      nav.className = 'cf-nav';
      var prev = btn('‹', '前の画面'), next = btn('›', '次の画面');
      var dots = d.createElement('div');
      dots.className = 'cf-dots';
      items.forEach(function (_, i) {
        var b = d.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', (i + 1) + '枚目を表示');
        b.addEventListener('click', function () { go(i, true); });
        dots.appendChild(b);
      });
      nav.appendChild(prev);
      nav.appendChild(dots);
      nav.appendChild(next);
      box.parentNode.insertBefore(nav, box.nextSibling);
      function place() {
        var small = box.clientWidth < 640, sp = small ? 94 : 62, rot = small ? 0 : 24;
        items.forEach(function (el, i) {
          var p = i - cur;
          if (p > n / 2) p -= n;
          if (p < -n / 2) p += n;
          var ap = Math.abs(p);
          el.style.zIndex = String(10 - ap);
          el.style.opacity = ap > 2 ? '0' : (ap === 0 ? '1' : ap === 1 ? (small ? '.5' : '.62') : '.22');
          el.style.pointerEvents = ap > 1 ? 'none' : 'auto';
          el.style.transform = 'translateX(calc(-50% + ' + (p * sp) + '%)) translateZ(' + (-ap * 140) + 'px) rotateY(' + (-p * rot) + 'deg) scale(' + (1 - Math.min(ap, 2) * 0.13).toFixed(2) + ')';
          el.classList.toggle('is-cur', p === 0);
          if (p === 0) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
          dots.children[i].classList.toggle('on', p === 0);
        });
      }
      function size() {
        var h = 0;
        items.forEach(function (el) { h = Math.max(h, el.offsetHeight); });
        if (h) box.style.setProperty('--cf-h', h + 'px');
      }
      function go(i, user) {
        cur = ((i % n) + n) % n;
        place();
        if (user) { clearInterval(timer); timer = 0; }   // 人が操作したら、自動で送るのをやめる
      }
      function restart() {
        clearInterval(timer);
        timer = 0;
        if (still) return;
        timer = setInterval(function () { if (!hover && seen && !d.hidden) go(cur + 1); }, 4200);
      }
      prev.addEventListener('click', function () { go(cur - 1, true); });
      next.addEventListener('click', function () { go(cur + 1, true); });
      box.addEventListener('mouseenter', function () { hover = true; });
      box.addEventListener('mouseleave', function () { hover = false; });
      box.addEventListener('focusin', function () { hover = true; });
      box.addEventListener('focusout', function () { hover = false; });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { go(cur - 1, true); e.preventDefault(); }
        if (e.key === 'ArrowRight') { go(cur + 1, true); e.preventDefault(); }
      });
      box.addEventListener('pointerdown', function (e) {
        x0 = e.clientX;
        moved = false;
        if (e.pointerType !== 'mouse') { clearInterval(timer); timer = 0; }   // 指で触ったら、自動で送るのをやめる
      });
      box.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 40) { moved = true; go(cur + (dx < 0 ? 1 : -1), true); }
      });
      box.addEventListener('pointercancel', function () { x0 = null; });
      box.addEventListener('click', function (e) {
        if (moved) { moved = false; e.preventDefault(); return; }
        var it = e.target.closest ? e.target.closest('.cf-i') : null;
        var i = it ? items.indexOf(it) : -1;
        if (i >= 0 && i !== cur) { e.preventDefault(); go(i, true); }
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.25 }).observe(box);
      } else { seen = true; }
      arr('img', box).forEach(function (im) { if (!im.complete) im.addEventListener('load', size); });
      window.addEventListener('resize', function () { size(); place(); }, { passive: true });
      place();
      size();
      restart();
    });

    /* ---------- 7. カルーセル（横に流れる並び） ---------- */
    arr('[data-fx-carousel]').forEach(function (el) {
      el.classList.add('fxc');
      var nav = d.createElement('div');
      nav.className = 'fxc-nav';
      var prev = btn('‹', '前へ'), next = btn('›', '次へ');
      nav.appendChild(prev);
      nav.appendChild(next);
      var after = el.nextElementSibling && el.nextElementSibling.classList.contains('slide-bar') ? el.nextElementSibling : el;
      after.parentNode.insertBefore(nav, after.nextSibling);
      function stepW() {
        var a = el.children[0], b = el.children[1];
        if (a && b) return b.getBoundingClientRect().left - a.getBoundingClientRect().left;
        return el.clientWidth * 0.8;
      }
      function maxLeft() { return el.scrollWidth - el.clientWidth; }
      function upd() {
        var can = maxLeft() > 4;
        nav.style.display = can && (fine || window.innerWidth > 640) ? '' : 'none';
        prev.disabled = el.scrollLeft <= 2;
        next.disabled = el.scrollLeft >= maxLeft() - 2;
      }
      function move(dir) { el.scrollBy({ left: dir * stepW(), behavior: 'smooth' }); }
      prev.addEventListener('click', function () { move(-1); hold(); });
      next.addEventListener('click', function () { move(1); hold(); });
      el.addEventListener('scroll', function () { requestAnimationFrame(upd); }, { passive: true });
      window.addEventListener('resize', upd, { passive: true });
      // マウスでつかんで動かす
      var sx = null, sl = 0, dragged = false;
      el.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        sx = e.clientX;
        sl = el.scrollLeft;
        dragged = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (sx === null) return;
        var dx = e.clientX - sx;
        if (!dragged && Math.abs(dx) > 6) { dragged = true; el.classList.add('is-drag'); }
        if (dragged) el.scrollLeft = sl - dx;
      }, { passive: true });
      function drop() {
        if (sx === null) return;
        sx = null;
        if (dragged) { el.classList.remove('is-drag'); hold(); setTimeout(function () { dragged = false; }, 0); }
      }
      window.addEventListener('pointerup', drop);
      window.addEventListener('pointercancel', drop);
      el.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
      // 自動で送る（触っている間・画面の外では止める。端まで行ったら頭へ戻る）
      var auto = parseInt(el.getAttribute('data-fx-auto'), 10) || 0, over = false, seen = false, pause = 0;
      function hold() { pause = Date.now() + 6000; }
      if (auto && fine && !still) {
        el.addEventListener('mouseenter', function () { over = true; });
        el.addEventListener('mouseleave', function () { over = false; });
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.4 }).observe(el);
        } else { seen = true; }
        setInterval(function () {
          if (over || !seen || d.hidden || sx !== null || Date.now() < pause || maxLeft() <= 4) return;
          if (el.scrollLeft >= maxLeft() - 2) el.scrollTo({ left: 0, behavior: 'smooth' }); else move(1);
        }, auto);
      }
      upd();
    });

    /* ---------- 3. カードの縁が、カーソルを追って光る（カバーフローがカードの位置を決めたあとに足す） ---------- */
    if (fine) {
      arr('.fcard,.ncard,.p4card,.feat-card,.btcard,.cpoint,.case-card,.bpost,.rcard,.svc,.pick-card,.axis,.g-rel,.ccard,.xcard,.tpl-card').forEach(function (el) {
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        var r = d.createElement('i');
        r.className = 'fx-ring';
        r.setAttribute('aria-hidden', 'true');
        el.appendChild(r);
        el.classList.add('fx-glow');
      });
      d.addEventListener('pointermove', function (e) {
        var el = e.target.closest ? e.target.closest('.fx-glow') : null;
        if (!el) return;
        var b = el.getBoundingClientRect();
        el.style.setProperty('--gx', (e.clientX - b.left).toFixed(0) + 'px');
        el.style.setProperty('--gy', (e.clientY - b.top).toFixed(0) + 'px');
      }, { passive: true });
    }
  }

  /* ---------- 8. 狭い画面のメニュー ---------- */
  function menu() {
    var links = d.querySelector('header .nav-links'), cta = d.querySelector('header .nav-cta');
    if (!links || !cta) return;
    var href = function (q) { var a = cta.querySelector('a[href*="' + q + '"]'); return a ? a.getAttribute('href') : ''; };
    var doc = href('request.html'), line = href('line-harness'), login = href('app-login');
    var open = d.createElement('button');
    open.type = 'button';
    open.className = 'fxm-btn';
    open.setAttribute('aria-label', 'メニューを開く');
    open.setAttribute('aria-expanded', 'false');
    open.setAttribute('aria-controls', 'fxm');
    open.innerHTML = '<i></i><i></i>';
    cta.appendChild(open);
    var p = d.createElement('div');
    p.id = 'fxm';
    p.className = 'fxm';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-modal', 'true');
    p.setAttribute('aria-label', 'メニュー');
    p.innerHTML = '<div class="fxm-in"><div class="fxm-top"><span>メニュー</span><button type="button" class="fxm-x" aria-label="メニューを閉じる"></button></div>'
      + '<nav class="fxm-list" aria-label="メニュー"></nav><div class="fxm-act"></div></div>';
    var list = p.querySelector('.fxm-list'), act = p.querySelector('.fxm-act');
    arr('a', links).forEach(function (a, i) {
      var c = d.createElement('a');
      c.href = a.getAttribute('href');
      c.innerHTML = '<span>0' + (i + 1) + '</span>';
      c.appendChild(d.createTextNode(a.textContent));
      if (a.getAttribute('aria-current')) c.setAttribute('aria-current', 'page');
      list.appendChild(c);
    });
    var add = function (url, text, cls, out) {
      if (!url) return;
      var c = d.createElement('a');
      c.href = url;
      c.textContent = text;
      if (cls) c.className = cls;
      if (out) { c.target = '_blank'; c.rel = 'noopener'; }
      act.appendChild(c);
    };
    add(doc, '資料請求（無料）', 'main');
    add(doc && doc.replace('request.html', 'reserve.html'), 'オンライン説明を予約する');
    add(line, 'LINEで相談する', '', true);
    add(login, 'ログイン');
    d.body.appendChild(p);
    var on = false;
    function set(v, focus) {
      if (on === v) return;
      on = v;
      p.classList.toggle('on', v);
      open.setAttribute('aria-expanded', v ? 'true' : 'false');
      root.style.overflow = v ? 'hidden' : '';
      // 開いているあいだは、うしろの画面に Tab で入らないようにする
      Array.prototype.forEach.call(d.body.children, function (el) { if (el !== p) { if (v) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } });
      if (v) p.querySelector('.fxm-x').focus({ preventScroll: true });
      else if (focus) open.focus({ preventScroll: true });
    }
    open.addEventListener('click', function () { set(true); });
    p.querySelector('.fxm-x').addEventListener('click', function () { set(false, true); });
    p.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    d.addEventListener('keydown', function (e) { if (on && e.key === 'Escape') set(false, true); });
    window.addEventListener('resize', function () { if (on && window.innerWidth > 1080) set(false); }, { passive: true });
    window.addEventListener('pageshow', function () { set(false); });
  }
  if (d.body) menu(); else d.addEventListener('DOMContentLoaded', menu);
  if (d.body) ready(); else d.addEventListener('DOMContentLoaded', ready);
})();
