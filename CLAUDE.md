# 株式会社TENERAMENTE ブログ自動投稿ルール

このリポジトリは、GitHub Pages 上で公開されている TENERAMENTE 公式サイトです。
このファイルは **Claude Code が新しいブログ記事を自動で公開する際のルールブック** です。
人間が記事を書く場合も同じルールに従ってください。

---

## 0. 先に読むもの（2026-12-22〜。くわしい決まりは `docs/` に分けた）

章の番号は前と同じ。**下の表に当たる作業なら、始める前にそのファイルを最初から最後まで Read する**（ここに書いてあるのは要点だけ）。

| これをするとき | 必ず読むもの |
|---|---|
| **記事を書く**（どちらのブログでも。毎朝の自動投稿も） | `docs/blog-style.md`（3 章） |
| **ミエルームの記事を書く・ミエルームHPを直す** | 上に加えて `docs/mieroom-blog.md`（10 章） |
| ミエルームの「不動産ツール比較」（2026-12-24 から**非公開**）を戻す・直す | `docs/mieroom-blog.md` の 12 章 |
| カバー画像を作る・差し替える | `docs/blog-covers.md` |
| **ゴルフの記事・ゴルフのサイト**（`golf-hp/`。記事の原稿は `golf-hp/posts/`。公開する日の朝までに、GitHub が自動で公開する） | `docs/golf-blog.md`（書き方・出し方）・`docs/golf-blog-jijitsu.md`（使ってよい事実）。`golf-hp/blog/`・`golf-hp/sitemap.xml` は自動で作るので手で直さない |
| ページの見た目・トップの3D・表示の速さ・アクセス解析 | `docs/site-design.md`（8 章） |

このリポジトリは **main に push すると、そのまま公開される**（GitHub Pages）。`docs/` とこのファイルも公開の場所に載るので、鍵・連絡先・内部の数字を書かない。

---

## 1. リポジトリ構成

```
.
├── index.html / services.html / company.html / contact.html   … 通常ページ（手動更新）
├── blog.html                  … 記事一覧（カードはビルドが HTML に書き込む。JS はページ送りと絞り込み）
├── blog-post.html             … 記事ページのテンプレ（ビルドが <slug>.html を作る元）
├── <slug>.html                … 記事ページ（build-index.js が題名・本文・目次・関連記事・サービス案内まで書き込む）
├── data/posts.json            … 一覧用インデックス（build-index.js で自動生成）
├── posts/<slug>.md            … 記事本文（あなたが書くファイルはここだけ）
├── scripts/build-index.js     … 記事ページ・一覧・インデックス & sitemap の再生成スクリプト
├── scripts/vendor/marked.min.js … Markdown 変換（ブラウザと同じ marked 12.0.2。npm 不要）
├── sitemap.xml                … 自動生成
└── llms.txt                   … AI検索向けサイト案内
```

**書き換えていいファイル:**
- `posts/<slug>.md` を新規作成する
- `scripts/build-index.js` を実行して `data/posts.json`・`sitemap.xml`・`blog.html` の一覧・`<slug>.html` を更新

**触らないファイル:**
- 上記以外（index.html / blog-post.html / assets/ など。blog.html はビルドが一覧の部分だけ書き換える）

**記事ページは本文まで HTML に書き出す（2026-10-28〜）。** 以前は本文をブラウザの JS で後から描いていたため、
検索エンジンが最初に受け取る HTML には題名も本文も無く、Search Console で「検出 - インデックス未登録」が76件たまっていた。
今は `build-index.js` が Markdown を HTML にして `<slug>.html` に書き込み、`blog.html` にも全記事のリンクを書き込む。
関連記事は「同じ系統で公開日が近い3本」なので、新しい記事を足すと、日付が近い既存記事のページも書き換わる（正常）。

---

## 2. 新記事を投稿する手順

### Step 1. テーマと slug を決める

- **テーマ**：ワークフロー実行時に渡されたテーマがあればそれを使用。なければ過去20本の記事を確認し、被らないトピックを `posts/` 配下を `ls` して把握してから選定する。
- **カテゴリ**を以下から1つ選ぶ：
  - `meo` … Google マップ・ローカル検索
  - `aio` … AI 検索エンジン最適化 (Perplexity, ChatGPT, AI Overviews)
  - `app` … 業務 Web アプリ / SaaS 開発
  - `hp`  … コーポレートサイト / ランディングページ制作
  - `ai`  … AI 活用全般 (社内導入, RAG, プロンプト)
- **slug**：`YYYY-MM-DD-kebab-case-summary` 形式の **半角英数字とハイフンのみ**。例: `2026-06-03-gbp-monthly-checklist`

### Step 2. `posts/<slug>.md` を作成

必ず以下の構造で書く。先頭にメタデータ、それ以降に本文。

```markdown
<!--META
{
  "title": "ここに日本語タイトル（カギ括弧や句読点は自由）",
  "date": "2026-06-03",
  "category": "meo",
  "excerpt": "1〜2文の要約。記事一覧カードと OGP description に使われます。",
  "tags": ["MEO", "GBP", "ローカル検索"]
}
META-->

ここからリード文（先頭の段落）。記事冒頭の「リード」として大きめに表示されます。1〜3行程度。**強調したいキーフレーズ**は太字で。

## 見出しの自然な日本語（番号は書かない。表示時に 01, 02… が自動で付く）

本文。`コード`、*斜体*、**太字** が使えます。

> 印象に残るプルクオート。1記事に0〜1個まで。

### 小見出しは ### で

リストも普通に：

- 項目1
- 項目2
- 項目3

数字付きリスト：

1. 第一
2. 第二

特別な注釈ボックスは生 HTML で：

<div class="callout">
  <span class="ico">!</span>
  <div>
    <h4>実例</h4>
    <p>ここに具体例。数字は実在の案件のものに限る。捏造禁止。</p>
  </div>
</div>

## 次の H2 セクション

…
```

### Step 3. インデックスと sitemap を再生成

```bash
node scripts/build-index.js
```

これで以下が更新される：
- `data/posts.json`（一覧用、新しい順にソート、ビジュアルバリアントと番号を自動採番）
- `sitemap.xml`（TENERAMENTE の全 URL を再列挙。ミエルームのページは `mieroom/sitemap.xml` に mieroom.cloud のURLで別に出す）
- `<slug>.html`（記事ごとの静的ページ。OGP/canonical 用に自動生成される。手で編集しない）
- `assets/img/covers/<slug>.png`（カバー画像。タイトル・カテゴリ入りで自動生成。一覧カード・記事カバー・OGP画像に使われる。作り直したい時はPNGを削除して再ビルド）

### Step 4. コミット & プッシュ

ローカルで作業した場合は手動でコミット＆プッシュする（GitHub Pages が自動反映）：

```bash
git add posts/ data/ sitemap.xml *.html assets/img/covers/
git commit -m "blog: <slug> を追加"
git push
```

---

## 3. コンテンツのスタイルガイド

**記事を書く前に `docs/blog-style.md` を全部読む。** 要点（食い違ったら `docs/blog-style.md` が正）：

- 本文 4,000〜6,000字・H2 は 7〜10本（ミエルームは 4,000〜5,500字・7〜9本）。リード → 結論ボックス → 本文 → 分かれ目 → よくある質問（4〜5問）→ まとめ
- **数字・事例を作らない。** 自社の訴求は最後の H2 の末尾の1段落だけ（途中に自社ページへのリンクを置かない）
- 太字の内側の最初と最後を、括弧・引用符・句読点にしない。行頭が `<` の生HTMLの中では Markdown が効かない
- 比較表1つ以上・図版1枚・チェックリスト・よくある失敗を入れる。メールアドレス・電話番号・架空の住所を書かない
- カバー画像は手元の定期タスクが ChatGPT で作って差し替える。`coverTitle` がある項目は、記事のタイトルを一字一句同じにする

---

## 4. featured（注目記事）の運用

- featured 記事は **常に最新の1本のみ**。
- 新しく公開する記事を featured にしたい場合は frontmatter に `"featured": true` を入れる。
- `build-index.js` は featured が複数指定されても **最新1本だけを featured として残す** ので、過去記事を手動で false に書き換える必要はない。
- 既存の featured と差し替えたくない場合は `"featured": false`（または省略）で投稿する。

---

## 5. カテゴリのローテーション戦略

スケジュール自動投稿時、過去5本のカテゴリ分布を見て **直近で投稿していないカテゴリ** を優先する。理想配分は：

| カテゴリ | 月間目安 |
|----------|----------|
| meo / aio | 40% |
| ai        | 25% |
| app       | 20% |
| hp        | 15% |

---

## 6. 記事作成を依頼されたときの呼び出し例

（毎日の自動投稿は 9 章。ここは、それとは別に1本頼むときの言い方。ミルページ経由の投稿は 2026-11-25 に止めた）

> 「CLAUDE.md の手順に従って、新しいブログ記事を1本作成・公開してください。
> テーマは過去5本を確認の上、ローテーション戦略に従って自動選定。
> 完了後、`node scripts/build-index.js` を必ず実行してください。」

テーマの指定がある場合は、そのテーマで書く。

---

## 7. ローカル動作確認

`posts/`, `data/`, `assets/` などへの `fetch()` を含むため、ファイルを直接ブラウザで開いてもブログは動かない。最低限の HTTP サーバが必要：

```bash
# Node がある場合
npx serve .
# Python がある場合
python3 -m http.server 8000
```

ブラウザで `http://localhost:8000/blog.html` を開いて確認する。

---

## 8. デザインシステム（2026-09 全面刷新）

**ページを足す・直す前に `docs/site-design.md` を読む。** TENERAMENTE 側は 黒 × 紙白 × 青1色、共通CSSは `assets/site.css`、共通JSは `assets/chrome.js`・`assets/site.js`。
グラデーション文字・パステル・絵文字アイコン・同型カードの均等並びは禁止（トップの3Dの演出は例外なので消さない）。

---

## 9. 毎日の自動投稿（Claude Code クラウドルーティン）

2026-09-04 から、Claude Code のクラウドルーティン（毎日 06:00 JST）がこのリポジトリをチェックアウトし、
**TENERAMENTE ブログに1本、ミエルーム ブログに1本（計2本）** 書いて main に push する。GitHub Actions ではなく https://claude.ai/code/routines で管理する。
ミエルーム側の書き方は 10 章、待ち行列は `data/seo-keywords-mieroom.json`（`--site=mieroom`）。

- **狙いキーワードの待ち行列**: `data/seo-keywords.json`。上から順に `status: "todo"` を1日1件消化する。
  取りたいワードを足すときは同じ形式で末尾に追加する（`title` は仮題、`pillar` は本文中でリンクする自社ページ、`related` は関連記事の slug）。
- **操作スクリプト**: `node scripts/seo-queue.js next`（次の1件）／`done <id> <slug>`（消し込み）／`list`／`remaining`
- **記事の書き方**はこのファイルの 2〜5 章のとおり。加えて、主キーワードを title の前半・リード文・H2 のどれか1つに自然に入れ、
  `pillar` へ本文中で1回、`related` へ1〜2回、相対リンクで内部リンクする。数値・事例の捏造は絶対に禁止。
- ルーティンは記事を書いたあと `node scripts/build-mieroom.js` → `node scripts/build-index.js` の順に実行し、posts/・mieroom/posts/・mieroom/articles/・mieroom/blog.html・mieroom/sitemap.xml・data/・sitemap.xml・blog.html・生成記事ページ（`20*.html`。新しい記事と、関連記事が書き換わった既存記事）・カバー画像をコミットして push する。
- **狙いキーワードは問い合わせに近い言葉を優先する**（2026-10-28〜）。費用・選び方・依頼・比較・業種別・名古屋など、依頼を考えている人が調べる言葉。
  待ち行列の `intent` の（）内の注意（「数字は書かない」「他社を批判しない」など）は必ず守る
  カバー画像の生成には `@resvg/resvg-js` と `~/.teneramente/cover-tools/fonts/` のフォントが必要で、無い環境ではカバー無しで続行する（後で再生成できる）。
- ミルページ取り込み（`sync-milpage.yml`）は 2026-11-25 に止めた（時刻では動かない。ミルページを動かし直したときだけ Actions から手動）。ルーティンの投稿とは干渉しない（CMS側の記事だけを追加・更新し、削除はしない）。

---

## 10. ミエルーム ブログの記事ルール（mieroom/posts/）

**書く前に `docs/mieroom-blog.md` を全部読む。** 要点（食い違ったら `docs/mieroom-blog.md` が正）：

- 公開先は https://mieroom.cloud/ 。直す場所はこのリポジトリの `mieroom/`（`mieroom-site` は自動で上書きされるので直さない）
- 記事は `mieroom/posts/<slug>.md`（日付なしの slug）。`node scripts/build-mieroom.js` → `node scripts/build-index.js` の順に実行
- 書いてよい製品の事実は `docs/mieroom-blog.md` の一覧だけ。**無料お試し期間は無い。料金の金額はどのページにも書かない（2026-12-23 社長）。毎朝の自動投稿では、`pinned` を付けない／外さない・`mieroom/drafts/`・`mieroom/guide/`・比較ページ（`mieroom/hikaku/`・`mieroom/compare.html`・`data/hikaku/`）を触らない。比較ページは 2026-12-24 から非公開なので、記事からリンクしない・他社のサービスを並べる記事を新しく作らない**
