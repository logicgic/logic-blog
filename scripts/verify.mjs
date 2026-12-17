import { glob, readFile, access } from 'node:fs/promises'
const home = await readFile('public/index.html','utf8')
if (!home.includes('class=title') && !home.includes('class="title"')) throw Error('首页缺少站点标题')
let count = 0
for await (const file of glob('public/posts/**/index.html')) {
  if ((await readFile(file,'utf8')).includes('data-pagefind-body')) count++
}
if (count) await access('public/pagefind/pagefind-entry.json')
for await (const file of glob('content/posts/*/*/index.md')) {
  if (!(await readFile(file,'utf8')).replaceAll('\r\n','\n').startsWith('---\nobsidian: true\n')) continue
  const html = file.replaceAll('\\','/').replace(/^content\//,'public/').replace(/\.md$/,'.html')
  if (!(await readFile(html,'utf8')).includes('data-pagefind-body')) throw Error('文章未生成 ' + file)
}
console.log('已检查首页与文章，文章数量 ' + count)
