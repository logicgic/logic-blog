# logic · gduf

Hugo 生成静态页面，Pagefind 在浏览器中搜索中文和英文文章。蓝灰为默认主题，画笔菜单可切换黑棕主题，偏好保存在当前浏览器。

## 本地阅读

使用 Node.js 24 和 npm，在本目录打开终端。首次安装会下载 Hugo 二进制文件。

```powershell
npm ci
npm run dev
```

打开 http://localhost:1313/ 。保存修改后等待终端完成构建，再刷新页面。按 Ctrl + K、⌘ + K 或 / 搜索，方向键选择，回车打开，Esc 关闭。拖动目录右边缘调整宽度，窄屏点击菜单展开目录。

## 写文章

```powershell
npx hugo new content posts/web-development/my-post.md
```

修改生成的 Markdown 文件头中的 title 和 date。正文从二级标题开始，二、三级标题会出现在目录中。新建分类时 ，在 `content/posts/分类目录/_index.md` 中写入以下内容，数字越小越靠前。

```yaml
---
title: "编程笔记"
weight: 30
---
```

首页显示最新一篇全文，分类内按日期倒序排列。设置 `draft: false` 且发布日期已到，文章才会进入生产页面与搜索索引。两篇示例均为草稿。发布前可删除或保留。

## 生产预览与 GitHub Pages

- `npm run preview` 在 http://localhost:4173/ 预览生产内容。没有正式文章时首页显示“暂无文章”。
- `npm run build` 重新生成 `public/`。该目录只存构建产物，每次构建会清空。
- 将本目录作为独立仓库根目录，在 GitHub 的 Settings → Pages 中将 Source 设为 GitHub Actions。推送到 main 会触发 `.github/workflows/pages.yml`，自动读取 Pages 地址、构建并部署。
- 模拟项目子路径时，在 PowerShell 设置 `$env:HUGO_BASEURL = "https://logicgic.github.io/logic-blog/"` 再运行预览，访问 http://localhost:4173/logic-blog/ 。测试结束后执行 `$env:HUGO_BASEURL = $null`。
