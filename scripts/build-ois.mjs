// data/ois/YYYY-MM-DD.csv をすべて検証して <公開ディレクトリ>/ois/ois.json にまとめる。
// 1つでも不正なCSVがあればエラーで止まり、公開は更新されない(前の状態のまま)。
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const DIR = "data/ois";
// 出力先: 第1引数 または 環境変数 ASSETS_DIR(既存サイトの公開ディレクトリ)。既定は public
const ASSETS = process.argv[2] ?? process.env.ASSETS_DIR ?? "public";
const OUT = join(ASSETS, "ois", "ois.json");
const TENOR = /^(\d+)([DWMY])$/;
const FULL = 35; // 通常の期間数(1D〜40Y)。これ未満は警告(11/27のように未記録の場合)
const errors = [], warns = [];
const entries = [];

for (const f of readdirSync(DIR).filter((n) => n.endsWith(".csv")).sort()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})\.csv$/.exec(f);
  if (!m) { errors.push(`${f}: ファイル名は YYYY-MM-DD.csv にしてください`); continue; }
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  const d = new Date(`${date}T00:00:00Z`);
  if (isNaN(d) || d.toISOString().slice(0, 10) !== date) { errors.push(`${f}: 存在しない日付です`); continue; }
  if ([0, 6].includes(d.getUTCDay())) errors.push(`${f}: 土日の日付です`);

  const rates = {};
  const lines = readFileSync(join(DIR, f), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  lines.forEach((line, i) => {
    const [t, v] = line.split(",").map((x) => x.trim());
    const r = Number(v);
    if (!TENOR.test(t ?? "")) return errors.push(`${f} ${i + 1}行目: 期間「${t}」を読めません`);
    if (v === "" || !Number.isFinite(r) || r < -1 || r > 10) return errors.push(`${f} ${i + 1}行目: 金利「${v}」が不正です`);
    if (t in rates) return errors.push(`${f} ${i + 1}行目: 期間「${t}」が重複しています`);
    rates[t] = r;
  });
  if (!("1D" in rates)) errors.push(`${f}: 1D(オーバーナイト)がありません`);
  const n = Object.keys(rates).length;
  if (n < FULL) warns.push(`${f}: ${n}期間のみ(通常は${FULL}期間)。未記録分はNDと表示されます`);
  entries.push({ date, rates });
}

warns.forEach((w) => console.warn("警告:", w));
if (errors.length) { errors.forEach((e) => console.error("エラー:", e)); process.exit(1); }
if (!entries.length) { console.error("エラー: CSVがありません"); process.exit(1); }
entries.sort((a, b) => a.date.localeCompare(b.date));
mkdirSync(join(ASSETS, "ois"), { recursive: true });
writeFileSync(OUT, JSON.stringify({ entries }));
console.log(`OK: ${entries.length}日分を ${OUT} に出力しました(最新 ${entries.at(-1).date})`);
