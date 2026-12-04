# 既存サイト(ルート直下にHTMLがある構成)への組み込み手順

## リポジトリのルートに置くもの
- `data/ois/*.csv`        … 日付名のCSV(11/27〜12/03)
- `scripts/build-ois.mjs` … CSVの検証と `ois/ois.json` の生成
- `ois_curve_data.html`   … 既存のファイルを、この新しいものに置き換える(URLは今のまま)
- `.gitignore`            … 生成物 `ois/ois.json` を除外(既存にあれば、1行を追記)
- `.assetsignore`         … 公開しないフォルダの指定(任意。あれば `data/` と `scripts/` はWeb上に出ない)

## Cloudflareの設定(1回だけ)
Workers & Pages → 既存のプロジェクト → Settings → Build
- Build command:  `node scripts/build-ois.mjs .`
- Deploy command: 変更しない(今のまま)

## 確認
1. GitHubにコミットする。
2. Deploymentsのログに「OK: 5日分を ois/ois.json に出力しました」が出れば成功。
3. 既存の `ois_curve_data.html` のURLを開いて、カーブと5日分の表を確認する。
4. 12/04のCSVを `data/ois/2026-12-04.csv` として上げて、反映を確認する。

## 日次の更新
1. CSVをダウンロード → ファイル名を `YYYY-MM-DD.csv` に変更
2. GitHubの `data/ois/` に Upload files → Commit changes
3. 1〜2分後に反映
(不備があるとビルドが止まり、サイト全体の更新が止まる。ログで該当行を確認して直す)
