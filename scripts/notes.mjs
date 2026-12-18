import { cp, mkdir, readFile, writeFile, lstat, rm, stat, glob } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { basename, extname, join, posix } from 'node:path'
import { parse, stringify } from 'yaml'

const vault = 'writing'
const preview = '.local-site/notes'
const imageType = /\.(?:png|jpe?g|webp|gif|avif)$/i
const slug = name => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

async function localFile(path) {
  let current = vault
  for (const part of [null, ...path.split('/')]) {
    if (part !== null && (!part || part.startsWith('.') || /[:\\]/.test(part))) throw Error('无效的笔记或图片路径')
    if (part) current = join(current, part)
    if ((await lstat(current)).isSymbolicLink()) throw Error('不支持符号链接')
  }
  return current
}

export async function renderNote(input, destination, publishing = false) {
  const relative = input.replaceAll('\\', '/')
  if (!/^(?:[^/]+\/)?[^/]+\.md$/i.test(relative)) throw Error('请选择 writing 下的 分类/文章.md 或 文章.md')
  const source = await localFile(relative)
  const text = (await readFile(source, 'utf8')).replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')
  const header = text.match(/^---\n([\s\S]*?)^---[ \t]*(?:\n|$)/m)
  if (text.startsWith('---\n') && !header) throw Error('请补全 YAML 属性')
  const meta = header?.index === 0 ? parse(header[1]) || {} : {}
  let body = header?.index === 0 ? text.slice(header[0].length) : text
  if (publishing && (meta.publish !== true || (meta.draft !== undefined && meta.draft !== false)))
    throw Error('发布要求 publish: true，且 draft 必须为 false 或省略')
  if (publishing && /%%|<!--/.test(body)) throw Error('正文包含隐藏注释，请先移除后再公开')
  const name = basename(relative, extname(relative))
  const category = relative.includes('/') ? relative.split('/')[0] : '随笔'
  const folder = slug(category), id = slug(name)
  if (!folder || !id || id === 'index') throw Error('请使用有效的分类和文件名')
  const section = join(destination, 'posts', folder)
  const bundle = join(section, id)
  const page = join(bundle, 'index.md')
  const index = join(section, '_index.md')
  const title = String(meta.title || name).trim()
  const date = meta.date || (await stat(source)).birthtime.toISOString()
  if (!Number.isFinite(Date.parse(date)) || (publishing && Date.parse(date) > Date.now()))
    throw Error('请检查文章日期，暂不支持未来时间发布')
  const files = new Map()
  const image = (raw, alt) => {
    if (/^https?:\/\//i.test(raw)) return '![' + alt + '](' + raw + ')'
    const ref = decodeURIComponent(raw).replaceAll('\\', '/')
    if (!imageType.test(ref)) throw Error('仅支持本地 PNG、JPEG、WebP、GIF、AVIF 图片')
    const adjacent = posix.join(posix.dirname(relative), ref)
    const candidates = ref.includes('/')
      ? (ref.startsWith('image/') ? [ref] : [adjacent, ref, 'attachments/' + ref])
      : ['image/' + ref, adjacent, ref, 'attachments/' + ref]
    const path = candidates.find(p => existsSync(join(vault, p)))
    if (!path) throw Error('找不到图片 ' + ref)
    const filename = 'image-' + (files.size + 1) + extname(ref).toLowerCase()
    files.set(filename, path)
    return '![' + alt + '](' + filename + ')'
  }
  let fence = ''
  body = body.split('\n').map(line => {
    const marker = line.match(/^\s*([\x60~]{3,})/)?.[1]
    if (marker) {
      if (!fence) fence = marker
      else if (marker.startsWith(fence)) fence = ''
      return line
    }
    if (fence || !line.includes('!')) return line
    return line.replace(/\x60+[^\x60]*\x60+|!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|!\[([^\]]*)\]\(([^)]+)\)/g,
      (all, embed, alt, ref) => embed ? image(embed, '') : ref ? image(ref, alt) : all)
  }).join('\n')
  if (existsSync(bundle)) {
    if (!existsSync(page) || !(await readFile(page,'utf8')).replaceAll('\r\n','\n').startsWith('---\nobsidian: true\n'))
      throw Error('同名文章已存在，不能覆盖')
    await rm(bundle, {recursive:true, force:true})
  }
  await mkdir(bundle, {recursive:true})
  if (!existsSync(index)) await writeFile(index, '---\n' + stringify({title:category}) + '---\n')
  for (const [filename, path] of files)
    await cp(await localFile(path), join(bundle, filename))
  const front = stringify({obsidian:true, title, date, draft:!publishing})
  await writeFile(page, '---\n' + front + '---\n' + body)
  return { title, bundle, index }
}

export async function preparePreview() {
  await rm(preview, { recursive:true, force:true })
  await cp('content', preview, { recursive:true })
  if (!existsSync(vault)) return
  for await (const file of glob(['*.md', '*/*.md'], { cwd:vault })) {
    if (/^(?:image|attachments)[\\/]/i.test(file)) continue
    try { await renderNote(file, preview) }
    catch (error) { console.warn(file, error.message) }
  }
}
