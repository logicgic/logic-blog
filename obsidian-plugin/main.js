const { Plugin, MarkdownView, Notice, getFrontMatterInfo, parseYaml } = require('obsidian')
const path = require('node:path')
const { execFile } = require('node:child_process')
const run = require('node:util').promisify(execFile)

module.exports = class LogicBlogPublish extends Plugin {
  onload() {
    const name = '发布当前笔记'
    const callback = () => this.publish()
    this.addRibbonIcon('upload', name, callback)
    this.addCommand({ id: 'publish-current-note', name, callback })
  }

  async publish() {
    if (this.busy) return new Notice('正在发布，请稍候')
    this.busy = true
    try {
      const { vault, workspace } = this.app
      const root = vault.adapter.getBasePath()
      const cwd = path.dirname(root)
      if (path.basename(root) !== 'writing' || path.basename(cwd) !== 'logic-blog') {
        throw new Error('请打开 logic-blog/writing 笔记库')
      }
      const view = workspace.getActiveViewOfType(MarkdownView)
      const file = view?.file
      if (!file || file.extension !== 'md') throw new Error('请先打开 Markdown 笔记')

      await view.save()
      const info = getFrontMatterInfo(await vault.read(file))
      const meta = info.exists ? parseYaml(info.frontmatter) : null
      if (meta?.publish !== true) throw new Error('请在笔记属性中显式设置 publish: true')
      if (meta.draft === true) throw new Error('草稿无法发布，请移除 draft: true')

      const { stdout } = await run('node', ['scripts/publish.mjs', file.path], { cwd, shell: false, windowsHide: true })
      new Notice(stdout.trim().split('\n').pop())
    } catch (error) {
      const detail = error.stderr?.trim() || error.message
      new Notice(`发布失败：${detail.slice(0, 500)}`, 10000)
    } finally {
      this.busy = false
    }
  }
}
