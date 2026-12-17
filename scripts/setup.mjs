import { cp, mkdir, readFile } from 'node:fs/promises'
const { id } = JSON.parse(await readFile('obsidian-plugin/manifest.json', 'utf8'))
await mkdir('writing/attachments', {recursive:true})
await cp('obsidian-plugin', 'writing/.obsidian/plugins/' + id, {recursive:true})
console.log('请将 writing 作为独立 Obsidian 仓库打开，并启用博客发布插件。')
