import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const destination = new URL("../src/contract/cherryTheme.ts", import.meta.url);
const local = process.argv[2] ?? "../Cherry机";
const before = await readFile(destination, "utf8");
const source = await readFile(resolve(local, "packages/core/theme.ts"), "utf8");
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

if (version(source) >= version(before)) {
  const skin = await readFile(resolve(local, "apps/shared/bubbleSkin.css"), "utf8");
  await writeFile(new URL("../src/bubbleSkin.css", import.meta.url), skin);
  console.log("已同步聊天气泡样式");
}
