import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const destination = new URL("../src/contract/cherryTheme.ts", import.meta.url);
const upstream = "https://raw.githubusercontent.com/SunRichardSKT/cherry-companion/main/packages/core/theme.ts";
const local = process.argv[2];
const before = await readFile(destination, "utf8");
let source;
if (local) {
  source = await readFile(resolve(local, "packages/core/theme.ts"), "utf8");
} else {
  const response = await fetch(upstream, { signal: AbortSignal.timeout(20000) });
  if (response.status === 404) {
    console.log("采用仓库内已同步的主题协议，等待 Cherry 主仓库发布协议文件。");
    process.exit(0);
  }
  if (!response.ok) throw Error("读取 Cherry 主题协议失败 HTTP " + response.status);
  source = await response.text();
}
const version = content => Number(/export const themeVersion = (\d+)/.exec(content)?.[1]);
if (!Number.isInteger(version(source)) || !source.includes("export const ThemeSchema") || !source.includes("export const CatalogSchema")) {
  throw Error("Cherry 主题协议格式无效");
}
if (version(source) < version(before)) {
  console.log("已有更新的主题协议版本 " + version(before));
} else if (source !== before) {
  await writeFile(destination, source);
  console.log("已同步主题协议 v" + version(source));
} else {
  console.log("主题协议已同步");
}
