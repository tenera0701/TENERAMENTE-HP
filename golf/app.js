/*
 * ゴルフの悩み診断 — 動き（画面の切りかえ・点数・図・損マップ・PR）
 * 中身の文章は data.js、PR のリンクは affiliates.js を直してください。
 * 外部への送信・計測はしていません（保存はこの端末の localStorage だけ）。
 */
(function () {
  'use strict';

  var D = window.GOLF_DATA;
  var AFF = window.GOLF_AFFILIATES || { settings: {}, items: {} };
  var app = document.getElementById('app');
  var announceEl = document.getElementById('announce');
  var firstRender = true;

  /* ------------------------------------------------------------ 小道具 */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function store(kind) {
    return {
      get: function (k, def) {
        try { var v = window[kind].getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
      },
      set: function (k, v) {
        try { window[kind].setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できなくても動く */ }
      }
    };
  }
  var local = store('localStorage');
  var session = store('sessionStorage');
  var KEY_CHECKS = 'aigc_checks_v1';
  var KEY_MAP = 'aigc_map_v1';
  var KEY_ANS = 'aigc_answers_v1';
  var KEY_TEST = 'aigc_test_v1';
  var KEY_LAST = 'aigc_last_v1';

  function announce(t) {
    announceEl.textContent = '';
    setTimeout(function () { announceEl.textContent = t; }, 30);
  }
  function today() {
    var d = new Date();
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  /* 型の名前: | は改行してよい所。plain は文字だけ、phrase は改行の単位ごとに包む */
  function plain(name) { return String(name).replace(/\|/g, ''); }
  function phrase(name) {
    return String(name).split('|').map(function (p) { return '<span class="nb">' + esc(p) + '</span>'; }).join('<wbr>');
  }
  function isUrl(u) { return typeof u === 'string' && /^https?:\/\/\S+$/i.test(u.trim()); }

  /* ------------------------------------------------------------ ?from= */
  var FROM = (function () {
    try {
      var v = new URLSearchParams(location.search).get('from');
      return v && /^[A-Za-z0-9_-]{1,32}$/.test(v) ? v : '';
    } catch (e) { return ''; }
  })();

  /* ------------------------------------------------------------ PR */
  function affActive(key) {
    var it = AFF.items && AFF.items[key];
    return !!(it && isUrl(it.url));
  }
  function anyAffActive() {
    return Object.keys(AFF.items || {}).some(affActive);
  }
  function affUrl(key) {
    var it = AFF.items[key];
    var u = it.url.trim();
    var f = FROM || (AFF.settings && AFF.settings.fromDefault) || '';
    if (u.indexOf('{from}') !== -1) {
      u = u.split('{from}').join(encodeURIComponent(f));
    } else if (it.fromParam && f) {
      try {
        var url = new URL(u);
        url.searchParams.set(it.fromParam, f);
        u = url.toString();
      } catch (e) { /* そのまま */ }
    }
    return u;
  }
  function prLink(k, cls, inner) {
    return '<a class="' + cls + '" href="' + esc(affUrl(k)) + '" rel="sponsored nofollow noopener" target="_blank">' + inner + '</a>';
  }
  var NEW_TAB = '<span class="sr-only">（新しいタブで開きます）</span>';
  function lessonCard(k) {
    var it = AFF.items[k];
    return '<li>' + prLink(k, 'pr-lesson',
      (it.free ? '<span class="pr-tag pr-tag-free">無料</span>' : (it.price ? '<span class="pr-tag">' + esc(it.price) + '</span>' : '')) +
      '<span class="pr-name">' + esc(it.name) + '</span>' +
      (it.note ? '<span class="pr-desc">' + esc(it.note) + '</span>' : '') +
      '<span class="pr-go">' + esc(it.button || '詳しく見る') + NEW_TAB + '</span>') + '</li>';
  }
  function pixel(u) { return isUrl(u) ? '<img class="pr-px" src="' + esc(u) + '" width="1" height="1" alt="">' : ''; }
  function priceLine() { return AFF.checked ? '<p class="pr-date">値段は' + esc(AFF.checked) + 'に見たもの。変わることがあります。</p>' : ''; }
  function gearCard(k) {
    var it = AFF.items[k];
    return '<li>' + prLink(k, 'pr-gear',
      (isUrl(it.img) ? '<span class="pr-photo"><img src="' + esc(it.img) + '" alt="" width="240" height="240" loading="lazy" decoding="async" onerror="this.parentNode.hidden=true"></span>' : '') +
      '<span class="pr-body"><span class="pr-name">' + esc(it.name) + '</span>' +
      (it.price ? '<span class="pr-price">' + esc(it.price) + '</span>' : '') +
      (it.note ? '<span class="pr-desc">' + esc(it.note) + '</span>' : '') +
      '<span class="pr-go">' + esc(it.button || '詳しく見る') + NEW_TAB + '</span></span>') + '</li>';
  }
  /* 横長の画像の広告（文のカードのすぐ下に置く） */
  function bannerOf(k) {
    var it = AFF.items[k], b = it.banner;
    if (!b || !isUrl(b.url) || !isUrl(b.img)) return pixel(it.pixel);
    return '<a class="pr-banner" href="' + esc(b.url) + '" rel="sponsored nofollow noopener" target="_blank">' +
      '<img src="' + esc(b.img) + '" alt="' + esc(b.alt) + '" width="' + b.w + '" height="' + b.h + '">' + NEW_TAB + '</a>' + pixel(it.pixel) + pixel(b.pixel);
  }
  /* 一番上に出す物（affiliates.js の pickup） */
  function pickKeys() { return (AFF.pickup || []).filter(affActive); }
  function pickBlock() {
    var keys = pickKeys();
    if (!keys.length) return '';
    return '<section class="pr-box pr-pick" aria-labelledby="pr-p"><h3 class="h3" id="pr-p"><span class="pr-badge">PR</span>まず見てほしい、この2つ</h3><ul class="pr-list">' +
      keys.map(function (k) {
        return AFF.items[k].kind === 'gear' ? gearCard(k) : lessonCard(k).replace(/<\/li>$/, bannerOf(k) + '</li>');
      }).join('') + '</ul>' + priceLine() + '</section>';
  }
  function prBlock(pr) {
    var pick = pickKeys();
    var rest = function (k) { return affActive(k) && pick.indexOf(k) === -1; };
    var lessons = (AFF.lessonOrder || []).filter(rest);
    var gear = ((pr && pr.gear) || []).filter(rest).slice(0, 4);
    /* 「無料」は、無料で体験できる物が1つでも出ているときだけ書く */
    var free = lessons.some(function (k) { return AFF.items[k].free; });
    var h = pickBlock();
    if (lessons.length) {
      h += '<section class="pr-box" aria-labelledby="pr-h">' +
        '<h3 class="h3" id="pr-h"><span class="pr-badge">PR</span>' +
        (free ? '<span class="nb">無料の体験レッスンで、</span><span class="nb">アドバイスをもらおう</span>' : '<span class="nb">プロに見てもらって、</span><span class="nb">アドバイスをもらおう</span>') + '</h3>' +
        '<p class="pr-note">自分のくせは、自分では見えにくい。1回見てもらうと、直す所がはっきりします。</p>' +
        '<ul class="pr-list">' + lessons.map(lessonCard).join('') + '</ul></section>';
    }
    if (gear.length) {
      h += '<section class="pr-box" aria-labelledby="pr-g">' +
        '<h3 class="h3" id="pr-g"><span class="pr-badge">PR</span>悩みに合う練習グッズ</h3>' +
        '<ul class="pr-list">' + gear.map(gearCard).join('') + '</ul></section>';
    }
    return h;
  }

  /* ------------------------------------------------------------ 関連リール */
  function reelBlock(id) {
    var r = id && D.reels[id];
    var has = r && isUrl(r.url);
    var url = has ? r.url.trim() : D.account.profileUrl;
    var title = r ? '「' + r.title + '」' : '100切りの図解リール';
    var sub = has ? '解説リールを見る（Instagram）' : (r ? 'プロフィールの投稿から見られます' : '@ai_golfcoach のプロフィールへ');
    return '<a class="reel" href="' + esc(url) + '" target="_blank" rel="noopener">' +
      '<span class="reel-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>' +
      '<span class="reel-text"><span class="reel-kicker">関連リール</span><span class="reel-title">' + esc(title) + '</span>' +
      '<span class="reel-sub">' + esc(sub) + '</span></span>' +
      '<span class="sr-only">（新しいタブで開きます）</span></a>';
  }

  /* ============================================================ 図（SVG） */
  var C = {
    cream: '#F4EEDD', orange: '#FF7A3A', orange2: '#F26A2E', yellow: '#FFDD6B', good: '#2EE59D',
    ink: '#10241A', bg: '#2B5636', bg2: '#244A2F', g1: '#4F9C50', g2: '#448C47', rough: '#2F6B37',
    soil: '#6B4A2E', soil2: '#57391F', sand: '#E6D3A0', water: '#4C8FB5', tree: '#1F4A2A'
  };
  function tw(text, size) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += text.charCodeAt(i) < 0x2E80 ? size * 0.6 : size;
    return w;
  }
  function chip(x, y, text, kind, anchor, size) {
    size = size || 12;
    var pal = {
      orange: [C.orange2, '#fff'], yellow: [C.yellow, C.ink], good: [C.good, C.ink],
      cream: [C.cream, C.ink], dark: ['rgba(16,36,26,.88)', C.cream]
    }[kind || 'orange'];
    var w = tw(text, size) + 14, h = size + 10;
    var x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    return '<g><rect x="' + (x0 + 1) + '" y="' + (y + 2) + '" width="' + w + '" height="' + h + '" rx="' + (h / 2.6) + '" fill="rgba(0,0,0,.28)"/>' +
      '<rect x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (h / 2.6) + '" fill="' + pal[0] + '"/>' +
      '<text x="' + (x0 + w / 2) + '" y="' + (y + h / 2 + size * 0.36) + '" font-size="' + size + '" text-anchor="middle" fill="' + pal[1] + '" font-weight="900">' + esc(text) + '</text></g>';
  }
  function txt(x, y, t, size, fill, anchor, weight) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 11) + '" fill="' + (fill || C.cream) + '" text-anchor="' + (anchor || 'start') + '" font-weight="' + (weight || 800) + '">' + esc(t) + '</text>';
  }
  function ball(x, y, r) {
    r = r || 7;
    return '<ellipse cx="' + (x + 1.5) + '" cy="' + (y + r * 0.9) + '" rx="' + r * 0.9 + '" ry="' + r * 0.35 + '" fill="rgba(0,0,0,.25)"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FBFAF5" stroke="#CFCAB9" stroke-width="1"/>' +
      '<circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.3) + '" r="' + r * 0.3 + '" fill="#fff"/>';
  }
  function stake(x, y, color) {
    color = color || '#FAFAF5';
    return '<rect x="' + (x - 2.5) + '" y="' + (y - 16) + '" width="5" height="18" rx="1.5" fill="' + color + '" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>' +
      '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="5" ry="1.6" fill="rgba(0,0,0,.25)"/>';
  }
  function tree(x, y, r) {
    return '<circle cx="' + (x + 2) + '" cy="' + (y + 3) + '" r="' + r + '" fill="rgba(0,0,0,.25)"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + C.tree + '"/>' +
      '<circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.3) + '" r="' + r * 0.55 + '" fill="#2C6339"/>';
  }
  function arrowHead(x, y, ang, color, s) {
    s = s || 8;
    var a1 = ang + 2.6, a2 = ang - 2.6;
    return '<path d="M' + x + ' ' + y + ' L' + (x + Math.cos(a1) * s) + ' ' + (y + Math.sin(a1) * s) + ' L' + (x + Math.cos(a2) * s) + ' ' + (y + Math.sin(a2) * s) + 'Z" fill="' + color + '"/>';
  }
  function svg(inner, label, vb) {
    return '<svg class="fig-svg" viewBox="' + (vb || '0 0 320 200') + '" role="img" aria-label="' + esc(label) + '" xmlns="http://www.w3.org/2000/svg">' +
      '<title>' + esc(label) + '</title>' + inner + '</svg>';
  }
  /* 背景: 上から見たコース */
  function bgField(opts) {
    opts = opts || {};
    var s = '<rect width="320" height="200" fill="' + C.rough + '"/>';
    var l = opts.l == null ? 90 : opts.l, r = opts.r == null ? 230 : opts.r;
    for (var i = 0; i < 8; i++) {
      s += '<rect x="' + l + '" y="' + (i * 25) + '" width="' + (r - l) + '" height="25" fill="' + (i % 2 ? C.g1 : C.g2) + '"/>';
    }
    return s;
  }
  /* 背景: 断面（空・芝・土） */
  function bgSide(groundY) {
    var g = groundY || 140;
    var s = '<rect width="320" height="200" fill="' + C.bg + '"/>' +
      '<rect y="' + (g - 8) + '" width="320" height="10" fill="#5DAF5B"/>' +
      '<rect y="' + (g + 2) + '" width="320" height="' + (200 - g) + '" fill="' + C.soil + '"/>';
    for (var i = 0; i < 4; i++) s += '<rect y="' + (g + 12 + i * 14) + '" width="320" height="3" fill="' + C.soil2 + '" opacity=".7"/>';
    return s;
  }
  function bgPlain() {
    return '<rect width="320" height="200" fill="' + C.bg + '"/>' +
      '<ellipse cx="160" cy="186" rx="150" ry="22" fill="#3E8443"/><ellipse cx="160" cy="184" rx="120" ry="14" fill="#4B9A4D"/>';
  }

  /* 白い関節人形（正面から。目標は右） */
  var POSE = {
    address: { head: [50, 18], neck: [50, 31], sR: [37, 40], sL: [63, 40], eR: [43, 62], eL: [57, 62], hands: [50, 80],
      hipR: [42, 88], hipL: [58, 88], kR: [39, 120], kL: [61, 120], fR: [35, 154], fL: [65, 154], club: [48, 152] },
    follow: { head: [47, 19], neck: [48, 32], sR: [36, 42], sL: [61, 39], eR: [55, 64], eL: [66, 59], hands: [74, 73],
      hipR: [44, 88], hipL: [60, 87], kR: [47, 120], kL: [62, 120], fR: [40, 152], fL: [66, 154], club: [97, 44] },
    late: { head: [45, 19], neck: [46, 32], sR: [34, 41], sL: [59, 39], eR: [33, 60], eL: [45, 54], hands: [31, 72],
      hipR: [46, 88], hipL: [62, 87], kR: [42, 120], kL: [64, 120], fR: [36, 154], fL: [66, 154], club: [6, 34] }
  };
  function limb(a, b, w) {
    return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#B9B09A" stroke-width="' + (w + 2.4) + '" stroke-linecap="round"/>' +
      '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#F4EEDD" stroke-width="' + w + '" stroke-linecap="round"/>';
  }
  function joint(p, r) {
    return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r || 4.2) + '" fill="#E4DCC8" stroke="#B9B09A" stroke-width="1.2"/>';
  }
  function doll(name, x, y, sc) {
    var p = POSE[name];
    var s = '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">';
    s += '<ellipse cx="50" cy="157" rx="26" ry="4" fill="rgba(0,0,0,.25)"/>';
    // 脚
    s += limb(p.hipR, p.kR, 9) + limb(p.kR, p.fR, 8) + limb(p.hipL, p.kL, 9) + limb(p.kL, p.fL, 8);
    s += joint(p.kR) + joint(p.kL);
    s += '<ellipse cx="' + p.fR[0] + '" cy="' + (p.fR[1] + 2) + '" rx="6" ry="3" fill="#E4DCC8" stroke="#B9B09A"/>';
    s += '<ellipse cx="' + p.fL[0] + '" cy="' + (p.fL[1] + 2) + '" rx="6" ry="3" fill="#E4DCC8" stroke="#B9B09A"/>';
    // 胴
    s += '<path d="M' + p.sR[0] + ' ' + p.sR[1] + ' L' + p.sL[0] + ' ' + p.sL[1] + ' L' + (p.hipL[0] + 1) + ' ' + p.hipL[1] + ' L' + (p.hipR[0] - 1) + ' ' + p.hipR[1] + 'Z" fill="#F1EBDA" stroke="#B9B09A" stroke-width="2" stroke-linejoin="round"/>';
    s += '<ellipse cx="' + ((p.hipR[0] + p.hipL[0]) / 2) + '" cy="' + (p.hipR[1] + 1) + '" rx="11" ry="6" fill="#E9E2D0" stroke="#B9B09A" stroke-width="1.4"/>';
    s += limb(p.neck, [p.neck[0], p.neck[1] + 6], 7);
    // クラブ
    s += '<line x1="' + p.hands[0] + '" y1="' + p.hands[1] + '" x2="' + p.club[0] + '" y2="' + p.club[1] + '" stroke="#D9D3C2" stroke-width="2.4" stroke-linecap="round"/>';
    var ang = Math.atan2(p.club[1] - p.hands[1], p.club[0] - p.hands[0]);
    s += '<g transform="translate(' + p.club[0] + ' ' + p.club[1] + ') rotate(' + (ang * 180 / Math.PI) + ')"><rect x="-2" y="-4" width="10" height="8" rx="2" fill="' + C.orange2 + '" stroke="#A63D10" stroke-width="1"/></g>';
    // 腕
    s += limb(p.sR, p.eR, 7) + limb(p.eR, p.hands, 6.5) + limb(p.sL, p.eL, 7) + limb(p.eL, p.hands, 6.5);
    s += joint(p.sR, 5) + joint(p.sL, 5) + joint(p.eR) + joint(p.eL) + joint(p.hands, 4.6);
    // 頭
    s += '<ellipse cx="' + p.head[0] + '" cy="' + p.head[1] + '" rx="10" ry="12" fill="#F4EEDD" stroke="#B9B09A" stroke-width="1.8"/>';
    s += '<ellipse cx="' + (p.head[0] - 3) + '" cy="' + (p.head[1] - 4) + '" rx="3.5" ry="4" fill="#fff" opacity=".6"/>';
    s += '</g>';
    return s;
  }

  var FIGS = {
    lowpoint: function () {
      var s = bgSide(140), pts = [], good = [];
      for (var x = 16; x <= 304; x += 6) {
        pts.push(x + ',' + (136 - 0.005 * (x - 116) * (x - 116)).toFixed(1));
        good.push(x + ',' + (139 - 0.005 * (x - 204) * (x - 204)).toFixed(1));
      }
      s += '<polyline points="' + good.join(' ') + '" fill="none" stroke="' + C.good + '" stroke-width="3" stroke-dasharray="6 6" opacity=".9"/>';
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + C.orange + '" stroke-width="4.5" stroke-linecap="round"/>';
      [[98, 128], [104, 122], [92, 124], [110, 126], [86, 129]].forEach(function (d) {
        s += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="3" fill="' + C.soil2 + '"/>';
      });
      s += ball(168, 124, 8);
      s += '<circle cx="116" cy="136" r="6" fill="#fff" stroke="' + C.orange2 + '" stroke-width="3"/>';
      s += '<circle cx="204" cy="139" r="5" fill="#fff" stroke="' + C.good + '" stroke-width="3"/>';
      s += chip(12, 12, '× 最下点がボールの手前', 'yellow', 'start', 12);
      s += chip(12, 40, '◯ 直す: 最下点をボールの先へ', 'good', 'start', 12);
      s += chip(116, 150, '最下点', 'orange', 'middle');
      s += txt(308, 164, '手前の地面に当たる → ダフリ', 11, C.cream, 'end') + txt(308, 182, '浮いて球の頭に当たる → トップ', 11, C.cream, 'end');
      return svg(s, '断面の図。クラブの通り道の一番低い所（最下点）がボールの手前にあると、地面に当たってダフリ、浮いて当たるとトップになる。直すには最下点をボールの先へ。');
    },
    slice: function () {
      var s = bgField();
      s += tree(40, 40, 18) + tree(286, 70, 16) + tree(30, 130, 14);
      s += '<line x1="160" y1="182" x2="160" y2="26" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="5 6" opacity=".8"/>';
      s += txt(166, 34, '目標', 11);
      s += '<path d="M160 180 Q172 96 262 44" fill="none" stroke="' + C.yellow + '" stroke-width="4.5" stroke-linecap="round"/>';
      s += arrowHead(262, 44, Math.atan2(44 - 70, 262 - 225), C.yellow, 12);
      s += '<g transform="translate(160 184) rotate(18)"><rect x="-16" y="-3.5" width="32" height="7" rx="3" fill="' + C.orange2 + '" stroke="#A63D10"/></g>';
      s += ball(160, 176, 5);
      s += chip(176, 168, 'フェースが右向き', 'orange');
      s += chip(214, 70, '右へ曲がる', 'yellow', 'start');
      return svg(s, '上から見た図。フェースが右を向いて当たると、球は右へ飛び出して、さらに右へ曲がる（スライス）。');
    },
    grip: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      function fist(cx, n, ok) {
        var g = '<rect x="' + (cx - 7) + '" y="26" width="14" height="160" rx="6" fill="#2B2B2B"/>';
        g += '<rect x="' + (cx - 34) + '" y="58" width="62" height="74" rx="22" fill="#F4EEDD" stroke="#B9B09A" stroke-width="2"/>';
        g += '<rect x="' + (cx - 2) + '" y="96" width="14" height="48" rx="7" fill="#EDE6D2" stroke="#B9B09A" stroke-width="1.6"/>';
        for (var i = 0; i < 4; i++) {
          var kx = cx - 22 + i * 13, vis = i < n;
          g += '<circle cx="' + kx + '" cy="66" r="6.5" fill="' + (vis ? '#fff' : '#E4DCC8') + '" stroke="' + (vis ? (ok ? C.good : C.orange) : '#C9C0AA') + '" stroke-width="' + (vis ? 3 : 1) + '" opacity="' + (vis ? 1 : .5) + '"/>';
        }
        g += '<path d="M' + (cx + 3) + ' 98 L' + (cx + 14) + ' 84" stroke="' + C.orange2 + '" stroke-width="2.5" stroke-linecap="round"/>';
        return g;
      }
      s += fist(88, 1, false) + fist(234, 2, true);
      s += chip(88, 150, '× こぶし1つ', 'yellow', 'middle', 13);
      s += chip(88, 174, 'フェースが開きやすい', 'dark', 'middle', 11);
      s += chip(234, 150, '◯ こぶし2つ', 'good', 'middle', 13);
      s += chip(234, 174, 'V字は右肩へ', 'dark', 'middle', 11);
      s += txt(160, 18, '構えて見下ろした左手', 11, C.cream, 'middle');
      return svg(s, '左手の握りの図。構えて見下ろしたとき、こぶしが1つしか見えないとフェースが開きやすい。こぶしが2つ見え、親指と人差し指のV字が右肩を向くのが目安。');
    },
    release: function () {
      var s = bgPlain() + doll('follow', 92, 14, 1.0);
      s += '<circle cx="166" cy="87" r="13" fill="none" stroke="' + C.orange + '" stroke-width="3"/>';
      s += chip(186, 66, '右手が左手の上', 'orange', 'start', 13);
      s += chip(186, 96, 'フェースが閉じる', 'good', 'start', 12);
      s += chip(14, 14, 'フォロー（打ったあと）', 'dark', 'start', 11);
      return svg(s, '白い人形の図。打ったあとのフォローで、右手が左手の上を通るように腕を返すと、フェースが閉じやすい。');
    },
    late: function () {
      var s = bgPlain() + doll('late', 120, 14, 1.0);
      s += chip(206, 92, '体が先に回る', 'yellow', 'start', 12);
      s += chip(14, 108, '腕が遅れる', 'orange', 'start', 13);
      s += chip(14, 138, 'フェースが開く', 'dark', 'start', 12);
      s += '<path d="M200 104 q-14 -2 -20 4" fill="none" stroke="' + C.yellow + '" stroke-width="2.5"/>';
      return svg(s, '白い人形の図。強く振ると体が先に回って腕とクラブが遅れ、フェースが開いたまま当たりやすい（振り遅れ）。');
    },
    meet: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      s += '<path d="M58 70 Q60 44 110 40 L222 40 Q266 44 266 86 Q266 140 214 150 L104 150 Q58 146 58 108Z" fill="#2A2D2B" stroke="#5B605C" stroke-width="3"/>';
      for (var i = 0; i < 6; i++) s += '<line x1="96" y1="' + (66 + i * 14) + '" x2="232" y2="' + (66 + i * 14) + '" stroke="#3E4440" stroke-width="2"/>';
      s += '<circle cx="164" cy="95" r="20" fill="none" stroke="' + C.orange + '" stroke-width="3" stroke-dasharray="4 4"/>';
      [[92, 70], [238, 124], [120, 136], [222, 58], [86, 118], [246, 92]].forEach(function (d) {
        s += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="5.5" fill="' + C.yellow + '" stroke="' + C.ink + '"/>';
      });
      [[160, 92], [168, 99], [158, 101], [170, 89]].forEach(function (d) {
        s += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="5" fill="' + C.good + '" stroke="' + C.ink + '"/>';
      });
      s += chip(164, 160, '芯', 'orange', 'middle', 13);
      s += chip(14, 14, '● 力むと当たる所がバラバラ', 'yellow', 'start', 11);
      s += chip(306, 14, '● 8割で芯の近くに', 'good', 'end', 11);
      return svg(s, 'ドライバーのフェースの図。力むと当たる場所がバラバラになり、8割の力で振ると芯の近くに集まりやすい（イメージ）。');
    },
    obfan: function () {
      var s = bgField({ l: 96, r: 224 });
      for (var y = 20; y <= 160; y += 35) s += stake(70, y) + stake(250, y);
      s += '<path d="M160 186 L52 20 L268 20Z" fill="' + C.orange + '" opacity=".22"/>';
      s += '<path d="M160 186 L52 20 M160 186 L268 20" stroke="' + C.orange + '" stroke-width="2.5" stroke-dasharray="6 5"/>';
      s += '<path d="M160 186 L118 20 L202 20Z" fill="' + C.good + '" opacity=".3"/>';
      s += '<path d="M160 186 L118 20 M160 186 L202 20" stroke="' + C.good + '" stroke-width="2.5"/>';
      s += ball(160, 184, 5);
      s += chip(8, 52, 'OB ＋2打', 'yellow', 'start', 12);
      s += chip(312, 52, 'OB ＋2打', 'yellow', 'end', 12);
      s += chip(160, 120, '8割・UT', 'good', 'middle', 12);
      s += chip(160, 150, '全力・ドライバー', 'orange', 'middle', 11);
      s += txt(312, 194, '曲がる幅のイメージ', 10, C.cream, 'end', 700);
      return svg(s, '上から見た図。全力で振ったりドライバーを持ったりすると曲がる幅が広がり、OB杭を越えやすい。8割やUTなら幅がせまい（イメージ）。OBは1回で2打の損。');
    },
    aim: function () {
      var s = bgField({ l: 70, r: 236 });
      for (var y = 16; y <= 176; y += 32) s += stake(262, y);
      s += '<line x1="190" y1="186" x2="153" y2="24" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="5 6"/>';
      s += txt(150, 18, 'ねらい', 11, C.cream, 'end');
      s += '<path d="M190 182 Q166 80 214 30" fill="none" stroke="' + C.yellow + '" stroke-width="4" stroke-linecap="round"/>';
      s += arrowHead(214, 30, Math.atan2(30 - 52, 214 - 196), C.yellow, 11);
      s += ball(190, 182, 5);
      s += chip(296, 100, 'OB', 'yellow', 'end', 12);
      s += chip(14, 104, '広い方をねらう', 'good', 'start', 13);
      s += chip(14, 134, '曲がっても残る', 'dark', 'start', 11);
      s += txt(200, 196, 'OB側にティーアップ', 10, C.cream, 'start', 700);
      return svg(s, '上から見た図。右がOBのホールでは、OB側にティーアップして広い左側をねらうと、右へ曲がってもフェアウェイに残りやすい。');
    },
    stance: function () {
      var s = '<rect width="320" height="200" fill="' + C.g2 + '"/>';
      for (var i = 0; i < 8; i++) s += '<rect y="' + (i * 25) + '" width="320" height="12" fill="' + C.g1 + '" opacity=".5"/>';
      function shoe(x) {
        return '<rect x="' + (x - 16) + '" y="40" width="32" height="64" rx="15" fill="#F4EEDD" stroke="#B9B09A" stroke-width="2"/>' +
          '<rect x="' + (x - 11) + '" y="48" width="22" height="20" rx="9" fill="#E4DCC8"/>';
      }
      s += shoe(90) + shoe(230);
      s += txt(90, 30, '右足', 11, C.cream, 'middle') + txt(230, 30, '左足', 11, C.cream, 'middle');
      s += '<line x1="40" y1="130" x2="282" y2="130" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="4 5"/>';
      s += arrowHead(296, 130, 0, C.cream, 10) + txt(300, 148, '目標', 10, C.cream, 'end');
      s += ball(160, 130, 8) + ball(214, 130, 8);
      s += chip(160, 150, 'アイアン: 真ん中', 'good', 'middle', 12);
      s += chip(226, 172, 'ドライバー: 左足寄り', 'orange', 'middle', 12);
      s += chip(14, 172, '右打ち', 'dark', 'start', 10);
      return svg(s, '足とボールの位置の図（右打ち・正面から）。アイアンはボールを真ん中あたり、ドライバーは左足寄りに置くのが目安。');
    },
    puttlong: function () {
      var s = '<rect width="320" height="200" fill="#3E8644"/><ellipse cx="160" cy="104" rx="152" ry="92" fill="#5BAE5A"/>';
      s += '<circle cx="236" cy="92" r="40" fill="' + C.good + '" opacity=".18" stroke="' + C.good + '" stroke-width="2.5" stroke-dasharray="6 5"/>';
      s += '<ellipse cx="236" cy="92" rx="7" ry="5" fill="#1B2A1F"/>';
      s += '<line x1="236" y1="92" x2="236" y2="40" stroke="#F4EEDD" stroke-width="2"/><path d="M236 40 L258 47 L236 54Z" fill="' + C.orange2 + '"/>';
      s += '<path d="M52 150 Q140 120 216 104" fill="none" stroke="' + C.good + '" stroke-width="3.5" stroke-linecap="round"/>';
      s += '<path d="M52 150 Q120 140 150 134" fill="none" stroke="' + C.yellow + '" stroke-width="3" stroke-dasharray="5 5"/>';
      s += '<path d="M52 150 Q170 110 292 76" fill="none" stroke="' + C.yellow + '" stroke-width="3" stroke-dasharray="5 5"/>';
      s += ball(52, 150, 6) + ball(216, 104, 5);
      s += chip(206, 140, '1mに止める', 'good', 'start', 13);
      s += chip(14, 14, '大きくショート・オーバー → 3パット', 'yellow', 'start', 11);
      s += txt(276, 124, '1m', 12, C.cream, 'start', 900);
      return svg(s, 'グリーンの図。長いパットは入れようとするより、カップの周り1mの円に止めると3パットが減りやすい。');
    },
    putt1m: function () {
      var s = '<rect width="320" height="200" fill="#3E8644"/><rect x="0" y="60" width="320" height="90" fill="#5BAE5A"/>';
      s += '<ellipse cx="252" cy="106" rx="11" ry="7" fill="#1B2A1F"/>';
      s += '<line x1="84" y1="130" x2="252" y2="130" stroke="' + C.cream + '" stroke-width="2"/>';
      s += '<line x1="84" y1="124" x2="84" y2="136" stroke="' + C.cream + '" stroke-width="2"/><line x1="252" y1="124" x2="252" y2="136" stroke="' + C.cream + '" stroke-width="2"/>';
      s += chip(168, 134, '1m', 'cream', 'middle', 12);
      s += '<path d="M90 106 L238 106" stroke="' + C.good + '" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>';
      s += ball(84, 106, 7);
      for (var i = 0; i < 10; i++) s += '<circle cx="' + (78 + i * 18) + '" cy="40" r="6" fill="' + (i < 7 ? C.good : 'none') + '" stroke="' + C.good + '" stroke-width="2"/>';
      s += txt(160, 24, '10球続けて入れる（外したら0から）', 11, C.cream, 'middle');
      s += chip(14, 166, '打ったあと、顔を残す', 'orange', 'start', 12);
      return svg(s, '1mのパットの図。1mを10球続けて入れる練習。外したら0から数え直す。');
    },
    practice: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      s += txt(16, 30, '1ラウンドで使う回数', 13, C.cream, 'start', 900);
      s += txt(16, 64, 'パット', 12) + '<rect x="96" y="50" width="206" height="22" rx="6" fill="' + C.orange + '"/>' + txt(296, 66, '約34回', 13, '#fff', 'end', 900);
      s += txt(16, 104, 'ドライバー', 12) + '<rect x="96" y="90" width="84" height="22" rx="6" fill="' + C.cream + '"/>' + txt(186, 106, '多くても14回', 12, C.cream, 'start', 900);
      s += '<line x1="96" y1="44" x2="96" y2="120" stroke="' + C.cream + '" stroke-width="1.5" opacity=".6"/>';
      s += txt(16, 150, 'パット: Shot Scope の計測（ハンデ25の平均 34.3）', 10, C.cream, 'start', 600);
      s += txt(16, 168, 'ドライバー: パー72（パー4・パー5が14ホール）の場合', 10, C.cream, 'start', 600);
      s += chip(304, 176, '練習の1/3はパターに', 'good', 'end', 11);
      return svg(s, '棒グラフ。1ラウンドで使う回数は、パットが約34回（Shot Scope・ハンデ25の平均）、ドライバーは多くても14回（パー72の場合）。');
    },
    wedge: function () {
      var s = bgPlain() + doll('address', 150, 14, 1.0);
      s += '<path d="M200 94 Q156 104 150 96 Q126 74 136 68 Q124 48 138 36" fill="none" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="4 5" opacity=".6"/>';
      [[150, 96, '腰', 'good'], [136, 68, '胸', 'yellow'], [138, 36, '肩', 'orange']].forEach(function (p) {
        s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="' + C[p[3]] + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
        s += chip(p[0] - 14, p[1] - 11, p[2] + 'の高さ', p[3], 'end', 12);
      });
      s += chip(306, 160, '振り幅3つで距離を覚える', 'dark', 'end', 11);
      return svg(s, '白い人形の図。ウェッジの振り幅を腰・胸・肩の3つに決めて、それぞれ何ヤード飛ぶかを覚える。');
    },
    range: function () {
      var s = '<rect width="320" height="200" fill="' + C.g2 + '"/>';
      for (var i = 0; i < 8; i++) s += '<rect y="' + (i * 25) + '" width="320" height="12" fill="' + C.g1 + '" opacity=".5"/>';
      function flag(x, y, col, t) {
        return '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - 30) + '" stroke="#F4EEDD" stroke-width="2"/>' +
          '<path d="M' + x + ' ' + (y - 30) + ' l18 6 l-18 6Z" fill="' + col + '"/>' + txt(x, y + 14, t, 10, C.cream, 'middle', 800);
      }
      s += flag(70, 70, C.yellow, '左の旗') + flag(170, 46, C.orange2, '奥の旗') + flag(262, 92, C.good, '右の旗');
      s += '<rect x="130" y="166" width="60" height="26" rx="4" fill="#2C5A35" stroke="#F4EEDD" stroke-opacity=".4"/>';
      s += ball(160, 172, 5);
      [[70, 74], [170, 50], [262, 96]].forEach(function (t) {
        s += '<line x1="160" y1="168" x2="' + t[0] + '" y2="' + t[1] + '" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="4 6" opacity=".8"/>';
      });
      s += chip(14, 132, '1球ずつ目標を変える', 'good', 'start', 12);
      s += chip(306, 132, '3球ごとにクラブを替える', 'dark', 'end', 11);
      return svg(s, '練習場の図。同じ所へ続けて打たず、1球ずつ目標の旗とクラブを変えて、コースと同じように打つ。');
    },
    unplay: function () {
      var s = bgField({ l: 210, r: 320 });
      s += tree(70, 60, 22) + tree(116, 48, 20) + tree(160, 64, 24) + tree(110, 100, 16) + tree(40, 120, 18) + tree(170, 140, 14);
      s += '<circle cx="140" cy="140" r="52" fill="' + C.cream + '" opacity=".08" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="5 5"/>';
      s += '<line x1="140" y1="140" x2="190" y2="20" stroke="' + C.yellow + '" stroke-width="3" stroke-dasharray="5 5"/>';
      s += '<path d="M156 92 l14 14 m0 -14 l-14 14" stroke="' + C.yellow + '" stroke-width="4" stroke-linecap="round"/>';
      s += '<path d="M140 140 Q200 150 262 138" fill="none" stroke="' + C.good + '" stroke-width="4" stroke-linecap="round"/>';
      s += arrowHead(262, 138, -0.15, C.good, 11);
      s += ball(140, 140, 6);
      s += chip(194, 16, '無理に打つ', 'yellow', 'start', 12);
      s += chip(312, 160, '横に出す', 'good', 'end', 13);
      s += chip(10, 172, 'アンプレ: 1打罰で2クラブレングス以内など', 'dark', 'start', 10);
      return svg(s, '上から見た図。林の中で前に木があるとき、木の間を無理にねらわず、横へ出すか、アンプレヤブル（1打罰）で2クラブレングス以内などに動かす。');
    },
    bunker: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      s += '<path d="M0 120 L40 120 Q160 210 280 120 L320 120 L320 200 L0 200Z" fill="' + C.soil + '"/>';
      s += '<path d="M40 120 Q160 196 280 120 Z" fill="' + C.sand + '"/>';
      s += '<rect x="0" y="112" width="44" height="10" fill="#5DAF5B"/><rect x="276" y="112" width="44" height="10" fill="#5DAF5B"/>';
      s += ball(190, 148, 7);
      s += '<line x1="120" y1="40" x2="146" y2="150" stroke="#D9D3C2" stroke-width="3"/>';
      s += '<g transform="translate(146 150) rotate(76)"><rect x="-3" y="-6" width="12" height="11" rx="2" fill="#8E9590" stroke="#555"/></g>';
      [[136, 146], [130, 140], [156, 140], [140, 136]].forEach(function (d) {
        s += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="2.4" fill="#C9B47E"/>';
      });
      s += chip(14, 14, '素振りで砂に触れる', 'yellow', 'start', 12);
      s += chip(306, 14, '2打罰', 'orange', 'end', 16);
      s += chip(306, 52, '素振りはバンカーの外で', 'good', 'end', 11);
      return svg(s, 'バンカーの断面の図。バンカーで素振りをしてクラブが砂に触れると2打罰。素振りはバンカーの外でする。');
    },
    cartpath: function () {
      var s = bgField({ l: 0, r: 320 });
      s += '<rect x="124" y="0" width="52" height="200" fill="#9A9C96"/><rect x="124" y="0" width="4" height="200" fill="#7E807A"/><rect x="172" y="0" width="4" height="200" fill="#7E807A"/>';
      s += '<path d="M206 112 A38 38 0 0 1 206 188 Z" fill="' + C.good + '" opacity=".3"/>';
      s += '<path d="M206 112 A38 38 0 0 1 206 188" fill="none" stroke="' + C.good + '" stroke-width="2.5" stroke-dasharray="5 4"/>';
      s += '<line x1="206" y1="112" x2="206" y2="188" stroke="' + C.good + '" stroke-width="2"/>';
      s += ball(150, 150, 6);
      s += '<path d="M200 144 l12 12 m0 -12 l-12 12" stroke="' + C.cream + '" stroke-width="3" stroke-linecap="round"/>';
      s += '<line x1="160" y1="150" x2="198" y2="150" stroke="' + C.cream + '" stroke-width="1.5" stroke-dasharray="3 4"/>';
      s += chip(14, 14, 'カート道路は 罰なし', 'good', 'start', 13);
      s += chip(306, 50, 'ホール ↑ 近づかない所へ', 'dark', 'end', 11);
      s += chip(218, 92, '打てる一番近い所', 'cream', 'start', 10);
      s += chip(312, 176, '1クラブレングス', 'good', 'end', 10);
      return svg(s, '上から見た図。カート道路に止まった球は罰なしで救済を受けられる。打てる一番近い所を決め、そこから1クラブレングス以内で、ホールに近づかない所にドロップする。');
    },
    penalty: function () {
      var s = bgField({ l: 0, r: 320 });
      s += '<ellipse cx="150" cy="104" rx="110" ry="50" fill="' + C.water + '"/><ellipse cx="150" cy="98" rx="90" ry="34" fill="#5FA3C7" opacity=".5"/>';
      for (var i = 0; i < 5; i++) {
        var a = Math.PI * (1.05 + i * 0.18);
        s += stake(150 + Math.cos(a) * 112, 104 + Math.sin(a) * 52 + 10, C.yellow);
      }
      for (var j = 0; j < 4; j++) {
        var b = Math.PI * (0.12 + j * 0.22);
        s += stake(150 + Math.cos(b) * 112, 104 + Math.sin(b) * 52 + 10, '#E5483B');
      }
      s += chip(10, 12, '黄: 1打罰（打ち直し・後方の線上）', 'yellow', 'start', 11);
      s += chip(310, 168, '赤: 横に2クラブレングスも', 'orange', 'end', 11);
      return svg(s, '池（ペナルティーエリア）の図。黄色の杭なら1打罰で打ち直しか後方の線上、赤い杭ならさらに横に2クラブレングス以内も選べる。');
    },
    loft: function () {
      var s = bgSide(170);
      s += '<line x1="40" y1="160" x2="300" y2="122" stroke="' + C.orange + '" stroke-width="4" stroke-linecap="round"/>';
      s += arrowHead(300, 122, Math.atan2(122 - 160, 300 - 40), C.orange, 11);
      s += '<path d="M40 160 Q140 30 300 58" fill="none" stroke="' + C.good + '" stroke-width="4" stroke-linecap="round"/>';
      s += arrowHead(300, 58, 0.12, C.good, 11);
      s += '<g transform="translate(34 160)"><rect x="-12" y="-18" width="16" height="22" rx="5" fill="#2A2D2B" stroke="#5B605C" stroke-width="2"/><line x1="4" y1="4" x2="9" y2="-17" stroke="' + C.orange2 + '" stroke-width="3"/></g>';
      s += ball(46, 158, 6);
      s += chip(306, 132, 'ロフト少なめ → 低い', 'orange', 'end', 12);
      s += chip(306, 22, 'ロフト多め → 上がりやすい', 'good', 'end', 12);
      s += chip(14, 14, '球はロフトで上がる', 'dark', 'start', 11);
      return svg(s, '横から見た図。ロフトが少ないと打ち出しが低く、ロフトが多いと球は上がりやすい。上がりすぎることもあるので試打で確かめる。');
    },
    shaft: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      s += '<line x1="90" y1="24" x2="90" y2="168" stroke="#9EA4A0" stroke-width="7" stroke-linecap="round"/>';
      s += '<rect x="80" y="164" width="34" height="14" rx="4" fill="#2A2D2B" stroke="#5B605C"/>';
      s += '<rect x="64" y="58" width="52" height="34" rx="8" fill="' + C.yellow + '"/>' + txt(90, 81, '重い', 14, C.ink, 'middle', 900);
      s += '<path d="M230 24 Q250 96 230 168" fill="none" stroke="#D9D3C2" stroke-width="4" stroke-linecap="round"/>';
      s += '<rect x="220" y="164" width="34" height="14" rx="4" fill="' + C.orange2 + '" stroke="#A63D10"/>';
      s += chip(90, 112, '重い・硬い', 'yellow', 'middle', 12);
      s += chip(90, 138, '振り切れないことも', 'dark', 'middle', 11);
      s += chip(238, 112, '軽め・やわらかめ', 'good', 'middle', 12);
      s += chip(238, 138, '試打で確かめる', 'dark', 'middle', 11);
      return svg(s, 'クラブの図。重すぎる・硬すぎるクラブは振り切れなかったり疲れやすかったりすると言われる。軽め・やわらかめも候補にして、試打で確かめる。');
    },
    cavity: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      function head(x, cav) {
        var g = '<path d="M' + (x - 56) + ' 70 L' + (x + 46) + ' 52 Q' + (x + 62) + ' 52 ' + (x + 60) + ' 70 L' + (x + 56) + ' 128 Q' + (x + 54) + ' 138 ' + (x + 40) + ' 138 L' + (x - 50) + ' 138 Q' + (x - 62) + ' 136 ' + (x - 60) + ' 122Z" fill="#B8BEBA" stroke="#6E7470" stroke-width="2.5"/>';
        if (cav) g += '<path d="M' + (x - 44) + ' 82 L' + (x + 40) + ' 68 L' + (x + 40) + ' 122 L' + (x - 44) + ' 124Z" fill="#7C837F"/>';
        g += '<ellipse cx="' + x + '" cy="102" rx="' + (cav ? 30 : 12) + '" ry="' + (cav ? 18 : 9) + '" fill="' + (cav ? C.good : C.yellow) + '" opacity=".55"/>';
        g += '<line x1="' + (x - 54) + '" y1="70" x2="' + (x - 76) + '" y2="20" stroke="#D9D3C2" stroke-width="5" stroke-linecap="round"/>';
        return g;
      }
      s += head(86, false) + head(240, true);
      s += chip(86, 150, 'マッスル', 'yellow', 'middle', 12) + chip(86, 174, '芯がせまい', 'dark', 'middle', 11);
      s += chip(240, 150, 'キャビティ', 'good', 'middle', 12) + chip(240, 174, '芯が広い', 'dark', 'middle', 11);
      return svg(s, 'アイアンのヘッドを後ろから見た図。マッスルバックは芯がせまく、後ろがくぼんだキャビティバックは芯が広い（イメージ）。');
    },
    ut: function () {
      var s = bgSide(150);
      s += '<line x1="80" y1="20" x2="96" y2="134" stroke="#D9D3C2" stroke-width="4" stroke-linecap="round"/>';
      s += '<path d="M90 128 L128 128 Q132 142 124 146 L88 146Z" fill="#B8BEBA" stroke="#6E7470" stroke-width="2"/>';
      s += '<line x1="220" y1="20" x2="230" y2="128" stroke="#D9D3C2" stroke-width="4" stroke-linecap="round"/>';
      s += '<path d="M222 124 Q260 110 276 130 Q276 148 250 148 L224 146Z" fill="#2A2D2B" stroke="#5B605C" stroke-width="2"/>';
      s += chip(104, 158, '5番アイアン', 'yellow', 'middle', 12) + chip(104, 180, '芯がせまく当てにくい', 'dark', 'middle', 10);
      s += chip(240, 158, 'UT', 'good', 'middle', 12) + chip(240, 180, '上がりやすいと言われる', 'dark', 'middle', 10);
      return svg(s, '横から見た図。5番アイアンのような長い番手は芯がせまく当てにくいと言われる。ユーティリティ（UT）に替えるのも一般的な方法。');
    },
    tsukamari: function () {
      var s = bgField();
      s += '<line x1="160" y1="182" x2="160" y2="26" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="5 6" opacity=".8"/>';
      s += '<path d="M160 178 Q176 96 268 52" fill="none" stroke="' + C.yellow + '" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/>';
      s += '<path d="M160 178 Q168 96 172 26" fill="none" stroke="' + C.good + '" stroke-width="4.5" stroke-linecap="round"/>';
      s += arrowHead(172, 26, -1.47, C.good, 11);
      s += ball(160, 178, 5);
      s += chip(312, 112, '開いたまま → スライス', 'yellow', 'end', 11);
      s += chip(14, 60, 'つかまるヘッド', 'good', 'start', 13);
      s += chip(14, 90, '曲がりが減ることも', 'dark', 'start', 11);
      return svg(s, '上から見た図。フェースが開いたままだとスライスするが、つかまりやすいヘッドは曲がりが減ることがある（イメージ）。');
    },
    short100: function () {
      var s = bgSide(150);
      s += '<ellipse cx="262" cy="150" rx="50" ry="7" fill="#7CCB6B"/>';
      s += '<line x1="266" y1="150" x2="266" y2="92" stroke="#fff" stroke-width="3"/><path d="M266 92 l24 8 l-24 8z" fill="' + C.orange + '"/>';
      s += '<path d="M28 146 Q150 -10 262 146" fill="none" stroke="' + C.good + '" stroke-width="3.5" stroke-dasharray="6 6"/>';
      s += '<path d="M28 146 Q110 12 184 144" fill="none" stroke="' + C.yellow + '" stroke-width="4.5" stroke-linecap="round"/>';
      s += ball(28, 144, 6) + ball(184, 144, 6);
      s += chip(184, 158, '× 手前に落ちる', 'yellow', 'middle', 12);
      s += chip(12, 12, '◯ 1つ長いクラブで、楽に振る', 'good', 'start', 12);
      s += txt(266, 178, 'グリーン', 11, C.cream, 'middle');
      return svg(s, '横から見た図。いつものクラブだとグリーンの手前に落ち、1つ長いクラブで楽に振るとグリーンに届く（イメージ）。');
    },
    sandline: function () {
      var s = '<rect width="320" height="200" fill="' + C.bg + '"/>';
      s += '<path d="M0 108 H320 V200 H0Z" fill="' + C.sand + '"/><path d="M0 108 H320" stroke="#CDB67C" stroke-width="3"/>';
      s += '<path d="M60 36 Q112 128 168 128 Q226 126 278 50" fill="none" stroke="' + C.good + '" stroke-width="4" stroke-linecap="round"/>' + arrowHead(278, 50, -0.95, C.good, 12);
      s += '<path d="M18 60 Q50 150 104 146" fill="none" stroke="' + C.orange + '" stroke-width="3.5" stroke-dasharray="6 5"/>';
      s += ball(188, 101, 8);
      [[206, 92], [214, 80], [224, 92], [232, 74], [242, 88]].forEach(function (d) { s += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="2.6" fill="' + C.sand + '"/>'; });
      s += '<path d="M146 140 V150 H188 V140" fill="none" stroke="' + C.ink + '" stroke-width="2"/>';
      s += chip(167, 154, ' 5〜10cm手前 ', 'good', 'middle', 12);
      s += chip(12, 166, '× 手前すぎ', 'yellow', 'start', 12);
      s += chip(12, 12, '砂ごと、前へ飛ばす', 'dark', 'start', 12);
      return svg(s, 'バンカーの断面の図。球の5〜10cm手前の砂にクラブを入れ、砂ごと前へ飛ばして最後まで振る。手前すぎると砂だけ飛ぶ。');
    },
    sandout: function () {
      var s = '<rect width="320" height="200" fill="' + C.rough + '"/>';
      s += '<ellipse cx="160" cy="34" rx="84" ry="26" fill="#7CCB6B"/><line x1="160" y1="36" x2="160" y2="8" stroke="#fff" stroke-width="3"/><path d="M160 8 l20 7 l-20 7z" fill="' + C.orange + '"/>';
      s += '<path d="M92 112 Q96 76 160 78 Q226 76 230 112 Q226 146 160 146 Q94 146 92 112Z" fill="' + C.sand + '" stroke="#CDB67C" stroke-width="3"/>';
      s += '<path d="M98 92 Q160 58 222 92" fill="none" stroke="' + C.soil + '" stroke-width="8" stroke-linecap="round"/>';
      s += '<line x1="160" y1="40" x2="160" y2="184" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/>';
      s += '<line x1="170" y1="114" x2="248" y2="122" stroke="' + C.good + '" stroke-width="4"/>' + arrowHead(254, 122, 0.1, C.good, 12);
      s += ball(160, 112, 7) + ball(160, 176, 7);
      s += chip(312, 132, '低い横へ出す', 'good', 'end', 12);
      s += chip(172, 166, '2打足して、外の後ろへ', 'orange', 'start', 11);
      s += chip(12, 58, '前の土手が高い', 'yellow', 'start', 11);
      return svg(s, '上から見たバンカーの図。前の土手が高い時は、低い横へ出すか、2打足して、穴と球を結んだ線の後ろのバンカーの外から打てる。');
    },
    hosel: function () {
      var s = '<rect width="320" height="200" fill="' + C.g2 + '"/>';
      for (var i = 0; i < 4; i++) s += '<rect x="0" y="' + (i * 50) + '" width="320" height="25" fill="' + C.g1 + '" opacity=".6"/>';
      s += '<line x1="140" y1="104" x2="140" y2="20" stroke="' + C.cream + '" stroke-width="2" stroke-dasharray="5 6" opacity=".8"/>' + txt(134, 30, '目標', 11, C.cream, 'end');
      s += '<path d="M146 98 L236 34" stroke="' + C.yellow + '" stroke-width="4.5" stroke-linecap="round"/>' + arrowHead(242, 30, -0.62, C.yellow, 12);
      /* クラブ: 左（体の側）に棒、根元が球に当たっている */
      s += '<line x1="20" y1="186" x2="126" y2="126" stroke="#D9D3C2" stroke-width="6" stroke-linecap="round"/>';
      s += '<rect x="134" y="117" width="62" height="15" rx="5" fill="#B8BEBA" stroke="#5B605C" stroke-width="2"/><circle cx="134" cy="123" r="9" fill="' + C.orange + '" stroke="#A63D10" stroke-width="2"/>';
      s += ball(140, 105, 8);
      s += '<rect x="214" y="88" width="30" height="48" rx="13" fill="' + C.ink + '" stroke="' + C.good + '" stroke-width="3"/>';
      s += chip(120, 96, '根元に当たる', 'orange', 'end', 12);
      s += chip(229, 142, '◯ ここにカバーを置く', 'good', 'middle', 12);
      s += chip(312, 56, '右へ飛び出す', 'yellow', 'end', 12);
      return svg(s, '上から見た図。クラブが球の向こう側を通って根元に当たると、球は右へ飛び出す。球の向こう側にヘッドカバーを置いて、当てないように打つ練習をする。');
    }
  };
  function fig(name) { return FIGS[name] ? '<figure class="fig">' + FIGS[name]() + '</figure>' : ''; }

  /* 入口のアイコン（小さい図） */
  function icon(id) {
    var o = C.orange, y = C.yellow, c = C.cream, g = C.good;
    var m = {
      tobanai: '<path d="M6 34 Q20 6 34 26" fill="none" stroke="' + o + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="36" cy="30" r="4.5" fill="#fff"/><path d="M30 10 h8" stroke="' + y + '" stroke-width="3" stroke-linecap="round"/>',
      todokanai: '<ellipse cx="34" cy="37" rx="9" ry="3.5" fill="#7CCB6B"/><path d="M35 36 V16" stroke="#fff" stroke-width="2"/><path d="M35 16 l8 3 l-8 3z" fill="' + o + '"/><path d="M5 36 Q14 2 22 34" fill="none" stroke="' + y + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="22" cy="36" r="4" fill="#fff"/>',
      bunker: '<path d="M2 20 Q22 52 42 20Z" fill="' + C.sand + '"/><path d="M2 20 H10 M34 20 H42" stroke="#5DAF5B" stroke-width="5"/><circle cx="22" cy="26" r="5" fill="#fff"/><path d="M26 18 l5 -8 M30 21 l8 -7" stroke="' + y + '" stroke-width="2.5" stroke-linecap="round"/>',
      shank: '<path d="M14 38 V6" stroke="' + c + '" stroke-width="2" stroke-dasharray="3 3"/><path d="M14 34 L36 12" stroke="' + o + '" stroke-width="3.5" stroke-linecap="round"/><path d="M40 8 l-9 2 l7 7z" fill="' + o + '"/><circle cx="14" cy="36" r="4.5" fill="#fff"/>',
      slice: '<path d="M14 40 Q16 16 38 6" fill="none" stroke="' + y + '" stroke-width="3.5" stroke-linecap="round"/><path d="M14 40 V6" stroke="' + c + '" stroke-width="2" stroke-dasharray="3 3"/><circle cx="14" cy="40" r="4" fill="#fff"/>',
      ob: '<rect x="10" y="8" width="6" height="32" rx="2" fill="#fff"/><rect x="28" y="8" width="6" height="32" rx="2" fill="#fff"/><text x="22" y="28" font-size="11" fill="' + y + '" text-anchor="middle" font-weight="900">OB</text>',
      duff: '<rect x="2" y="30" width="40" height="12" fill="' + C.soil + '"/><rect x="2" y="28" width="40" height="4" fill="#5DAF5B"/><path d="M4 14 Q16 40 40 12" fill="none" stroke="' + o + '" stroke-width="3"/><circle cx="28" cy="24" r="4.5" fill="#fff"/>',
      putt: '<ellipse cx="22" cy="30" rx="20" ry="10" fill="#5BAE5A"/><ellipse cx="30" cy="30" rx="4" ry="2.6" fill="#1B2A1F"/><line x1="30" y1="30" x2="30" y2="6" stroke="#fff" stroke-width="2"/><path d="M30 6 l10 4 l-10 4z" fill="' + o + '"/><circle cx="12" cy="32" r="3.5" fill="#fff"/>',
      rule: '<rect x="8" y="6" width="28" height="34" rx="4" fill="' + c + '"/><path d="M14 16 h16 M14 23 h16 M14 30 h10" stroke="#10241A" stroke-width="2.5" stroke-linecap="round"/><circle cx="34" cy="36" r="8" fill="' + y + '"/><text x="34" y="40" font-size="11" text-anchor="middle" font-weight="900" fill="#10241A">!</text>',
      practice: '<rect x="6" y="10" width="30" height="8" rx="3" fill="' + o + '"/><rect x="6" y="22" width="14" height="8" rx="3" fill="' + c + '"/><rect x="6" y="34" width="22" height="8" rx="3" fill="' + g + '"/>',
      driver: '<line x1="10" y1="4" x2="22" y2="30" stroke="#D9D3C2" stroke-width="3" stroke-linecap="round"/><path d="M16 28 Q34 20 40 32 Q38 42 22 40Z" fill="#2A2D2B" stroke="' + o + '" stroke-width="2"/>',
      iron: '<line x1="12" y1="4" x2="20" y2="30" stroke="#D9D3C2" stroke-width="3" stroke-linecap="round"/><path d="M16 28 L38 26 Q40 38 34 40 L16 40Z" fill="#B8BEBA" stroke="#6E7470" stroke-width="2"/>',
      map: '<rect x="4" y="8" width="36" height="8" rx="3" fill="' + c + '" opacity=".35"/><rect x="26" y="8" width="14" height="8" rx="3" fill="' + o + '"/><rect x="4" y="20" width="26" height="8" rx="3" fill="' + c + '" opacity=".35"/><rect x="22" y="20" width="8" height="8" rx="3" fill="' + y + '"/><rect x="4" y="32" width="20" height="8" rx="3" fill="' + c + '" opacity=".35"/><rect x="18" y="32" width="6" height="8" rx="3" fill="' + g + '"/>'
    };
    return '<svg class="icon" viewBox="0 0 44 44" aria-hidden="true" focusable="false">' + (m[id] || '') + '</svg>';
  }

  /* ============================================================ 共通の部品 */
  function coach(text, small) {
    return '<div class="coach' + (small ? ' coach-sm' : '') + '"><img src="coach.png" alt="" width="48" height="48">' +
      '<p class="bubble"><span class="sr-only">コーチ: </span>' + esc(text) + '</p></div>';
  }
  function topnav(backHref, backLabel) {
    return '<nav class="topnav" aria-label="画面の移動">' +
      (backHref ? '<a class="linkbtn" href="' + backHref + '">← ' + esc(backLabel || '戻る') + '</a>' : '<span></span>') +
      '<a class="linkbtn" href="#/">最初から</a></nav>';
  }
  function getAnswers() { return session.get(KEY_ANS, {}) || {}; }
  function setAnswers(a) { session.set(KEY_ANS, a); memAnswers = a; }
  var memAnswers = null;
  function answersFor(wid) {
    var a = memAnswers || getAnswers();
    return (a && a[wid]) || [];
  }

  /* 文の中に出てきた、むずかしい言葉の説明。長い言葉を先に見て、重なりは数えない */
  function wordsBlock(texts) {
    var W = D.words || {}, rest = texts.join('\n'), hit = [];
    Object.keys(W).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) {
      var at = rest.indexOf(k);
      if (at === -1) return;
      hit.push({ k: k, at: at });
      rest = rest.split(k).join(new Array(k.length + 1).join('\u0000'));
    });
    if (!hit.length) return '';
    hit.sort(function (a, b) { return a.at - b.at; });
    return '<details class="qa words"><summary>言葉の意味（' + hit.length + 'つ）</summary><dl>' + hit.map(function (x) {
      return '<div><dt>' + esc(x.k) + '</dt><dd>' + esc(W[x.k]) + '</dd></div>';
    }).join('') + '</dl></details>';
  }

  /* 10球テスト: 10球のうち何球できたかを、この端末にだけ残す */
  function testGet(wid) { var a = (local.get(KEY_TEST, {}) || {})[wid]; return Array.isArray(a) ? a : []; }
  function testHistory(wid) {
    var a = testGet(wid).slice(-6);
    if (!a.length) return '<p class="small muted">まだ記録がありません。今の数を入れておくと、次に比べられます。</p>';
    var h = '<ol class="t10-hist">' + a.map(function (r) {
      return '<li><span class="t10-d">' + esc(r.d) + '</span><span class="t10-bar"><span style="width:' + (r.n * 10) + '%"></span></span><b>' + r.n + '球</b></li>';
    }).join('') + '</ol>';
    if (a.length > 1) {
      var diff = a[a.length - 1].n - a[a.length - 2].n;
      h += '<p class="t10-msg">' + (diff > 0 ? '前回より ' + diff + '球ふえました。この練習を続けましょう。' : diff < 0 ? '前回より ' + (-diff) + '球へりました。調子の波はあります。また測りましょう。' : '前回と同じです。もう1回、今日の3つをやってみましょう。') + '</p>';
    }
    return h;
  }
  function testBlock(wid, w) {
    if (!w.test) return '';
    return '<section class="card block" aria-labelledby="t10-h"><h3 class="h3" id="t10-h">直ったかを、10球で測る</h3>' +
      '<p class="t10-q" id="t10-q">' + esc(w.test) + '</p>' +
      '<div class="stepper"><button type="button" class="step-btn" data-t10="-1" aria-label="1へらす">−</button>' +
      '<output class="t10-n" id="t10-n" aria-labelledby="t10-q">5</output>' +
      '<button type="button" class="step-btn" data-t10="1" aria-label="1ふやす">＋</button><span class="unit">球</span>' +
      '<button type="button" class="btn t10-save" id="t10-save">記録する</button></div>' +
      '<div id="t10-hist">' + testHistory(wid) + '</div><p class="small muted">記録はこの端末にだけ残ります。</p></section>';
  }
  function testBind(wid) {
    var out = document.getElementById('t10-n');
    if (!out) return;
    Array.prototype.forEach.call(app.querySelectorAll('[data-t10]'), function (b) {
      b.addEventListener('click', function () {
        out.textContent = Math.max(0, Math.min(10, parseInt(out.textContent, 10) + parseInt(b.getAttribute('data-t10'), 10)));
      });
    });
    document.getElementById('t10-save').addEventListener('click', function () {
      var all = local.get(KEY_TEST, {}) || {}, a = testGet(wid), n = parseInt(out.textContent, 10), d = today();
      if (a.length && a[a.length - 1].d === d) a.pop(); // 同じ日は、あとの数で上書き
      a.push({ d: d, n: n });
      all[wid] = a.slice(-12);
      local.set(KEY_TEST, all);
      document.getElementById('t10-hist').innerHTML = testHistory(wid);
      announce('10球中 ' + n + '球で記録しました。');
    });
  }

  /* コーチにそのまま見せられる文 */
  function askText(w, t) {
    return '「' + w.label + '」で悩んでいます。\nネットの診断では「' + plain(t.name) + '」と出ました。\n' +
      (w.ask || '原因は「' + t.flow[0] + '」かなと思っています。合っているか、見てほしいです。') + '\nいちばん先に直す所を、1つ教えてください。';
  }
  function askBlock(w, t) {
    return '<section class="block ask" aria-labelledby="ask-h"><h3 class="h3" id="ask-h">体験レッスンで、こう聞こう</h3>' +
      '<p class="ask-text" id="ask-text">' + esc(askText(w, t)).replace(/\n/g, '<br>') + '</p>' +
      '<button type="button" class="btn btn-ghost" id="ask-copy">この文をコピーする</button></section>';
  }
  function askBind(w, t) {
    var b = document.getElementById('ask-copy');
    if (!b) return;
    function done(ok) {
      b.textContent = ok ? 'コピーしました' : '文を長押しして、コピーしてください';
      announce(b.textContent);
      setTimeout(function () { b.textContent = 'この文をコピーする'; }, 2500);
    }
    b.addEventListener('click', function () {
      try { navigator.clipboard.writeText(askText(w, t)).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    });
  }

  /* ============================================================ 画面: 入口 */
  function viewHome() {
    var h = '<section class="screen">';
    h += '<h1 class="h1" tabindex="-1">ゴルフの<span class="accent">悩み診断</span></h1>';
    h += '<p class="lead">100切りをめざす人の、原因さがし。<span class="nb">登録なし・無料。</span></p>';
    h += pickBlock();
    h += coach('悩みを1つ選んでください。5問・約1分で、原因の型と今日やる練習が分かります。');
    var last = local.get(KEY_LAST, null), lw = last && D.worries[last.w], lt = lw && lw.types[last.t];
    if (lt) {
      h += '<a class="card mapcard lastcard" href="#/r/' + esc(last.w) + '/' + esc(last.t) + '">' + icon(last.w) +
        '<span class="mapcard-text"><span class="mapcard-kicker">前回の診断（' + esc(last.d) + '）</span><span class="mapcard-title">' + phrase(lt.name) + '</span>' +
        '<span class="mapcard-sub">練習のつづきと、' + (lw.test ? '10球の記録を見る' : 'ポイントを見る') + '</span></span><span class="chev" aria-hidden="true">›</span></a>';
    }
    var mapCard = '<a class="card mapcard" href="#/map">' + icon('map') +
      '<span class="mapcard-text"><span class="mapcard-kicker">数字で見る</span><span class="mapcard-title">100切りまでの<br>打数の損マップ</span>' +
      '<span class="mapcard-sub">OB・3パットなどの数を入れるだけ。どこで何打損しているかを足し算で出します。</span></span>' +
      '<span class="chev" aria-hidden="true">›</span></a>';
    D.groups.forEach(function (g, gi) {
      h += '<h2 class="h2 group-h" id="g' + gi + '">' + esc(g.label) + '</h2><ul class="worry-grid" aria-labelledby="g' + gi + '">';
      g.ids.forEach(function (id) {
        var w = D.worries[id];
        if (!w) return;
        h += '<li><a class="worry-btn" href="#/w/' + id + '/1">' + icon(id) + '<span class="worry-label">' + (w.grid || w.label).split('|').map(esc).join('<br>') + '</span>' +
          '<span class="worry-meta">' + w.questions.length + '問</span></a></li>';
      });
      h += '</ul>';
      if (gi === 0) h += mapCard;
    });
    h += '<p class="small muted">※診断は「一般に言われていること」をもとにした目安です。体に痛みがあるときは無理をしないでください。</p>';
    h += '</section>';
    return { html: h, title: 'ゴルフの悩み診断', say: 'トップ。悩みを選んでください' };
  }

  /* ============================================================ 画面: 質問 */
  function viewQuestion(wid, n) {
    var w = D.worries[wid];
    if (!w) return redirect('');
    var total = w.questions.length;
    n = parseInt(n, 10) || 1;
    if (n < 1 || n > total) return redirect('w/' + wid + '/1');
    var ans = answersFor(wid);
    for (var i = 0; i < n - 1; i++) if (ans[i] == null) return redirect('w/' + wid + '/' + (i + 1));
    var q = w.questions[n - 1];
    var back = n === 1 ? '#/' : '#/w/' + wid + '/' + (n - 1);
    var h = '<section class="screen">' + topnav(back, n === 1 ? 'トップ' : '前の質問');
    h += '<p class="kicker">' + esc(w.label) + '</p>';
    h += '<div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="' + total + '" aria-valuenow="' + n + '" aria-label="質問 ' + n + ' / ' + total + '">' +
      '<span style="width:' + Math.round(n / total * 100) + '%"></span></div>';
    h += '<p class="step">質問 <b>' + n + '</b> / ' + total + '</p>';
    h += '<h2 class="q-title" id="q-title" tabindex="-1">' + esc(q.q) + '</h2>';
    h += '<div class="choices" role="group" aria-labelledby="q-title">';
    q.choices.forEach(function (c, ci) {
      var sel = ans[n - 1] === ci;
      h += '<button type="button" class="choice" data-choice="' + ci + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
        '<span class="letter" aria-hidden="true">' + 'ABCD'.charAt(ci) + '</span><span>' + esc(c.t) + '</span></button>';
    });
    h += '</div>';
    if (n === 1) h += coach(w.coach, true);
    h += wordsBlock([q.q].concat(q.choices.map(function (c) { return c.t; })));
    h += '<p class="small muted hint-keys">キーボードでは 1〜4 で選べます。</p>';
    h += '</section>';
    return {
      html: h, title: '質問' + n + '｜' + w.label, say: '質問 ' + n + ' / ' + total + '。' + q.q,
      after: function () {
        Array.prototype.forEach.call(app.querySelectorAll('.choice'), function (b) {
          b.addEventListener('click', function () { choose(wid, n, parseInt(b.getAttribute('data-choice'), 10)); });
        });
      }
    };
  }
  function choose(wid, n, ci) {
    var w = D.worries[wid];
    var all = memAnswers || getAnswers() || {};
    var a = (all[wid] || []).slice(0, w.questions.length);
    a[n - 1] = ci;
    all[wid] = a;
    setAnswers(all);
    if (n < w.questions.length) go('w/' + wid + '/' + (n + 1));
    else {
      var tid = decide(w, a);
      local.set(KEY_LAST, { w: wid, t: tid, d: today() });
      go('r/' + wid + '/' + tid);
    }
  }
  function scores(w, ans) {
    var score = {}, order = Object.keys(w.types);
    order.forEach(function (k) { score[k] = 0; });
    w.questions.forEach(function (q, i) {
      var c = q.choices[ans[i]];
      if (!c || !c.s) return;
      Object.keys(c.s).forEach(function (k) { if (k in score) score[k] += c.s[k]; });
    });
    return score;
  }
  function decide(w, ans) {
    var score = scores(w, ans), best = null, bv = 0;
    Object.keys(w.types).forEach(function (k) { if (score[k] > bv) { best = k; bv = score[k]; } });
    return best || w.fallback || Object.keys(w.types)[0];
  }
  /* その型の点になった答え（点の多い順に3つまで） */
  function reasons(w, ans, tid) {
    return w.questions.map(function (q, i) {
      var c = q.choices[ans[i]];
      return { q: q.q, a: c ? c.t : '', p: (c && c.s && c.s[tid]) || 0, i: i };
    }).filter(function (r) { return r.p > 0; }).sort(function (a, b) { return b.p - a.p || a.i - b.i; }).slice(0, 3);
  }

  /* ============================================================ 画面: 結果 */
  function checksGet() { return local.get(KEY_CHECKS, {}) || {}; }
  function viewResult(wid, tid) {
    var w = D.worries[wid];
    var t = w && w.types[tid];
    if (!t) return redirect('');
    var ans = answersFor(wid);
    var answered = ans.length === w.questions.length && ans.every(function (x) { return x != null; });
    var checks = checksGet();
    var ck = function (i) { return !!checks[wid + '/' + tid + '/' + i]; };
    var h = '<section class="screen result">';
    h += topnav(answered ? '#/w/' + wid + '/' + w.questions.length : '', '質問に戻る');
    h += '<p class="kicker">診断結果｜' + esc(w.short) + '</p>';
    h += '<h2 class="result-h" tabindex="-1"><span class="pre">あなたは</span><span class="type">' + phrase(t.name) + '</span><span class="post">かもしれません</span></h2>';
    h += fig(t.fig);
    h += '<ul class="lines">' + t.lines.slice(0, 3).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
    // その型になった答え（クイズは下に答え合わせがある）
    if (answered && !w.quiz) {
      var why = reasons(w, ans, tid);
      if (why.length) {
        h += '<section class="block" aria-labelledby="why-h"><h3 class="h3" id="why-h">あなたの答えから</h3><ul class="why">' + why.map(function (r) {
          return '<li><span class="why-q">' + esc(r.q) + '</span><span class="why-a">' + esc(r.a) + '</span></li>';
        }).join('') + '</ul></section>';
      }
    }
    h += coach('ポイントは「' + t.key.replace(/「/g, '『').replace(/」/g, '』') + '」です。まずは今日の3つから。', true);

    // 今日やる練習
    var done = t.drills.filter(function (_, i) { return ck(i); }).length;
    h += '<section class="card block" aria-labelledby="drill-h"><h3 class="h3" id="drill-h">今日やる練習 <span class="count" id="drill-count">' + done + ' / ' + t.drills.length + '</span></h3>';
    h += '<ul class="checklist">';
    t.drills.forEach(function (d, i) {
      var id = 'ck-' + i;
      h += '<li><input type="checkbox" id="' + id + '" data-i="' + i + '"' + (ck(i) ? ' checked' : '') + '><label for="' + id + '"><span class="box" aria-hidden="true"></span><span>' + esc(d) + '</span></label></li>';
    });
    h += '</ul><p class="small muted">チェックはこの端末に保存されます。</p></section>';

    // 10球テスト
    h += testBlock(wid, w);

    // なぜそうなる
    h += '<section class="block" aria-labelledby="flow-h"><h3 class="h3" id="flow-h">なぜそうなる？</h3><ol class="flow">';
    t.flow.forEach(function (f, i) {
      h += '<li class="' + (i === t.flow.length - 1 ? 'last' : '') + '">' + esc(f) + '</li>';
    });
    h += '</ol></section>';

    // よくある勘違い
    if (t.qa && t.qa.length) {
      h += '<section class="block" aria-labelledby="qa-h"><h3 class="h3" id="qa-h">よくある勘違い</h3>';
      t.qa.forEach(function (x) {
        h += '<details class="qa"><summary><span class="q">Q</span>' + esc(x.q) + '</summary><p><span class="a">A</span>' + esc(x.a) + '</p></details>';
      });
      h += '</section>';
    }

    // 言葉の意味
    h += wordsBlock([plain(t.name)].concat(t.lines, t.drills, t.flow, t.qa.map(function (x) { return x.q + x.a; })));

    // ほかの可能性（2番目に点の高い型）
    if (answered && !w.quiz) {
      var sc = scores(w, ans);
      var others = Object.keys(w.types).filter(function (k) { return k !== tid && sc[k] >= 2; }).sort(function (a, b) { return sc[b] - sc[a]; });
      if (others.length) {
        h += '<section class="block other" aria-labelledby="other-h"><h3 class="h3" id="other-h">こちらの可能性もあります</h3>' +
          '<a class="other-link" href="#/r/' + wid + '/' + others[0] + '"><span>' + phrase(w.types[others[0]].name) + '</span><span class="chev" aria-hidden="true">›</span></a></section>';
      }
    }

    // ルールのクイズの答え合わせ
    if (w.quiz && answered) {
      var right = 0;
      var rows = w.questions.map(function (q, i) {
        var ok = q.answer.indexOf(ans[i]) !== -1;
        if (ok) right++;
        return '<li class="' + (ok ? 'ok' : 'ng') + '"><p class="aq"><span class="mark">' + (ok ? '◯' : '×') + '</span>' + esc(q.q) + '</p>' +
          '<p class="aa">' + (ok ? '' : 'あなた: ' + esc(q.choices[ans[i]].t) + '<br>') + '<b>答え: ' + esc(q.answer.map(function (k) { return q.choices[k].t; }).join(' / ')) + '</b><br>' + esc(q.explain) + '</p></li>';
      });
      h += '<section class="block" aria-labelledby="ans-h"><h3 class="h3" id="ans-h">答え合わせ <span class="count">' + right + ' / ' + w.questions.length + ' 正解</span></h3>' +
        '<details class="qa"><summary>答えと解説を見る</summary><ol class="answers">' + rows.join('') + '</ol></details></section>';
    }

    // 関連リール
    h += '<section class="block" aria-label="関連リール">' + reelBlock(t.reel) + '</section>';

    // コーチに聞く文 → PR
    if (!w.quiz) h += askBlock(w, t);
    h += prBlock(t.pr);

    // スクショ用カード
    var cardHtml = shotCardResult(w, t, checks, wid, tid);
    h += '<section class="block" aria-labelledby="card-h"><h3 class="h3" id="card-h">次のラウンド前に見返す</h3>' +
      '<div id="shot-card-wrap">' + cardHtml + '</div>' +
      '<button type="button" class="btn btn-ghost" id="open-card">スクショ用に大きく表示</button></section>';

    // 次へ
    h += '<div class="actions">' +
      '<a class="btn" href="#/">ほかの悩みも診断する</a>' +
      '<a class="btn btn-ghost" href="#/map">打数の損マップを見る</a>' +
      '<a class="btn btn-ghost" href="#/w/' + wid + '/1">この診断をやり直す</a></div>';
    if (w.note) h += '<p class="small muted">' + esc(w.note) + '</p>';
    h += '<p class="small muted">※診断は一般に言われていることをもとにした目安です。合わないと感じたら、コーチに見てもらうのが近道です。</p>';
    h += '</section>';

    return {
      html: h, title: plain(t.name) + '｜' + w.label, say: '診断結果。あなたは ' + plain(t.name) + ' かもしれません',
      after: function () {
        Array.prototype.forEach.call(app.querySelectorAll('.checklist input'), function (inp) {
          inp.addEventListener('change', function () {
            var all = checksGet();
            var k = wid + '/' + tid + '/' + inp.getAttribute('data-i');
            if (inp.checked) all[k] = 1; else delete all[k];
            local.set(KEY_CHECKS, all);
            var n = t.drills.filter(function (_, i) { return !!all[wid + '/' + tid + '/' + i]; }).length;
            document.getElementById('drill-count').textContent = n + ' / ' + t.drills.length;
            document.getElementById('shot-card-wrap').innerHTML = shotCardResult(w, t, all, wid, tid);
            if (n === t.drills.length) announce('3つ全部できました。');
          });
        });
        testBind(wid);
        askBind(w, t);
        document.getElementById('open-card').addEventListener('click', function (e) {
          openCard(shotCardResult(w, t, checksGet(), wid, tid), e.currentTarget);
        });
      }
    };
  }
  function cardHead() {
    return '<div class="sc-brand"><span>BREAK <b>100</b></span><span class="sc-handle">' + esc(D.account.handle) + '</span></div>';
  }
  function shotCardResult(w, t, checks, wid, tid) {
    var h = '<div class="shot-card">' + cardHead();
    h += '<p class="sc-kicker">次のラウンド前に見返す｜' + esc(w.short) + '</p>';
    h += '<p class="sc-type">' + phrase(t.name) + '</p>';
    h += '<div class="sc-fig">' + (FIGS[t.fig] ? FIGS[t.fig]() : '') + '</div>';
    h += '<p class="sc-key">' + esc(t.key) + '</p>';
    h += '<ul class="sc-list">' + t.drills.map(function (d, i) {
      var on = !!checks[wid + '/' + tid + '/' + i];
      return '<li class="' + (on ? 'on' : '') + '"><span class="sc-box" aria-hidden="true">' + (on ? '✓' : '') + '</span>' + esc(d) + (on ? '<span class="sr-only">（できた）</span>' : '') + '</li>';
    }).join('') + '</ul>';
    h += '<p class="sc-foot"><img src="coach.png" alt="" width="22" height="22">' + esc(D.account.name) + '<span>' + today() + '</span></p>';
    h += '</div>';
    return h;
  }

  /* ============================================================ 画面: 損マップ（入力） */
  var LM = D.lossMap;
  function mapGet() { return local.get(KEY_MAP, null); }
  function viewMap() {
    var saved = mapGet() || {};
    var vals = saved.v || {};
    var h = '<section class="screen">' + topnav('#/', 'トップ');
    h += '<p class="kicker">数字で見る</p>';
    h += '<h2 class="h1" tabindex="-1">100切りまでの<br><span class="accent">打数の損マップ</span></h2>';
    h += coach('最近のラウンドを思い出して、だいたいの数でかまいません。');
    h += '<form id="map-form" class="card block" novalidate>';
    h += '<div class="field"><label for="m-score" class="flabel">平均スコア</label>' +
      '<div class="score-row"><input id="m-score" name="score" type="number" inputmode="numeric" min="60" max="200" step="1" placeholder="例 108" value="' + (saved.score ? esc(saved.score) : '') + '" aria-describedby="m-score-d"><span class="unit">打</span></div>' +
      '<p class="fhelp" id="m-score-d">最近の数ラウンドの平均（18ホール）</p></div>';
    LM.items.forEach(function (it) {
      var v = parseInt(vals[it.id], 10) || 0;
      h += '<div class="field"><label for="m-' + it.id + '" class="flabel">' + esc(it.ask) + '</label>' +
        '<div class="stepper"><button type="button" class="step-btn" data-step="-1" data-for="m-' + it.id + '" aria-label="' + esc(it.label) + 'を1へらす">−</button>' +
        '<input id="m-' + it.id + '" name="' + it.id + '" type="number" inputmode="numeric" min="0" max="' + it.max + '" step="1" value="' + v + '" aria-describedby="m-' + it.id + '-d">' +
        '<button type="button" class="step-btn" data-step="1" data-for="m-' + it.id + '" aria-label="' + esc(it.label) + 'を1ふやす">＋</button>' +
        '<span class="unit">' + esc(it.unit) + '</span></div>' +
        '<p class="fhelp" id="m-' + it.id + '-d">数え方: ' + esc(it.how) + '</p></div>';
    });
    h += '<div class="form-error" id="map-error" role="alert"></div>';
    h += '<button type="submit" class="btn">損を計算する</button>';
    h += '<p class="small muted">計算はあなたが入れた数だけで行います（世間の平均は使いません）。数はこの端末にだけ保存され、どこにも送りません。</p>';
    h += '</form>';
    h += '<p class="small muted">※OBの打ち直しは規則18.2（1打罰）。前進4打などのローカルルールでも、損はほぼ同じ＋2打として数えます。</p>';
    h += '</section>';
    return {
      html: h, title: '打数の損マップ', say: '打数の損マップ。数を入れてください',
      after: function () {
        Array.prototype.forEach.call(app.querySelectorAll('.step-btn'), function (b) {
          b.addEventListener('click', function () {
            var inp = document.getElementById(b.getAttribute('data-for'));
            var max = parseInt(inp.max, 10);
            var v = (parseInt(inp.value, 10) || 0) + parseInt(b.getAttribute('data-step'), 10);
            inp.value = Math.max(0, Math.min(max, v));
          });
        });
        document.getElementById('map-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var err = [];
          var sEl = document.getElementById('m-score');
          var score = sEl.value === '' ? NaN : Number(sEl.value);
          if (!(score >= 60 && score <= 200) || Math.round(score) !== score) err.push('平均スコアを 60〜200 の数で入れてください。');
          var v = {};
          LM.items.forEach(function (it) {
            var el = document.getElementById('m-' + it.id);
            var n = el.value === '' ? 0 : Number(el.value);
            if (!(n >= 0 && n <= it.max) || Math.round(n) !== n) err.push(it.label + 'は 0〜' + it.max + ' の数で入れてください。');
            v[it.id] = n;
          });
          if ((v.putt3 || 0) + (v.putt4 || 0) > 18) err.push('3パットと4パット以上は、合わせて18ホールまでです。');
          var errEl = document.getElementById('map-error');
          if (err.length) {
            errEl.innerHTML = err.map(esc).join('<br>');
            if (err[0].indexOf('平均') === 0) sEl.focus();
            return;
          }
          errEl.textContent = '';
          local.set(KEY_MAP, { score: score, v: v });
          memMap = { score: score, v: v };
          go('map/r');
        });
      }
    };
  }
  var memMap = null;

  function calcLoss(input) {
    var rows = LM.items.map(function (it, idx) {
      var n = parseInt(input.v[it.id], 10) || 0;
      return { it: it, n: n, loss: n * it.per, idx: idx };
    });
    var total = rows.reduce(function (s, r) { return s + r.loss; }, 0);
    var atLeast = rows.some(function (r) { return r.n > 0 && r.it.atLeast; });
    var ranked = rows.filter(function (r) { return r.loss > 0; }).sort(function (a, b) { return b.loss - a.loss || a.idx - b.idx; });
    return { rows: rows, total: total, atLeast: atLeast, ranked: ranked, score: input.score };
  }
  /* テスト用に外から呼べるようにしておく（画面には影響なし） */
  window.__golfCalcLoss = calcLoss;

  function waterfall(res) {
    var rows = res.ranked;
    var score = res.score, end = score - res.total;
    var lo = Math.min(end, LM.target) - 3, hi = Math.max(score, LM.target + 1) + 3;
    var W = 320, L = 16, R = 304, top = 46, rh = 24;
    var H = top + (rows.length + 1) * rh + 34;
    var X = function (v) { return L + (v - lo) / (hi - lo) * (R - L); };
    var cols = [C.orange, C.yellow, C.good];
    var s = '<rect width="' + W + '" height="' + H + '" fill="' + C.bg + '" rx="0"/>';
    var span = hi - lo, step = span <= 30 ? 5 : span <= 60 ? 10 : 20;
    for (var t = Math.ceil(lo / step) * step; t <= hi; t += step) {
      s += '<line x1="' + X(t) + '" y1="' + (top - 6) + '" x2="' + X(t) + '" y2="' + (H - 26) + '" stroke="' + C.cream + '" stroke-opacity=".12"/>';
      s += txt(X(t), H - 12, String(t), 10, C.cream, 'middle', 700);
    }
    var x99 = X(LM.target + 0.5);
    s += '<line x1="' + x99 + '" y1="' + 18 + '" x2="' + x99 + '" y2="' + (H - 26) + '" stroke="' + C.good + '" stroke-width="2" stroke-dasharray="4 4"/>';
    s += txt(Math.min(Math.max(x99, 40), 280), 14, '100切りライン', 10, C.good, 'middle', 900);
    var cur = score;
    s += '<rect x="' + (X(score) - 2) + '" y="' + (top - 4) + '" width="4" height="' + (rh * (rows.length + 1)) + '" fill="' + C.cream + '" opacity=".5"/>';
    rows.forEach(function (r, i) {
      var y = top + i * rh;
      var x1 = X(cur - r.loss), x2 = X(cur);
      s += '<rect x="' + x1 + '" y="' + (y + 3) + '" width="' + Math.max(2, x2 - x1) + '" height="' + (rh - 8) + '" rx="4" fill="' + (cols[i] || 'rgba(244,238,221,.55)') + '"/>';
      var label = r.it.label + ' −' + r.loss;
      var lx = x1 - 4, anchor = 'end';
      if (lx - tw(label, 11) < 4) { lx = x2 + 4; anchor = 'start'; }
      s += txt(lx, y + rh / 2 + 4, label, 11, C.cream, anchor, 800);
      cur -= r.loss;
    });
    var yEnd = top + rows.length * rh;
    s += '<circle cx="' + X(end) + '" cy="' + (yEnd + rh / 2) + '" r="6" fill="' + (end <= LM.target ? C.good : C.yellow) + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
    var et = '全部なくすと ' + end, ex = X(end) + 10, ea = 'start';
    if (ex + tw(et, 11) > W - 2) { ex = X(end) - 10; ea = 'end'; }
    s += txt(ex, yEnd + rh / 2 + 4, et, 11, C.cream, ea, 900);
    s += txt(Math.min(Math.max(X(score), 24), 296), 30, '今 ' + score, 10, C.cream, 'middle', 900);
    var label = '損マップ。平均スコア' + score + 'から、' + rows.map(function (r) { return r.it.label + 'で' + r.loss + '打'; }).join('、') + 'を引くと' + end + '。100切りのラインは99。';
    return svg(s, label, '0 0 ' + W + ' ' + H);
  }

  function viewMapResult() {
    var input = memMap || mapGet();
    if (!input || !input.score) return redirect('map');
    var res = calcLoss(input);
    var score = res.score, need = score - LM.target, end = score - res.total;
    var h = '<section class="screen result">' + topnav('#/map', '数字を直す');
    h += '<p class="kicker">損マップの結果</p>';
    h += '<h2 class="result-h" tabindex="-1"><span class="pre">数えられる損は</span><span class="type big">' + res.total + '<small>打</small></span><span class="post">' + (res.atLeast ? '（少なくとも）' : '') + '</span></h2>';

    if (res.total === 0) {
      h += coach('数えられる損は0打でした。ここから先は、ショットの質で縮める段階です。', true);
    } else {
      h += '<figure class="fig">' + waterfall(res) + '</figure>';
      h += '<div class="card block sum">';
      h += '<p class="sum-line">平均 <b>' + score + '</b> − 損 <b>' + res.total + '</b> ＝ <b class="' + (end <= LM.target ? 'good' : 'warn') + '">' + end + '</b></p>';
      if (need <= 0) {
        h += '<p>もう100切りしています。損を減らせば、さらに縮みます。</p>';
      } else if (res.total >= need) {
        h += '<p>100切りまで <b class="accent">あと' + need + '打</b>。数えられる損だけで、計算上は届きます。</p>';
      } else {
        h += '<p>100切りまで <b class="accent">あと' + need + '打</b>。数えられる損を全部なくしても ' + end + '。残り' + (need - res.total) + '打は、ショットの質など、この計算に入れていない所です。</p>';
      }
      h += '</div>';
    }

    // 計算の中身
    h += '<section class="block" aria-labelledby="calc-h"><h3 class="h3" id="calc-h">計算の中身</h3><table class="calc"><caption class="sr-only">損の内訳</caption><thead><tr><th scope="col">どこで</th><th scope="col">数</th><th scope="col">損</th></tr></thead><tbody>';
    res.rows.forEach(function (r) {
      h += '<tr class="' + (r.loss ? '' : 'zero') + '"><th scope="row">' + esc(r.it.label) + '<span class="how">' + esc(r.it.how) + '</span></th><td>' + r.n + esc(r.it.unit) + '</td><td>' + (r.loss ? (r.it.atLeast ? '≧' : '') + r.loss + '打' : '0') + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><th scope="row">合計</th><td></td><td>' + (res.atLeast ? '≧' : '') + res.total + '打</td></tr></tfoot></table>';
    h += '<p class="small muted">「≧」は少なくともこの打数、という意味です（いちばん少ない場合で数えています）。</p></section>';

    // 直す順番
    var top3 = res.ranked.slice(0, 3);
    if (top3.length) {
      h += '<section class="block" aria-labelledby="order-h"><h3 class="h3" id="order-h">直す順番 トップ' + top3.length + '</h3><ol class="order">';
      top3.forEach(function (r, i) {
        var w = D.worries[r.it.worry];
        h += '<li class="order-item rank' + (i + 1) + '"><span class="rank" aria-hidden="true">' + (i + 1) + '</span><div class="order-body">' +
          '<p class="order-title">' + esc(r.it.label) + ' <b>−' + r.loss + '打</b>' + (r.it.atLeast ? '<small>以上</small>' : '') + '</p>' +
          '<p class="order-tip">' + esc(r.it.tip || '') + '</p>' +
          (w ? '<a class="linkbtn strong" href="#/w/' + r.it.worry + '/1">「' + esc(w.short) + '」の原因を5問で診断 →</a>' : '') +
          '</div></li>';
      });
      h += '</ol></section>';
    }

    var card = shotCardMap(res);
    h += '<section class="block" aria-labelledby="card-h"><h3 class="h3" id="card-h">次のラウンド前に見返す</h3>' + card +
      '<button type="button" class="btn btn-ghost" id="open-card">スクショ用に大きく表示</button></section>';
    h += '<section class="block" aria-label="関連リール">' + reelBlock('G-05') + '</section>';
    h += prBlock(LM.pr);
    h += '<div class="actions"><a class="btn" href="#/">悩みから診断する</a><a class="btn btn-ghost" href="#/map">数字を直す</a></div>';
    h += '<p class="small muted">※数え方: OBは1打罰＋打ち直し（規則18.2）で＋2打。池は1打罰（規則17）。3パットは2パットにすれば−1打。それ以外は「1打で済めば」の少なくとも−1打。ローカルルールがあれば、そちらが優先です。</p>';
    h += '</section>';
    return {
      html: h, title: '打数の損マップの結果', say: '損マップの結果。数えられる損は ' + res.total + '打',
      after: function () {
        document.getElementById('open-card').addEventListener('click', function (e) { openCard(card, e.currentTarget); });
      }
    };
  }
  function shotCardMap(res) {
    var top3 = res.ranked.slice(0, 3);
    var h = '<div class="shot-card">' + cardHead();
    h += '<p class="sc-kicker">次のラウンドで直す順番</p>';
    h += '<p class="sc-type">平均 ' + res.score + ' → 損をなくすと ' + (res.score - res.total) + '</p>';
    if (top3.length) {
      h += '<ol class="sc-order">' + top3.map(function (r, i) {
        return '<li><span class="sc-rank r' + (i + 1) + '">' + (i + 1) + '</span><span class="sc-o-text"><b>' + esc(r.it.label) + ' −' + r.loss + '打</b><span>' + esc(r.it.tip || '') + '</span></span></li>';
      }).join('') + '</ol>';
    } else {
      h += '<p class="sc-key">数えられる損は0打</p>';
    }
    h += '<p class="sc-foot"><img src="coach.png" alt="" width="22" height="22">' + esc(D.account.name) + '<span>' + today() + '</span></p></div>';
    return h;
  }

  /* ============================================================ カードを大きく表示 */
  var dlg = document.getElementById('card-dialog');
  var dlgOpener = null;
  function openCard(html, opener) {
    dlgOpener = opener || null;
    document.getElementById('card-dialog-body').innerHTML = html;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    document.getElementById('card-dialog-close').focus();
  }
  function closeCard() {
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  }
  document.getElementById('card-dialog-close').addEventListener('click', closeCard);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeCard(); });
  dlg.addEventListener('close', function () { if (dlgOpener) dlgOpener.focus(); });

  /* ============================================================ フッター */
  function renderFoot() {
    var f = '<div class="foot-in">';
    if (anyAffActive() && ((AFF.settings && AFF.settings.disclosure) || []).length) {
      f += '<div class="disclosure">' + ((AFF.settings && AFF.settings.disclosure) || []).map(function (t) { return '<p><span class="pr-badge">PR</span>' + esc(t) + '</p>'; }).join('') + '</div>';
    }
    f += '<p>ルールはゴルフ規則（R&amp;A・JGA）にもとづく一般的な内容です。コースのローカルルールがあれば、そちらが優先です。</p>';
    f += '<details class="sources"><summary>出典</summary><ul>' + D.sources.map(function (s) {
      return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a></li>';
    }).join('') + '</ul></details>';
    f += '<p><a href="' + esc(D.account.profileUrl) + '" target="_blank" rel="noopener">' + esc(D.account.handle) + '</a>｜' + esc(D.account.name) + '</p>';
    f += '</div>';
    document.getElementById('foot').innerHTML = f;
    document.getElementById('pr-top').hidden = !anyAffActive();
  }

  /* ============================================================ 画面の切りかえ */
  var lastHash = null;
  function go(path) {
    location.hash = '#/' + path;
    render(); // hashchange を待たずにすぐ描く（速いタップで前の質問に答えないように）
  }
  function redirect(path) {
    location.replace('#/' + path);
    setTimeout(render, 0);
    return null;
  }
  function render() {
    if (location.hash === lastHash) return;
    lastHash = location.hash;
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(function (p) {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    var v;
    if (!parts.length) v = viewHome();
    else if (parts[0] === 'w') v = viewQuestion(parts[1], parts[2]);
    else if (parts[0] === 'r') v = viewResult(parts[1], parts[2]);
    else if (parts[0] === 'map' && parts[1] === 'r') v = viewMapResult();
    else if (parts[0] === 'map') v = viewMap();
    else v = redirect('');
    if (!v) { lastHash = null; return; } // redirect した
    app.innerHTML = v.html;
    document.title = v.title + '｜BREAK 100';
    if (v.after) v.after();
    if (!firstRender) {
      window.scrollTo(0, 0);
      var hd = app.querySelector('[tabindex="-1"]');
      if (hd) hd.focus({ preventScroll: true });
      announce(v.say);
    }
    firstRender = false;
  }

  /* 1〜4 キーで選ぶ */
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!/^[1-4]$/.test(e.key)) return;
    var b = app.querySelector('.choice[data-choice="' + (parseInt(e.key, 10) - 1) + '"]');
    if (b) { e.preventDefault(); b.click(); }
  });

  window.addEventListener('hashchange', render);
  renderFoot();
  render();
})();
