/*
 * ゴルフの悩み診断 — PR（アフィリエイト）の枠
 * ------------------------------------------------------------
 * - url が空の枠は、ページに出ません（今は全部空 = PR は1つも出ない）。
 * - url を入れた枠だけが、診断結果の「PR」の欄に出ます。
 *   結果ごとに「レッスン1つ＋道具2つまで」。どの結果にどの枠を出すかは data.js の pr に書きます。
 * - 1つでも url が入ると、ページ上部と PR 欄の両方に「PR」の表記が出ます（ステマ規制）。
 * - リンクには rel="sponsored nofollow noopener" target="_blank" が自動で付きます。
 * - 値段・「無料」・「〇〇%OFF」などは、広告主の条件を確かめてから note に書くこと。
 *
 * ?from=ig_profile / ?from=dm の渡し方（どちらか。何もしなければ渡さない）
 * - url の中に {from} と書くと、そこに from の値が入ります（例: ...&subid={from}）。
 * - fromParam に名前を書くと、url の後ろに「?名前=値」（または &名前=値）を付けます。
 *   ASP によって使える名前がちがうので、各 ASP の説明で確かめてから入れてください。
 *   よく分からないときは空のまま（リンクが壊れないように）。
 *
 * kind: 'lesson'（レッスン）か 'gear'（道具・サービス）
 */
window.GOLF_AFFILIATES = {

  settings: {
    /* from が無いとき（ブラウザで直接開いたとき）に {from} へ入れる値 */
    fromDefault: 'web',
    /* ページ下に出す広告の説明（ASP や Amazon の決まりの文をここに足す） */
    /* 2026-12-02 社長「不要に説明しないで、必要最低限に」→ 空。Amazon を使うときだけ決まりの1行を入れる */
    disclosure: [
      /* Amazon アソシエイトを使うときは次の1行を足す（決まりの文）:
         'Amazonのアソシエイトとして、AIレッスンで100ギリは適格販売により収入を得ています。' */
    ]
  },

  items: {

    /* ---------- レッスン ---------- */
    rizap_golf_trial: {
      kind: 'lesson',
      name: 'ライザップゴルフの無料カウンセリング',
      note: 'マンツーマンで、自分のスイングの原因を見てもらう',
      button: 'カウンセリングを見る',
      asp: 'A8.net',
      url: 'https://px.a8.net/svt/ejp?a8mat=4BIH3K+RZFR6+CW6+BF23HE',
      fromParam: ''
    },
    online_lesson: {
      kind: 'lesson',
      name: 'オンラインのゴルフレッスン',
      note: 'スマホで撮った動画を、コーチに見てもらう',
      button: 'オンラインレッスンを見る',
      asp: '',
      url: '',
      fromParam: ''
    },

    /* ---------- 練習器具 ---------- */
    swing_stick: {
      kind: 'gear',
      name: '素振り棒（スイング練習器具）',
      note: '家で振って、力まないリズムを覚える',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fsearch.rakuten.co.jp%2Fsearch%2Fmall%2F%25E7%25B4%25A0%25E6%258C%25AF%25E3%2582%258A%25E6%25A3%2592%2B%25E3%2582%25B4%25E3%2583%25AB%25E3%2583%2595%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    },
    putter_mat: {
      kind: 'gear',
      name: 'パターマット',
      note: '家で1mを毎日10球',
      button: 'Amazonで見る',
      asp: 'Amazonアソシエイト',
      url: '',
      fromParam: ''
    },
    approach_mat: {
      kind: 'gear',
      name: 'アプローチ練習ネット・マット',
      note: '家で振り幅と、ボールの先を擦る練習',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fsearch.rakuten.co.jp%2Fsearch%2Fmall%2F%25E3%2582%25A2%25E3%2583%2597%25E3%2583%25AD%25E3%2583%25BC%25E3%2583%2581%2B%25E7%25B7%25B4%25E7%25BF%2592%25E3%2583%258D%25E3%2583%2583%25E3%2583%2588%2B%25E3%2582%25B4%25E3%2583%25AB%25E3%2583%2595%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    },
    launch_monitor: {
      kind: 'gear',
      name: '弾道測定器',
      note: '飛距離・打ち出しの高さを数字で見る',
      button: 'Amazonで見る',
      asp: 'Amazonアソシエイト',
      url: '',
      fromParam: ''
    },
    rangefinder: {
      kind: 'gear',
      name: 'ゴルフ用の距離計',
      note: 'OBや池までの距離を測って、ねらう所を決める',
      button: 'Amazonで見る',
      asp: 'Amazonアソシエイト',
      url: '',
      fromParam: ''
    },
    rule_book: {
      kind: 'gear',
      name: 'ゴルフ規則の本',
      note: 'バッグに入れて、迷ったら確かめる',
      button: 'Amazonで見る',
      asp: 'Amazonアソシエイト',
      url: '',
      fromParam: ''
    },

    /* ---------- クラブ ---------- */
    driver: {
      kind: 'gear',
      name: 'やさしいドライバー（つかまり・高さ重視）',
      note: '買う前にショップで打ちくらべを',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fsearch.rakuten.co.jp%2Fsearch%2Fmall%2F%25E3%2582%25B4%25E3%2583%25AB%25E3%2583%2595%2B%25E3%2583%2589%25E3%2583%25A9%25E3%2582%25A4%25E3%2583%2590%25E3%2583%25BC%2B%25E5%2588%259D%25E5%25BF%2583%25E8%2580%2585%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    },
    driver_compare: {
      kind: 'gear',
      name: 'ドライバーの比較ページ',
      note: 'つかまり・ロフト・重さで見くらべる',
      button: '比較を見る',
      asp: '',
      url: '',
      fromParam: ''
    },
    iron: {
      kind: 'gear',
      name: 'やさしいアイアン（キャビティ）',
      note: '芯の広いヘッド',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fsearch.rakuten.co.jp%2Fsearch%2Fmall%2F%25E3%2582%25B4%25E3%2583%25AB%25E3%2583%2595%2B%25E3%2582%25A2%25E3%2582%25A4%25E3%2582%25A2%25E3%2583%25B3%2B%25E3%2582%25AD%25E3%2583%25A3%25E3%2583%2593%25E3%2583%2586%25E3%2582%25A3%2B%25E5%2588%259D%25E5%25BF%2583%25E8%2580%2585%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    },
    utility: {
      kind: 'gear',
      name: 'ユーティリティ（UT）',
      note: '長いアイアンの代わりに',
      button: '楽天で見る',
      asp: '楽天アフィリエイト',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fsearch.rakuten.co.jp%2Fsearch%2Fmall%2F%25E3%2582%25B4%25E3%2583%25AB%25E3%2583%2595%2B%25E3%2583%25A6%25E3%2583%25BC%25E3%2583%2586%25E3%2582%25A3%25E3%2583%25AA%25E3%2583%2586%25E3%2582%25A3%2B%25E5%2588%259D%25E5%25BF%2583%25E8%2580%2585%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    },

    /* ---------- サービス ---------- */
    course_booking: {
      kind: 'gear',
      name: 'ゴルフ場の予約',
      note: '次のラウンドで、直す順番を試す',
      button: '楽天GORAで見る',
      asp: '楽天アフィリエイト（楽天GORA）',
      url: 'https://hb.afl.rakuten.co.jp/hgc/5a41a612.7d5c9707.5a41a613.54467c21/?pc=https%3A%2F%2Fgora.golf.rakuten.co.jp%2F&link_type=text&ut=eyJwYWdlIjoidXJsIiwidHlwZSI6InRleHQiLCJjb2wiOjF9',
      fromParam: ''
    }
  }
};
