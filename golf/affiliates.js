/*
 * ゴルフの悩み診断 — PR（アフィリエイト）の枠
 * ------------------------------------------------------------
 * - url が空の枠は、ページに出ません。url を入れた枠だけが「PR」の欄に出ます。
 * - レッスン: どの結果にも、下の lessonOrder の順で全部出ます。
 *   free: true = 無料で体験できる物だけ。「無料」の印と、見出しの「無料の体験レッスンで…」はこれで決まる。
 *   有料の物は free を付けず、price に体験の値段を書く（広告主のページで確かめてから）。
 * - 道具: どの結果にどれを出すかは data.js の pr.gear（4つまで）。
 *   price は 2026-12-15 に楽天の商品ページで見た値段（送料込み。送料別の物はそう書く）。変わったら checked の日付と一緒に直す。
 *   url と img は、楽天アフィリエイトの「商品リンク作成」が出した物をそのまま使う（写真を自分で保存して使わない）。
 * - 1つでも url が入ると、ページ上部と PR 欄の両方に「PR」の表記が出ます（ステマ規制）。
 * - リンクには rel="sponsored nofollow noopener" target="_blank" が自動で付きます。
 *
 * ?from=ig_profile / ?from=dm の渡し方（何もしなければ渡さない）
 * - url の中に {from} と書くと、そこに from の値が入ります。
 * - fromParam に名前を書くと、url の後ろに「名前=値」を付けます（ASP の説明で確かめてから）。
 */
window.GOLF_AFFILIATES = {

  settings: {
    /* from が無いとき（ブラウザで直接開いたとき）に {from} へ入れる値 */
    fromDefault: 'web',
    /* Amazon アソシエイトを使うときだけ次の1行を足す（決まりの文）:
       'Amazonのアソシエイトとして、AIレッスンで100ギリは適格販売により収入を得ています。' */
    disclosure: []
  },

  /* 一番上に出す2つ（入口の上と、結果の PR 欄の頭） */
  pickup: ['rizap_golf_trial', 'impact_mat'],

  lessonOrder: ['rizap_golf_trial', 'smart_golf', 'golf_next24', 'sanctuary_golf', 'coconala_swing'],

  /* SNS に貼る一覧ページ（golf/goods/ と golf/lesson/）に出す物と順番。{ heading, note } は区切りの見出し */
  checked: '2026年12月15日',
  lists: {
    goods: [
      { heading: 'まずは安く始めたい人に', note: '1,980円〜7,980円' },
      'impact_mat', 'putter_mat', 'approach_mat', 'align_stick', 'swing_stick',
      { heading: 'しっかり上手くなりたい人に', note: '15,400円〜59,800円' },
      'putt_set', 'launch_monitor', 'golf_net', 'fure_loop', 'launch_pro'
    ],
    lesson: ['rizap_golf_trial', 'step_golf', 'golf_next24', 'smart_golf', 'coconala_swing']
  },

  items: {

    /* ---------- レッスン（条件は 2026-12-13 に各社のページで確認） ---------- */
    /* A8 s00000024473001。無料体験は機械の使い方の説明つき（プロのレッスンは別料金）。人物の画像は使えない */
    smart_golf: {
      kind: 'lesson', free: true,
      name: 'スマートゴルフの無料体験',
      note: '打つだけで、球の弱点がわかる機械つき。手ぶらでOK',
      button: '無料体験を見る',
      asp: 'A8.net',
      url: '',
      official: 'https://sma-gol.com/',
      place: '全国の店（近い店は公式サイトで）',
      intro: '打つと、球の速さや曲がり方が画面に出る個室の練習場です。無料体験では、機械の使い方を教えてもらえます。コーチのレッスンは別料金です。',
      fit: '自分の球のくせを、数字で見たい人',
      fromParam: ''
    },
    /* A8 s00000024192001。50分無料体験デイ。ワンポイントレッスンはプロがいる日だけ */
    golf_next24: {
      kind: 'lesson', free: true,
      name: 'ゴルフネクスト24の50分無料体験',
      note: '個室で試し打ち。プロがいる日は、ひとことレッスンつき',
      button: '無料体験を見る',
      asp: 'A8.net',
      url: '',
      official: 'https://golfnext24.jp/campaign',
      place: '北海道から鳥取まで（近い店は公式サイトで）',
      intro: '24時間使える個室の練習場を、50分無料で試せます。プロがいる日は、ひとことレッスンもつきます。日にちは店ごとに決まっています。',
      fit: '人に見られずに、ゆっくり打ちたい人',
      fromParam: ''
    },
    /* A8 s00000001671069。文のリンク＝素材001、横長の画像＝素材027（2026-12-13 社長が選んだ）。
       素材001の元の文は「50分の無料レッスン体験実施中…約月1万円」。でも飛び先の申込ページは「初回限定 60分 3,300円（税込）」で、
       無料も月1万円も書いていない → 「無料」と「約月1万円」は書かない（RIZAP に確かめられたら直す） */
    rizap_golf_trial: {
      kind: 'lesson', price: '初回 60分 3,300円',
      name: '【体験レッスン実施中】専任トレーナーと1対1【ライザップゴルフ】',
      note: '今の実力と、直す所を見てもらえる',
      button: '体験レッスンを見る',
      asp: 'A8.net',
      url: 'https://px.a8.net/svt/ejp?a8mat=4BIH3K+RZFR6+CW6+BETB4I',
      pixel: 'https://www11.a8.net/0.gif?a8mat=4BIH3K+RZFR6+CW6+BETB4I',
      banner: {
        url: 'https://px.a8.net/svt/ejp?a8mat=4BIH3K+RZFR6+CW6+BEYVQP',
        img: 'https://www25.a8.net/svt/bgt?aid=261202448047&wid=003&eno=01&mid=s00000001671069027000&mc=1',
        pixel: 'https://www17.a8.net/0.gif?a8mat=4BIH3K+RZFR6+CW6+BEYVQP',
        alt: 'ライザップゴルフで本気のスイング矯正', w: 728, h: 90
      },
      place: '東京・関東・中部・関西・中国・九州の店',
      intro: 'コーチが1対1で、今の実力と直す所を見てくれます。自分に合う練習を、その場で試せます。',
      fit: '早く100を切りたい人',
      fromParam: ''
    },
    /* 提携していない（広告ではない）。official だけの物は、一覧ページに「公式サイト」として出る。url を入れると広告のリンクに変わる */
    step_golf: {
      kind: 'lesson', free: true,
      name: 'ステップゴルフの無料体験レッスン',
      note: 'コーチのレッスンと自分の練習で、およそ1時間',
      button: '公式サイトを見る',
      asp: '', url: '',
      official: 'https://www.stepgolf.co.jp/',
      place: '全国170店',
      intro: '悩みを聞いてもらったあと、コーチのレッスンを無料で受けられます。およそ1時間。クラブもシューズも無料で借りられるので、手ぶらで行けます。',
      fit: 'お金をかけずに、まずコーチに聞いてみたい人',
      fromParam: ''
    },
    /* A8 s00000015530001。2026-12-13 は公式サイトが開かず、体験の値段を確かめられていない → 開くまで url を入れない */
    sanctuary_golf: {
      kind: 'lesson',
      name: 'サンクチュアリゴルフの体験レッスン',
      note: 'はじめての人向けの、少人数のゴルフ教室',
      button: '体験レッスンを見る',
      asp: 'A8.net',
      url: '',
      fromParam: ''
    },
    /* A8 ココナラ（購入者募集）。「ゴルフ スイング 診断」の検索で動画診断が 1,000〜5,000円 */
    coconala_swing: {
      kind: 'lesson', price: '1回 1,000円台から',
      name: 'スマホ動画でスイング診断（ココナラ）',
      note: '動画を送ると、直す所と練習の仕方を教えてもらえる',
      button: 'スイング診断を見る',
      asp: 'A8.net',
      url: 'https://px.a8.net/svt/ejp?a8mat=4BIPQ2+6RICQQ+2PEO+TR8TE&a8ejpredirect=https%3A%2F%2Fcoconala.com%2Fsearch%3Fkeyword%3D%25E3%2582%25B4%25E3%2583%25AB%25E3%2583%2595%2520%25E3%2582%25B9%25E3%2582%25A4%25E3%2583%25B3%25E3%2582%25B0%2520%25E8%25A8%25BA%25E6%2596%25AD',
      place: '家でできる（全国どこでも）',
      intro: 'スマホで撮ったスイングの動画を送ると、直す所と練習の仕方を教えてもらえます。教える人と値段を、自分で選べます。',
      fit: '近くに教室がない人・外に出る時間がない人',
      fromParam: ''
    },

    /* ---------- 練習グッズ（楽天の商品リンク。2026-12-13 作成） ---------- */
    swing_stick: {
      kind: 'gear', price: '7,980円',
      name: '素振り棒（Danact）',
      note: '家で振って、力まないリズムを覚える',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad80481.b69ec43c.5ad80482.9b5df786/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fworld-info6638%2Fswing-trainer-sound%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad80481.b69ec43c.5ad80482.9b5df786/?me_id=1287019&item_id=10000568&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fworld-info6638%2Fcabinet%2Fswing_trainer%2Fswing-trainer-lp-000.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '振る練習のための棒です。ボールを打たなくても、力まずに振るリズムを体で覚えられます。',
      fit: '力が入って、うまく当たらない人',
      fromParam: ''
    },
    impact_mat: {
      kind: 'gear', price: '3,990円〜',
      name: '振ったあとが残るマット',
      note: '当たった所にあとが残る。家で素振りのたびに確かめられる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad8195d.c06a4027.5ad8195e.59223308/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fauc-r-style%2F02-09-01-r34t1%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad8195d.c06a4027.5ad8195e.59223308/?me_id=1306432&item_id=10003828&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fauc-r-style%2Fcabinet%2Fimage10%2F02-09-01-r34t1-01all.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '振ると、マットにあとが残ります。あとがボールより手前なら、先に地面をたたいている合図。家でも、当たった所が目で分かります。',
      fit: 'ボールの手前をたたいてしまう人',
      fromParam: ''
    },
    align_stick: {
      kind: 'gear', price: '1,980円',
      name: '向きをそろえる棒',
      note: '足もとに置いて、体とボールの向きを合わせる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad81d61.8e041bae.5ad81d62.f53cdb22/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Ftsukinekodo%2Ftnd111%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad81d61.8e041bae.5ad81d62.f53cdb22/?me_id=1403696&item_id=10000007&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Ftsukinekodo%2Fcabinet%2Fcompass1664273692.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '足もとに置くだけで、体の向きがずれていないか分かります。折りたためるので、バッグに入れて練習場へ持って行けます。',
      fit: 'まっすぐ打ったつもりで、右や左へ行く人',
      fromParam: ''
    },
    approach_mat: {
      kind: 'gear', price: '4,398円〜',
      name: '寄せる練習セット（マット・ネット・ボール）',
      note: '家の中で、近くから寄せる練習ができる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad819e9.c3f9b15e.5ad819ea.b6fab008/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fgavit%2Fb0dzp44qqb%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad819e9.c3f9b15e.5ad819ea.b6fab008/?me_id=1433721&item_id=10000012&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fgavit%2Fcabinet%2Fcompass1760005591.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: 'マットとネットとやわらかいボールのセットです。グリーンの近くから寄せる打ち方を、家の中で練習できます。',
      fit: 'グリーンのまわりで、何回も打ってしまう人',
      fromParam: ''
    },
    putter_mat: {
      kind: 'gear', price: '4,680円＋送料',
      name: 'パターマット（パターマット工房・3m）',
      note: '家で1mのパットを毎日10球',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad813b1.2769e173.5ad813b2.a1690ee5/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fprogolf%2F45440046%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad813b1.2769e173.5ad813b2.a1690ee5/?me_id=1295740&item_id=10000001&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fprogolf%2Fcabinet%2Fnewimg%2Fsb45300-2.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '長さ3mのパターマットです。家で毎日10球。短いパットを外さなくなると、1ホールに3回打つパターをへらしやすくなります。',
      fit: '短いパットをよく外す人',
      fromParam: ''
    },
    /* ---------- 練習グッズの高い方（1万円以上。楽天の商品リンク。2026-12-15 作成） ---------- */
    putt_set: {
      kind: 'gear', price: '20,805円',
      name: 'パター練習セット（パットアウト）',
      note: 'ちょうどよい強さで打てたかが分かる。ボールは返ってくる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5aefff2c.5e83eda6.5aefff2d.6449563e/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fput-out%2Fstarter-studio%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5aefff2c.5e83eda6.5aefff2d.6449563e/?me_id=1423063&item_id=10000012&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fput-out%2Fcabinet%2F10352791%2Fimgrc0117477484.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: 'パターマットと、ボールが返ってくる的のセットです。ちょうどよい強さで打てた時だけ、まんなかの小さなくぼみに止まります。外れた分だけ返ってくるので、ボールを取りに行かずに続けられます。',
      fit: '短いパットを、家で本気で直したい人',
      fromParam: ''
    },
    launch_monitor: {
      kind: 'gear', price: '24,200円',
      name: '飛距離の測定器（ボイスキャディ SC200 PLUS）',
      note: '1球ごとに、飛んだ距離と振る速さが数字で出る',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5af00319.aa8cfbab.5af0031a.7e1a571f/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fvoice-caddie-japan%2Fsc200plus%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5af00319.aa8cfbab.5af0031a.7e1a571f/?me_id=1411056&item_id=10000071&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fvoice-caddie-japan%2Fcabinet%2Fproduct%2Fsc200plus%2Fimgrc0112514776.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '練習場でうしろに置いて打つと、飛んだ距離と振る速さが、画面と音声で分かります。スマホはいりません。距離は目安の数字なので、前の自分とくらべるのに使います。',
      fit: '自分のクラブが何ヤード飛ぶか、知らない人',
      fromParam: ''
    },
    golf_net: {
      kind: 'gear', price: '33,580円',
      name: '家で打てる大きなネット（3m×3m×3m）',
      note: '庭や駐車場で、ボールを打つ練習ができる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5af003d9.a44a4b93.5af003da.a3981f34/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fzero-house%2Fgn-zero%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5af003d9.a44a4b93.5af003da.a3981f34/?me_id=1378043&item_id=10000034&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fzero-house%2Fcabinet%2Fcompass1744866200.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '庭や駐車場に置いて、ボールを打つ練習ができる大きなネットです。前のネットは二重で、パイプにはクッションが付いています。高さも幅も奥行きも3mあるので、置ける広さを先に測ってください。組み立ては2人以上がおすすめです。',
      fit: '練習場に行く時間がなくて、家で打ちたい人',
      fromParam: ''
    },
    fure_loop: {
      kind: 'gear', price: '15,400円',
      name: 'しなる棒の練習器（フレループ ネオ）',
      note: '振って、上から下ろすタイミングを体で覚える',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5aeffe76.4eaca78c.5aeffe77.81dbd7d1/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fcielblusports%2F85240032%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5aeffe76.4eaca78c.5aeffe77.81dbd7d1/?me_id=1412636&item_id=10004290&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fcielblusports%2Fcabinet%2Fnew%2Ftraining%2F85240032-0.gif%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: 'やわらかくしなる棒を振る練習器です。しなりを感じながら振ることで、クラブを上げてから下ろすタイミングを体で覚えます。長さは約104cm。まわりに人や物がない所で使ってください。',
      fit: '力まかせに振って、右へ曲がってしまう人',
      fromParam: ''
    },
    launch_pro: {
      kind: 'gear', price: '59,800円',
      name: 'くわしく測れる測定器（ガーミン R10）',
      note: '球とクラブの動きを、14種類以上の数字で見られる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5aeffc80.4e35f894.5aeffc89.2adbc79f/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fbiccamera%2F0753759291822%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5aeffc80.4e35f894.5aeffc89.2adbc79f/?me_id=1269553&item_id=13784583&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fbiccamera%2Fcabinet%2Fproduct%2F6646%2F00000009456284_a01.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      intro: '手のひらくらいの大きさの測定器です。飛んだ距離や球の速さ、クラブの動きなど、14種類以上の数字が分かります。スマホのアプリとつないで使います。アプリの一部は、別に料金がかかることがあります。',
      fit: '数字を見ながら、長く練習を続けたい人',
      fromParam: ''
    },
    rangefinder: {
      kind: 'gear',
      name: 'ゴルフ用の距離計（EENOUR）',
      note: '池やOBまでの距離を測って、ねらう所を決める',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad81dd2.7e77d26d.5ad81dd3.2063e4f6/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fe-techpowershop%2F1810224002%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad81dd2.7e77d26d.5ad81dd3.2063e4f6/?me_id=1429056&item_id=10000000&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fe-techpowershop%2Fcabinet%2F10934278%2F10934280%2F13750916%2Fimgrc0118592488.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      fromParam: ''
    },
    rule_book: {
      kind: 'gear',
      name: '2027年度版 すぐに役立つゴルフルール',
      note: 'バッグに入れて、迷ったらその場で確かめる',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/ichiba/5ad81b9f.f00a3678.5ad81ba0.1fb8e69c/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fbook%2F18790359%2F&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ%3D%3D',
      img: 'https://hbb.afl.rakuten.co.jp/hgb/5ad81b9f.f00a3678.5ad81ba0.1fb8e69c/?me_id=1213310&item_id=22083907&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fbook%2Fcabinet%2F2668%2F9784262172668_1_2.jpg%3F_ex%3D240x240&s=240x240&t=picttext',
      fromParam: ''
    },

    /* ---------- サービス ---------- */
    course_booking: {
      kind: 'gear',
      name: 'ゴルフ場の予約（楽天GORA）',
      note: '次のラウンドで、直す順番を試す',
      button: '楽天GORAで見る',
      asp: '楽天アフィリエイト（楽天GORA）',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fgora.golf.rakuten.co.jp%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    }
  }
};
