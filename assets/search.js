function setupSearch() {
  const toggle = document.getElementById('search-toggle')
  const dialog = document.getElementById('search-dialog')
  const input = document.getElementById('search-input')
  const close = document.getElementById('search-close')
  const status = document.getElementById('search-status')
  const results = document.getElementById('search-results')
  if (!toggle || !dialog || !input || !close || !status || !results) return

  const base = new URL(document.body.dataset.base || '/', location.origin)
  const hasPosts = document.body.dataset.hasPosts === 'true'
  let engine
  let timer
  let revision = 0
  let composing = false

  status.setAttribute('role', 'status')
  input.setAttribute('aria-controls', results.id)

  async function loadPagefind() {
    const pagefind = await import(new URL('pagefind/pagefind.js', base).href)
    await pagefind.options({ baseUrl: base.pathname })
    return pagefind
  }

  function renderResult({ url, meta, excerpt = '' }) {
    const target = new URL(url, base)
    if (target.origin !== location.origin || !target.pathname.startsWith(base.pathname)) {
      throw new Error('搜索结果链接超出站点范围')
    }
    const link = document.createElement('a')
    link.className = 'search-result'
    link.href = target.href
    const title = document.createElement('strong')
    title.className = 'search-result-title'
    title.textContent = meta?.title || target.pathname
    const summary = document.createElement('span')
    summary.className = 'search-result-excerpt'
    // 保留 Pagefind 的实体编码，只允许无属性的 mark 标签。
    summary.innerHTML = excerpt.replace(/<(?!\/?mark>)/g, '&lt;')
    link.append(title, summary)
    return link
  }

  async function search(query, id) {
    try {
      engine ??= loadPagefind().catch(error => {
        engine = undefined
        throw error
      })
      const pagefind = await engine
      if (id !== revision) return
      const { results: matches } = await pagefind.search(query)
      if (id !== revision) return
      const pages = await Promise.all(matches.slice(0, 10).map(match => match.data()))
      if (id !== revision) return
      results.replaceChildren(...pages.map(renderResult))
      const count = matches.length
      status.textContent = count
        ? `找到 ${count} 篇文章${count > pages.length ? '，显示前 10 篇' : ''}`
        : '没有找到相关文章，请换个关键词试试。'
    } catch (error) {
      if (id !== revision) return
      status.textContent = '搜索暂时不可用，请刷新页面后重试。'
      console.error('Pagefind 搜索失败', error)
    }
  }

  function update() {
    clearTimeout(timer)
    const id = ++revision
    results.replaceChildren()
    const query = input.value.trim()
    if (!hasPosts) status.textContent = '暂无文章可搜索。'
    else if (composing || !query) status.textContent = '请输入关键词搜索文章。'
    else {
      status.textContent = '正在搜索…'
      timer = setTimeout(() => search(query, id), 180)
    }
  }

  function openSearch() {
    if (!dialog.open) {
      dialog.showModal()
      update()
    }
    input.focus()
    input.select()
  }

  toggle.addEventListener('click', openSearch)
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    composing = false
    clearTimeout(timer)
    revision++
    results.replaceChildren()
  })
  input.addEventListener('compositionstart', () => {
    composing = true
    update()
  })
  input.addEventListener('compositionend', () => {
    composing = false
    if (dialog.open) update()
  })
  input.addEventListener('input', update)

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || composing || event.altKey) return
    const { key, target, ctrlKey, metaKey, shiftKey } = event
    const editable = target.isContentEditable || target.matches('input, textarea, select, [role="textbox"]')
    if (!shiftKey && ((key.toLowerCase() === 'k' && (ctrlKey || metaKey)) ||
        (key === '/' && !ctrlKey && !metaKey && !editable))) {
      event.preventDefault()
      openSearch()
      return
    }
    // Escape 和 Tab 使用原生 dialog 行为，链接保留浏览器的组合键操作。
    if (!dialog.open || ctrlKey || metaKey || shiftKey) return
    if (target !== input && !results.contains(target)) return
    if (key === 'Enter' && target === input) {
      event.preventDefault()
      results.firstElementChild?.click()
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (!results.childElementCount) return
      event.preventDefault()
      const next = key === 'ArrowDown'
        ? (target === input ? results.firstElementChild : target.nextElementSibling)
        : (target === input ? results.lastElementChild : target.previousElementSibling)
      ;(next || input).focus()
    }
  })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupSearch, { once: true })
} else {
  setupSearch()
}
