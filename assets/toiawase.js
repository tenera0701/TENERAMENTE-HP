/* 問い合わせの共通部品。<div data-mini-form data-svc="hp" data-gyoshu="工務店・外構"></div> を置くと、短い相談フォームが入る。contact.html も同じ物を使う */
(function () {
  var URL_ = 'https://web-production-2f388.up.railway.app/api/public-inquiries';
  var BIZ = { app: 'WEBアプリ開発', hp: 'HP・LP制作', meo: 'MEO/AIO　運用代行', ai: 'AI活用支援' };
  var NAME = { app: 'AI×WEBアプリ開発', hp: 'HP / LP作成', meo: 'MEO / AIO運用ツール', ai: 'AI活用支援', other: 'その他・複合のご相談' };
  var MIHON = { yakitori: '焼鳥店「宵ノ炉」', biyoushitsu: '美容室「ASANAGI」', koumuten: '工務店「まさめ工務店」', shika: '歯科「ひつじぐも歯科」', machikoba: '製造業「朔精工」', okashi: '菓子店「ここのつ」', 'golf-lesson': 'ゴルフレッスン「一点ゴルフ」', 'golf-sim': 'シミュレーションゴルフ「25時ゴルフ」', 'golf-course': 'ゴルフ場「雲居の杜カントリー倶楽部」', 'golf-range': 'ゴルフ練習場「ひので打球場」' };
  var LINE = 'https://line-harness.teneramente0701.workers.dev/r/hp';

  /* 営業らしい言い回し（SALES）が重なる文面には、受信側に印を付ける。ていねいな言葉（TEINEI）だけのときと、頼みたい方の言葉（KYAKU）があるときは付けない。送信は止めない（ていねいなお客様の文と見分けきれないため） */
  var SALES = [/ご提案(させて|の機会|できれば|したく|です)/, /(営業代行|テレアポ|リード獲得|集客支援|人材(を|の)?ご?紹介|求人広告|補助金の?ご案内|業務提携|協業|掲載のご案内|取材のご案内|広告運用|SEO対策のご|M&A|株式譲渡)/, /成果報酬|完全無料で/, /無料(トライアル|モニター|診断)のご案内/, /資料をお送り(いた|し|させ)/, /(導入|支援)実績(が|は|も)?[0-9０-９,]+/, /(企業|会社|店舗|経営者)様(向け|に)/, /ご興味(は|が)(ござい|あり)/, /弊社(では|は).{0,30}(支援|提供|サービス)/];
  var TEINEI = [/貴社|御社/, /突然のご連絡/, /(お打ち?合わせ|商談|アポイント)の?(お時間|機会)/];
  var KYAKU = /(作り|直し|頼み|お願いし|移し|載せ|増やし|変え)た(い|く)(?!企業|会社|店舗|方|お客|経営|事業|オーナー)|作り直し|リニューアル|見積|費用(は|を|感|と|が)|いくら|おいくら/;
  function looksLikeSales(t) { t = String(t || ''); if (KYAKU.test(t)) return false; var n = function (a) { return a.filter(function (r) { return r.test(t); }).length; }, s = n(SALES); return s >= 2 || (s === 1 && n(TEINEI) >= 2); }

  function send(d) {
    var ctl = window.AbortController ? new AbortController() : null, tm = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : 0;
    return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), signal: ctl ? ctl.signal : undefined }).then(function (r) { if (tm) clearTimeout(tm); if (!r.ok) throw new Error('ATLAS HTTP ' + r.status); return r.json().catch(function () { return {}; }); }).then(function (j) { if (j && j.ok === false) throw new Error('ATLAS ok:false'); return true; });
  }
  /* メール：全角は半角に直し、末尾に付いた句読点やかっこを落としてから確かめる */
  function mail(s) { s = String(s || ''); if (s.normalize) s = s.normalize('NFKC'); return s.trim().replace(/^(mailto:|[<「(])+/i, '').replace(/[、。,.;:>」)\s]+$/, '').replace(/。/g, '.'); }
  function mailOk(s) { return /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(s); }
  /* 入れ間違いの印。色だけでなく、読み上げソフトにも伝わるようにする */
  function mark(el, ng) {
    var b = el.closest('.tf'), m = b.querySelector('.er'); b.classList.toggle('ng', ng);
    if (ng) { el.setAttribute('aria-invalid', 'true'); if (m) { m.id = m.id || 'er-' + el.name; el.setAttribute('aria-describedby', m.id); } } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
  }
  function mihon(q) { var k = q.get('mihon') || ''; return Object.prototype.hasOwnProperty.call(MIHON, k) ? MIHON[k] : ''; }
  /* 送信が終わった印。営業の窓口からの送信は「成果」に数えない */
  function done(form) {
    if (typeof fbq === 'function') { fbq('track', 'Lead'); fbq('track', 'Contact'); }
    if (typeof gtag === 'function') { try { gtag('event', 'generate_lead', { form: form, page: location.pathname }); } catch (e) {} }
  }
  window.Toiawase = { send: send, done: done, looksLikeSales: looksLikeSales, mail: mail, mailOk: mailOk, mark: mark, mihon: mihon, BIZ: BIZ, NAME: NAME, LINE: LINE };

  function mount(box) {
    var svc = box.dataset.svc || 'hp', gy = box.dataset.gyoshu || '', isHp = svc === 'hp', q = new URLSearchParams(location.search), mh = mihon(q), sent = false;
    /* data-root：下の階層のページ（golf-hp/ など）から置くときの、上へ戻る道。data-gyoshu-opts：業種を選んでもらう欄（「|」区切り）。見本から来た人は、その業種を選んだ状態で始める */
    var root = box.dataset.root || '', gys = (box.dataset.gyoshuOpts || '').split('|').filter(Boolean), gsel = gys[['golf-lesson', 'golf-sim', 'golf-course', 'golf-range'].indexOf(q.get('mihon'))] || '';
    var opt = isHp ? ['これから作る', '今のHPを作り直したい', 'まだ迷っている'] : (box.dataset.opts || '相談したい|まだ迷っている').split('|');
    box.innerHTML = '<form novalidate>' +
      (gys.length ? '<fieldset class="tf"><legend>お仕事 <em>任意</em></legend><div class="ops">' + gys.map(function (o) { return '<label><input type="radio" name="gyoshu" value="' + o + '"' + (o === gsel ? ' checked' : '') + ' /><span class="op">' + o + '</span></label>'; }).join('') + '</div></fieldset>' : '') +
      '<fieldset class="tf"><legend>いまの状況 <em>任意</em></legend><div class="ops">' + opt.map(function (o) { return '<label><input type="radio" name="jokyo" value="' + o + '" /><span class="op">' + o + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<div class="t2"><label class="tf"><span>お名前 <em class="r">必須</em></span><input name="name" autocomplete="name" required /><span class="er">お名前を入れてください</span></label>' +
      '<label class="tf"><span>会社名・店名 <em>任意</em></span><input name="company" autocomplete="organization" /></label></div>' +
      '<label class="tf"><span>メールアドレス <em class="r">必須</em></span><input name="email" type="text" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" required /><span class="er">メールアドレスを確かめてください</span></label>' +
      (isHp ? '<label class="tf"><span>今のHPのアドレス <em>あれば</em></span><input name="url" inputmode="url" placeholder="example.com" /></label>' : '') +
      '<label class="tf"><span>聞きたいこと <em>任意</em></span><textarea name="message" placeholder="' + (box.dataset.ph || '一言でも大丈夫です。') + '"></textarea></label>' +
      '<div class="tw-hp" aria-hidden="true"><input name="_hp" tabindex="-1" autocomplete="off" /></div>' +
      '<button class="btx tw-send" type="submit">同意して、相談を送る</button>' +
      '<p class="tw-err" role="alert">送れませんでした。時間をおいてもう一度お試しいただくか、<a href="' + LINE + '" target="_blank" rel="noopener">LINE</a>からご連絡ください。</p>' +
      '<p class="tw-note"><a href="' + root + 'privacy.html" target="_blank" rel="noopener">プライバシーポリシー</a>に同意のうえお送りください。電話番号はいただきません。営業・ご提案は<a href="' + root + 'contact.html?type=eigyo" target="_blank" rel="noopener">こちらの窓口</a>へ。</p></form>';
    var f = box.querySelector('form'), er = box.querySelector('.tw-err'), bt = box.querySelector('.tw-send');
    f.addEventListener('input', function (e) { if (e.target.closest('.tf')) mark(e.target, false); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (sent) return; var ml = mail(f.elements.email.value); if (mailOk(ml)) f.elements.email.value = ml;
      var v = function (n) { return f.elements[n] ? String(f.elements[n].value || '').trim() : ''; }, bad = null;
      [['name', !v('name')], ['email', !mailOk(v('email'))]].forEach(function (c) { mark(f.elements[c[0]], c[1]); if (c[1] && !bad) bad = f.elements[c[0]]; });
      if (bad) { bad.focus(); return; }
      if (gys.length) { gy = (f.querySelector('input[name=gyoshu]:checked') || {}).value || ''; if (gy.indexOf('ゴルフ') < 0) gy = 'ゴルフ' + (gy ? '・' + gy : ''); }
      var sales = looksLikeSales(v('message') + ' ' + v('company'));
      var jk = (f.querySelector('input[name=jokyo]:checked') || {}).value || '', body = [v('message'), jk && 'いまの状況：' + jk, gy && (gy === '作り直し・乗り換え' ? '相談の内容：' : '業種：') + gy, v('url') && '今のHP：' + v('url'), mh && '気になった見本：' + mh].filter(Boolean).join('\n') || '（本文なし）';
      var d = { source: 'TENERAMENTE HP', business: BIZ[svc] || '', name: v('name'), email: v('email'), phone: '', company: v('company'), subject: '無料相談：' + NAME[svc] + (gy ? '（' + gy + '）' : ''), body: body, '相談種別': NAME[svc], '送信したページ': document.title.split('｜')[0], _hp: v('_hp') };
      if (sales) d['判定メモ'] = '営業かもしれません（文面の自動判定。外れることもあります）';
      sent = true; bt.disabled = true; bt.textContent = '送っています…'; er.style.display = 'none';
      send(d).then(function () { box.innerHTML = '<div class="tw-ok" role="status" tabindex="-1"><b>送りました。<br />ありがとうございます。</b><p>1営業日以内に、代表からメールでお返事します。届かないときは、迷惑メールの箱も見てみてください。</p></div>'; box.firstChild.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' }); done('mini'); })
        .catch(function (x) { console.error('[相談フォーム]', x); sent = false; bt.disabled = false; bt.textContent = '同意して、相談を送る'; er.style.display = 'block'; er.scrollIntoView({ block: 'nearest' }); });
    });
  }
  document.querySelectorAll('[data-mini-form]').forEach(mount);
})();
