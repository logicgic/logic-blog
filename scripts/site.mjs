import { execFileSync } from 'node:child_process'
import { watch } from 'node:fs'
import { glob, readFile, rm } from 'node:fs/promises'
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
  // Remove deleted posts and obsolete search chunks before every full build.
  await rm(output, { recursive: true, force: true })
  execFileSync(binary, [
    '--destination', output, '--environment', dev ? 'development' : 'production',
    ...(dev ? ['--buildDrafts'] : ['--minify']),
    ...(baseURL ? ['--baseURL', baseURL] : []),
  ], { stdio: 'inherit' })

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
    clearTimeout(timer)
    timer = setTimeout(() => {
      queue = queue.then(build).catch(console.error)
    }, 200)
  })
}
