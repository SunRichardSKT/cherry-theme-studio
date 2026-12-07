import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { CatalogSchema, ThemeSchema } from "../src/contract/cherryTheme.ts";

const directory = new URL("../public/themes/", import.meta.url);
const files = (await readdir(directory)).filter(name => name.endsWith(".cherry-theme.json")).sort();
const themes = [];
const known = new Set();
for (const filename of files) {
  const source = await readFile(new URL(encodeURIComponent(filename), directory), "utf8");
  const result = ThemeSchema.safeParse(JSON.parse(source));
  if (!result.success) throw Error(filename + " " + result.error.message);
  const theme = result.data;
  if (known.has(theme.id)) throw Error("主题 ID 重复 " + theme.id);
  if (!theme.author.trim()) throw Error(filename + " 缺少作者署名");
  known.add(theme.id);
  themes.push({ id: theme.id, name: theme.name, author: theme.author,
    revision: createHash("sha256").update(source).digest("hex").slice(0, 12),
    file: "themes/" + encodeURIComponent(filename) });
}
const catalog = CatalogSchema.parse({ format: "cherry-catalog", version: 1, themes });
await writeFile(new URL("../public/catalog.json", import.meta.url), JSON.stringify(catalog, null, 2) + "\n");
console.log("主题目录 " + themes.length + " 套");
