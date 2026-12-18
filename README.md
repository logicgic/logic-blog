# logic's blog

Hugo 生成静态页面，Pagefind 在浏览器中搜索中文和英文文章。蓝灰为默认主题，画笔菜单可切换黑棕主题，偏好保存在当前浏览器。

## 本地阅读

使用 Node.js 24 和 npm，在本目录打开终端。首次安装会下载 Hugo 二进制文件。

```powershell
npm ci
npm run dev
```

打开 http://localhost:1313/ 。保存文章后，开发服务自动重建页面和索引并刷新浏览器。按 Ctrl + K、⌘ + K 或 / 搜索，方向键选择，回车打开，Esc 关闭。拖动目录右边缘调整宽度，窄屏点击菜单展开目录。

## 使用 Obsidian 桌面版发布

1. 在项目根目录运行 `npm run setup:obsidian`，把新建的 `writing` 文件夹作为独立仓库打开。在第三方插件中启用 Logic Blog。插件仅用于你自己的博客副本，需要系统能找到 Node 和 Git，并拥有 origin 的推送权限。
2. 在 `writing/分类名/文章名.md` 写作，也可直接在根目录写作，默认归入“随笔”。本地预览会读取这里的草稿。请使用不同的文件名，空格会转成短横线，英文转小写。
3. 发布前添加以下属性，标题和日期可省略，默认采用文件名和创建时间。检查正文及引用图片均可公开。

```yaml
---
publish: true
title: 我的第一篇文章
date: 2026-12-17
---
```

4. 点击 Obsidian 左侧上传按钮，或在命令面板执行「Logic Blog: 发布当前笔记」。也可在项目根目录执行 `npm run post -- "分类名/文章名.md"`。发布要求 main 分支干净且与远程同步。脚本构建并校验内容，提交选中文章及其资源，再推送到 main。若推送中断，检查本地提交后用 `git push origin main` 重试。

截图统一放在 `writing/image/`。支持 `![[截图.png]]`、`![[image/截图.png]]` 和 `![说明](image/截图.png)`。只写文件名时优先查找 `image`，再查文章所在目录、笔记库根目录和旧的 `attachments`。发布时仅复制文章引用的图片。

请将笔记双链改为普通 Markdown 链接。正文有隐藏注释或标记为草稿时禁止发布。

**公开范围**　`writing/` 不进入 Git。保存笔记只更新本地预览，发布命令会把正文和图片复制到公开的 `content/posts/`。修改后再次发布可更新同一篇。改名或取消勾选 publish 不会撤回已发布版本。仓库历史保留公开内容。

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

首页显示最新一篇全文，分类内按日期倒序排列。设置 `draft: false` 且发布日期已到，文章才会进入生产页面与搜索索引。直接提交到公开仓库的草稿源码仍然公开。

## 生产预览与 GitHub Pages

- `npm run preview` 在 http://localhost:4173/ 预览生产内容。没有正式文章时首页显示“暂无文章”。
- `npm run build` 重新生成 `public/`。该目录只存构建产物，每次构建会清空。
- 将本目录作为独立仓库根目录，在 GitHub 的 Settings → Pages 中将 Source 设为 GitHub Actions。推送到 main 会触发 `.github/workflows/pages.yml`，自动读取 Pages 地址、构建并部署。
- 模拟项目子路径时，在 PowerShell 设置 `$env:HUGO_BASEURL = "https://logicgic.github.io/logic-blog/"` 再运行预览，访问 http://localhost:4173/logic-blog/ 。测试结束后执行 `$env:HUGO_BASEURL = $null`。
