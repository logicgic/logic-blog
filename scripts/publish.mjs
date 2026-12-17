import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdir, rm, mkdtemp, readFile, readdir } from 'node:fs/promises'
import { relative, join } from 'node:path'
import { renderNote } from './notes.mjs'

const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
const input = process.argv[2]
if (!input) throw Error('用法 npm run post -- "分类/文章.md"')
if (git('branch','--show-current') !== 'main' || git('status','--porcelain'))
  throw Error('请先处理工作区改动，并切换到 main')
await mkdir('.local-site',{recursive:true})
const staging = await mkdtemp('.local-site/export-')
try {
  const {title,bundle,index} = await renderNote(input, staging, true)
  const target = join('content',relative(staging,bundle))
  const category = join('content',relative(staging,index))
  git('fetch','origin','main')
  if (git('rev-parse','HEAD') !== git('rev-parse','origin/main'))
    throw Error('本地与远端不同步，请先检查 git status 并同步 main')
  if (existsSync(target)) {
    const old = await readFile(join(target,'index.md'),'utf8')
    if (!old.replaceAll('\r\n','\n').startsWith('---\nobsidian: true\n'))
      throw Error('目标目录已被其他文章占用')
    for (const file of await readdir(target)) {
      if (file !== 'index.md' && !/^image-\d+\.(png|jpe?g|gif|webp|avif)$/.test(file))
        throw Error('文章目录含有手动添加的文件，已停止覆盖')
    }
  }
  const paths = [target]
  if (!existsSync(category)) paths.push(category)
  try {
    if (paths.length > 1) await cp(index,category)
    await rm(target,{recursive:true,force:true})
    await cp(bundle,target,{recursive:true})
    execFileSync(process.execPath,['scripts/site.mjs','build'],{stdio:'inherit'})
    execFileSync(process.execPath,['scripts/verify.mjs'],{stdio:'inherit'})
  } catch (error) {
    await rm(target,{recursive:true,force:true})
    if (paths.length > 1) await rm(category,{force:true})
    if (git('ls-files','--',target)) git('restore','--',target)
    throw error
  }
  git('add','--',...paths)
  if (git('diff','--cached','--name-only','--',...paths)) {
    git('commit','-m','docs: 发布文章《'+title+'》','-m','从 Obsidian 导出公开正文与引用图片，更新博客目录及搜索索引。','--',...paths)
    git('push','origin','main')
    console.log('已推送，GitHub Actions 将自动部署。')
  } else console.log('文章没有变化。')
} finally {
  await rm(staging,{recursive:true,force:true})
}
