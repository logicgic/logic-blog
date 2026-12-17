import { execFileSync } from 'node:child_process'
import { watch } from 'node:fs'
import { glob, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import hugo from 'hugo-extended'
import * as pagefind from 'pagefind'
import sirv from 'sirv'

const mode = process.argv[2]
if (!['dev', 'preview', 'build'].includes(mode)) throw new Error('Unknown site command')
const dev = mode === 'dev'
const local = mode !== 'build'
const output = local ? `.local-site/${mode}` : 'public'
const port = dev ? 1313 : 4173
const origin = `http://localhost:${port}`
const base = process.env.HUGO_BASEURL?.trim().replace(/\/*$/, '/')
const prefix = new URL(base || '/', origin).pathname
const baseURL = local ? origin + prefix : base
const binary = await hugo()
const reloadPath = prefix + '__reload'
const clients = new Set()

async function enableReload() {
  const script = `<script>
    new EventSource(${JSON.stringify(reloadPath)}).onmessage = () => location.reload()
  </script>`
  for await (const path of glob(`${output}/**/*.html`)) {
    const html = await readFile(path, 'utf8')
    if (html.includes('</body>')) {
      await writeFile(path, html.replace('</body>', () => script + '</body>'))
    }
  }
  for (const client of clients) client.write('data: reload\n\n')
}

async function hasArticles() {
  for await (const path of glob(`${output}/**/*.html`)) {
    if ((await readFile(path, 'utf8')).includes('data-pagefind-body')) return true
  }
  return false
}

function checked(result) {
  if (result.errors.length) throw new Error(result.errors.join('\n'))
  return result
}

async function build() {
  if (dev) {
    const { preparePreview } = await import('./notes.mjs')
    await preparePreview()
  }
  // Remove deleted posts and obsolete search chunks before every full build.
  await rm(output, { recursive: true, force: true })
  execFileSync(binary, [
    '--destination', output, '--environment', dev ? 'development' : 'production',
    ...(dev ? ['--buildDrafts', '--contentDir', '.local-site/notes'] : ['--minify']),
    ...(baseURL ? ['--baseURL', baseURL] : []),
  ], { stdio: 'inherit' })

  await buildIndex()
  if (dev) await enableReload()
}

async function buildIndex() {
  // Without a marked article Pagefind would fall back to indexing navigation.
  if (!await hasArticles()) return console.log('Pagefind: no articles to index')
  try {
    const { index } = checked(await pagefind.createIndex())
    const result = checked(await index.addDirectory({ path: output }))
    checked(await index.writeFiles({ outputPath: `${output}/pagefind` }))
    console.log(`Pagefind: scanned ${result.page_count} HTML files`)
  } finally {
    await pagefind.close()
  }
}

await build()
if (local) {
  const serve = sirv(output, { dev: true })
  createServer((req, res) => {
    const { pathname, search } = new URL(req.url, origin)
    if (dev && pathname === reloadPath) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
      res.flushHeaders()
      clients.add(res)
      res.on('close', () => clients.delete(res))
      return
    }
    if (pathname === prefix.slice(0, -1)) {
      return res.writeHead(308, { Location: prefix + search }).end()
    }
    if (!pathname.startsWith(prefix)) return res.writeHead(404).end()
    req.url = pathname.slice(prefix.length - 1) + search
    serve(req, res)
  }).listen(port, 'localhost', () => console.log(baseURL))
}

if (dev) {
  let timer
  let queue = Promise.resolve()
  watch('.', { recursive: true }, (_, file) => {
    if (file && /^(?:\.|(?:node_modules|public|resources|output)(?:[\\/]|$))/.test(file)) return
    if (file && /^writing[\\/]/.test(file) && !/\.(?:md|png|jpe?g|gif|webp|svg|avif|bmp|ico|apng|tiff?)$/i.test(file)) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      queue = queue.then(build).catch(console.error)
    }, 200)
  })
}
