# 記事のカバー画像（CLAUDE.md の 3 章のうち）

（2026-12-22 に CLAUDE.md から移した全文。毎朝の自動投稿は、画像について何もしなくてよい。）

### カバー画像（記事のトップ画像）
- **最優先は、ChatGPT で作ったタイトル入りの画像（在庫）。** キューの項目に `coverTitle` があれば、手元の定期タスクが ChatGPT で作った画像が `assets/img/cover-queue/<キューID>.png`（ミエルームは `mieroom/assets/cover-queue/<キューID>.png`）に置いてある。
  - **記事のタイトルは coverTitle と一字一句同じにする**（画像はそのタイトルを ChatGPT に渡して作ってあり、見出しにも描かれているため。変えると画像と食い違う）
  - `node scripts/seo-queue.js done <id> <slug>` がこの画像を `covers/<slug>.png` にコピーし、ビルドはそれを作り直さずにそのまま使う
  - 在庫フォルダ（cover-queue）の中身はルーティンから触らない。作り方・ChatGPT への指示文は `assets/img/cover-queue/README.md`
- **カバーは記事ごとに ChatGPT で作る（2026-10-28〜。社長の指示「記事の内容によってデザインを変えたい」）。**
  ルーティンはコードで仮のカバーを作って公開し、そのあと手元の定期タスク `blog-cover-chatgpt`（毎日9:30・16:30）が、
  **2026-10-28 以降に公開した記事**のうち ChatGPT の画像が無いものを、その記事の題名で ChatGPT に作らせて差し替え、push する。
  ルーティンは画像について何もしなくてよい。過去の仮カバーの記事は差し替えない（社長の決定）
  - 手元のタスクは専用の命令1本（todo｜place｜zoom｜publish｜verify）で動き、このリポジトリの写しを手元に別に持って作業する（手順の正はブログ担当のマニュアル。リポジトリには置かない）
  - 中身は `place-ai-cover.py <site> <キューID> <元画像> "<記事のタイトル>" --published` → `build-mieroom.js` → `build-index.js` → push と同じ
  - 前もって作る「在庫」（下の coverTitle の仕組み）も残してあるが、今は使っていない
- 以下は、仮のカバーをコードで作る仕組みの説明。
- カバーは `scripts/gen-covers.js` が生成する。**記事のテーマに合わせた背景画像**を敷き、その上に見出しを重ねる形。
- 背景は `assets/img/cover-bg/<name>.jpg`（TENERAMENTE、紙白×黒×青）と `mieroom/assets/cover-bg/<name>.{webp,jpg}`（ミエルーム、緑×テラコッタ）。ChatGPT の画像生成で作り、1200×675 に整えてある。**文字は入れない**（見出しはビルド時に重ねるため）。ミエルーム側は同じ絵柄を webp と jpg の両方で置く（ページ表示は webp、カバー生成は jpg。resvg が webp を読めないため）
- **背景の絵柄は1記事につき1回だけ使う。一度使った絵柄は、ほかの記事には二度と使わない**（2026-10-11〜）。使用台帳 `data/cover-bg-used.json`（ミエルームは `data/cover-bg-used-mieroom.json`）に「絵柄 → 使った記事」が残る。台帳を手で消したり、使用済みの絵柄を別の記事に指定したりしない
  - 割り当ての順番: その記事専用の絵柄（`cover-bg/<slug>.jpg`、`gen-covers.js` の `BG_BY_SLUG`、ミエルームは `build-mieroom.js` の `COVER_BY_SLUG`）→ まだ誰も使っていない絵柄。`BG_BY_CATEGORY` / `COVER_BY_CATEGORY` はもう使わない
  - 空いている絵柄が無いときは、slug から描く**記事ごとに違うコード生成の絵**（`art` レイアウト）になる。絵の型は13種類（flow / radial / wave / grid / stack / bars / orbit / funnel / contour / mesh / steps / tiles / arcs）あり、`cover-art.js` の `assignMotifs()` が **slug から選んだうえで、近い7本とは必ず違う型**になるよう割り当てる（日付で回すと型の数だけ日が空いたとき同じ絵に戻るため、2026-10-13 にこの方式へ変えた）。型が同じでも中心・大きさ・傾き・要素の数・差し色の位置は記事ごとに変わるので、同じ絵にはならない
  - 既に出したコード生成のカバーを作り直すときは `COVER_REGEN=1 node scripts/build-mieroom.js` → `COVER_REGEN=1 node scripts/build-index.js`。ChatGPT の在庫を使った記事と背景画像を使った記事は上書きしない（PNG を消す必要はない）
  - 新しい背景を cover-bg に足すと、次にカバーを作る記事がそれを1回だけ使う
- ミエルームも TENERAMENTE と同じく**タイトル入りのカバーを自動生成**する（2026-09-06〜）。`scripts/gen-covers-mieroom.js` が `mieroom/assets/covers/<slug>.png`（1200×675）を作り、記事ヒーロー・`blog.html` のカード・OGP画像に使う。背景の絵柄は上の使用台帳のルール（1記事1回）で決まり、その上に「MIEROOM — BLOG」ラベル・タイトル・META の `hook`・日付が乗る。作り直したいときは PNG を消して再ビルドする
- 新しい背景を足すときは、既存と同じ配色・同じ作り（画面の右側に絵柄、左半分は余白、文字なし、横長）にそろえる
- **表示用の WebP は自動で作られる**（2026-09-20〜）。`scripts/gen-webp.js` がカバーPNGから `<slug>.webp`（記事ヒーロー用・元の幅）と `<slug>-card.webp`（一覧カード用・幅640px）を作り、ビルドが一覧・トップ・記事ヒーローでそれを使う。**PNG は OGP 用に残す**（SNS が WebP を読めないことがあるため）。変換には Python(Pillow) か sharp のどちらかが要る。両方無い環境では変換をスキップし、既にある WebP をそのまま使う（新しい記事だけ PNG 表示になる）
