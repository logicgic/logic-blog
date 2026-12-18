# logic's blog

在 [Pages CMS](https://app.pagescms.org/) 打开 logicgic/logic-blog 的 main 分支。网页保存后 GitHub Actions 自动构建 Hugo、生成 Pagefind 索引并部署到 [博客](https://logicgic.github.io/logic-blog/)。

## 发表文章

1. 进入「博客文章」，在目标文件夹中新建文章。填写标题、日期、正文。文件名使用唯一的短名称，避免 index 和 _index。
2. 用编辑器的图片按钮上传截图。图片保存在 static/images，正文使用 /images/ 开头的路径，Hugo 自动添加站点前缀。
3. 确认内容可公开后关闭「草稿」并保存。未来日期的文章需到期后重新触发构建。可在 GitHub Actions 手动运行 Publish Pages CMS articles。

**公共仓库会公开保存的草稿源码和所有上传的图片。** 私人笔记保留在本地 writing。没有插件或自动上传。将 Obsidian 内容粘贴到 CMS 时，请重新上传本地截图，将双链换成网页链接。

## 本地预览

使用 Node.js 24，在项目根目录运行 npm ci，再执行 npm run dev。访问 http://localhost:1313/ 查看本地草稿。保存后浏览器自动刷新。运行 npm run preview 可在 http://localhost:4173/ 预览生产内容。网页编辑后使用 git pull --ff-only 更新本地副本。

## 目录

文章位于 content/posts。已有分类用 _index.md 的 title 和 weight 控制名称和排序。新分类若需独立显示，可在对应文件夹添加 _index.md。分类内按日期倒序，文章内二、三级标题生成小节。
