# Cherry 主题工坊

[打开在线工坊](https://sunrichardskt.github.io/cherry-theme-studio/) · [提交主题](https://github.com/SunRichardSKT/cherry-theme-studio/issues/new?template=share-theme.yml)

可以编辑三端共用的主题、预览手机与 Windows 外观、导出 `.cherry-theme.json`。将主题文件导入 Cherry 的主题库即可应用。共享目录由这个仓库的主题文件生成，Cherry 可读取公开目录。

## 共享主题

在工坊填写作者和二创许可，下载投稿包，再上传至仓库的「分享 Cherry 主题」。维护者核对主题包并将其中的 JSON 合入 `public/themes/` 后，GitHub Pages 会重建目录，站点和 Cherry 都可读取。同一主题保留其原有 ID，文件内容变化会产生新的目录修订号。

## 本地运行

使用 Node 22.18 或更新版本。

```sh
npm ci
npm run dev
npm run build
```

开发地址为 `http://127.0.0.1:5181/`，发布产物位于 `dist/`。目录在 `catalog.json`，条目中的文件地址相对于目录解析。

## 同步 Cherry 主题协议

主题协议以 Cherry 主仓库的 `packages/core/theme.ts` 为准。此仓库每天拉取已发布版本，验证已有主题后保存协议快照并重新部署。也可在 Actions 手动运行部署，或由 Cherry 发出 `cherry-theme-contract` 事件立即更新。两个项目在本地时，可从工坊执行 `npm run sync:contract -- "../Cherry机"` 读取当前工作区。
