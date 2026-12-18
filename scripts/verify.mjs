import { access, glob, readFile } from 'node:fs/promises'
import { parse } from 'yaml'

const cms = parse(await readFile('.pages.yml', 'utf8'))
const posts = cms.content.find(item => item.name === 'posts')
if (posts?.path !== 'content/posts' || cms.media.input !== 'static/images' || cms.media.output !== '/images')
  throw Error('请检查 Pages CMS 的文章和媒体路径')
const home = await readFile('public/index.html', 'utf8')
if (!home.includes("logic's blog")) throw Error('首页缺少站点标题')
let count = 0
for await (const file of glob('public/posts/**/index.html')) {
  const html = await readFile(file, 'utf8')
  if (html.includes('data-pagefind-body')) count++
}
if (count) await access('public/pagefind/pagefind-entry.json')
if (home.includes('暂无文章') && !count) console.log('当前没有公开文章')
else if (!count) throw Error('未检测到可索引的文章')
console.log('已检查 Pages CMS、首页和搜索索引，文章数量 ' + count)
