import { script, writingGuide, planScript, applyScript } from './transfer.mjs'
import * as M from './model.mjs'
import { drawBase, drawText, compose, inspect, items, updateBookLayout } from './render.mjs'
import { designs, designChange, designPreview, designSample, drawDesign } from './designs.mjs'
import { api, image, src, toPNG, font, dropped, download } from './io.mjs'
import { createThumbnails } from './thumbnails.mjs'
const $ = (id) => document.getElementById(id)
const el = (tag, cls = '', ...children) => {
  const n = document.createElement(tag)
  n.className = cls
  n.append(...children)
  return n
}
const row = (...c) => el('div', 'row', ...c),
  box = (...c) => el('div', 'box', ...c),
  push = () => el('div', 'push'),
  hint = (t) => el('small', '', t),
  title = (t) => el('h3', '', t)
function btn(text, fn, cls = '') {
  const b = el('button', cls, text)
  b.type = 'button'
  b.onclick = fn
  return b
}
function check(text, value, set) {
  const i = el('input')
  i.type = 'checkbox'
  i.checked = value
  i.onchange = () => set(i.checked)
  return el('label', '', i, text)
}
function options(node, obj, key) {
  node.replaceChildren(...Object.entries(obj).map(([k, v]) => new Option(v, k, false, k === key)))
}
function select(obj, key, fn) {
  const n = el('select')
  options(n, obj, key)
  n.onchange = () => fn(n.value)
  return n
}
function input(value, on, type = 'text') {
  const n = el('input')
  n.type = type
  n.value = value
  n.oninput = () => on(n.value)
  return n
}
function field(label, n) {
  return el('div', 'field', label, n)
}
function fold(t, ...children) {
  const n = el('details', '', el('summary', '', t), el('div', 'content', ...children))
  n.open = openFolds.has(t)
  n.ontoggle = () => {
    if (n.isConnected) n.open ? openFolds.add(t) : openFolds.delete(t)
  }
  return n
}
const openFolds = new Set()
let toastTimer
function toast(t) {
  $('toast').textContent = t
  $('toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').hidden = true), 4200)
}
function fail(e) {
  console.error(e)
  if ($('modal').open) $('error').textContent = e.message
  else toast(e.message)
}
window.onunhandledrejection = (e) => fail(e.reason)
window.onerror = (msg) => toast(String(msg))
let activeJob = false
function busy(s) {
  activeJob = !!s
  $('busy').hidden = !s
  $('busy').lastElementChild.textContent = s || ''
}
async function job(fn) {
  if (activeJob) return
  busy('処理中…')
  try {
    await fn()
  } finally {
    busy('')
  }
}
function modal(name, children, action, label = '決定') {
  $('error').textContent = ''
  $('dialogBody').replaceChildren(el('h2', '', name), ...children)
  $('ok').hidden = !action
  $('ok').textContent = label
  $('ok').disabled = false
  $('form').onsubmit = async (e) => {
    e.preventDefault()
    if (!action) return
    $('ok').disabled = true
    try {
      if ((await action()) !== false) $('modal').close()
    } catch (e) {
      fail(e)
    } finally {
      $('ok').disabled = false
    }
  }
  if (!$('modal').open) $('modal').showModal()
  $('modal').scrollTop = 0
}
$('cancel').onclick = () => $('modal').close()
function ask(name, value, fn) {
  const n = input(value, () => {})
  n.required = true
  n.maxLength = 60
  modal(name, [n], () => {
    const v = n.value.trim()
    if (!v || ['__proto__', 'constructor', 'prototype'].includes(v)) throw Error('名前を確認してください。')
    return fn(v)
  })
  n.select()
}
const clone = structuredClone
let book,
  idx = 0,
  lang,
  tab = '文章',
  current = 0,
  actor,
  part = 'M',
  maskTool = 'rect',
  pickFocus = false,
  zoom = 1,
  fit = true
let selected = new Set(),
  onlyIssues = false,
  original,
  ticket = 0,
  drag,
  compare = false,
  refresh = 0,
  needsBase = false
const currentPage = () => book.pages[idx],
  lines = () => currentPage()?.scripts[lang] || [],
  currentLine = () => lines()[current]
const ctx = (id) => $(id).getContext('2d')
const hist = [],
  future = []
let version = 0,
  persisted = 0,
  writePromise,
  saver,
  lastKey,
  lastTime,
  suspended = false
function labelSave(s) {
  $('saved').textContent = s
  $('saved').title = s
}
function status() {
  $('undo').disabled = !hist.length
  $('redo').disabled = !future.length
  labelSave(version === persisted ? '保存済み' : '変更あり')
}
function mark() {
  version++
  thumbs.refresh()
  status()
  clearTimeout(saver)
  saver = setTimeout(() => flush().catch(fail), 550)
}
async function flush() {
  clearTimeout(saver)
  if (writePromise) await writePromise
  if (!book || version === persisted) return
  writePromise = (async () => {
    while (persisted !== version) {
      const v = version
      labelSave('保存中…')
      updateBookLayout(book)
      const r = await api('save', book.id, book)
      Object.assign(book, r)
      persisted = v
    }
  })()
  try {
    await writePromise
    status()
  } catch (e) {
    labelSave('保存失敗')
    throw e
  } finally {
    writePromise = null
  }
}
window.onbeforeunload = (e) => {
  if (version !== persisted || activeJob) {
    e.preventDefault()
    e.returnValue = true
  }
}
$('save').onclick = async () => {
  await flush()
  toast('作品を保存しました')
}
function snapshot() {
  return { data: JSON.stringify(book), idx, current, lang, actor }
}
function remember(key = '') {
  if (!key || key !== lastKey || Date.now() - lastTime > 700) {
    hist.push(snapshot())
    if (hist.length > 45) hist.shift()
  }
  future.length = 0
  lastKey = key
  lastTime = Date.now()
}
function undo(from, to) {
  if (!from.length || activeJob) return
  lastKey = null
  to.push(snapshot())
  const snap = from.pop()
  const rev = book.revision
  book = JSON.parse(snap.data)
  book.revision = rev
  ;({ idx, current, lang, actor } = snap)
  selected.clear()
  mark()
  loadPage(idx, true)
}
$('undo').onclick = () => undo(hist, future)
$('redo').onclick = () => undo(future, hist)
function edit(fn, base = false) {
  remember()
  fn()
  mark()
  renderTools()
  renderList()
  schedule(base)
}
function change(obj, key, value, mode = 'text') {
  remember(currentPage()?.id + '-' + lang + actor + current + key)
  obj[key] = value
  mark()
  if (mode === 'reflow') reflow()
  if (mode === 'full') {
    renderTools()
    renderList()
  }
  schedule(mode === 'base' || mode === 'full')
}
function range(name, obj, key, min, max, step = 1, mode) {
  const a = input(obj[key], () => {}, 'range'),
    b = input(obj[key], () => {}, 'number')
  for (const n of [a, b]) {
    Object.assign(n, { min, max, step, value: obj[key] })
    n.oninput = () => {
      if (!n.validity.valid || n.value === '') return
      const v = Number(n.value)
      ;(n === a ? b : a).value = v
      change(obj, key, v, mode)
    }
    n.onchange = () => (n.value = obj[key])
  }
  return el('div', 'field range', name, a, b)
}
function color(name, obj, key, fallback = '#ffffff') {
  const c = input(obj[key] || fallback, (v) => change(obj, key, v, key === 'color' ? 'base' : 'text'), 'color')
  return field(
    name,
    row(
      c,
      btn('既定', () => edit(() => (obj[key] = ''), key === 'color')),
    ),
  )
}
function pick(name, obj, key, choices, base = false) {
  return field(
    name,
    select(choices, obj[key], (v) =>
      edit(() => {
        obj[key] = v
        if (key === 'preset' || obj === currentLine()) reflow()
      }, base),
    ),
  )
}
function designField(target, key, empty, scope) {
  const { label, names } = designs[key]
  const choice = btn('', () => openDesigns(target, key, empty, scope), 'design-choice')
  choice.setAttribute('aria-haspopup', 'dialog')
  choice.setAttribute('aria-label', label + 'を見本から選ぶ')
  choice.title = label + 'を見本から選ぶ'
  choice.append(el('span', 'cut', names[target[key]] || empty), el('span', 'design-icon'))
  if (target === currentLine()) choice.dataset.design = key
  return field(label, choice)
}

function openDesigns(target, key, empty, scope) {
  const { label, names, groups } = designs[key]
  const context = target === currentLine() ? { source: currentPage(), lang } : null
  const changeTo = (value) => designChange(key, value, !!context)
  const applied = context && M.resolved(book, target)
  const selected = (applied?.rule ? applied[key] : target[key]) || ''
  const dialog = $('modal')
  const filters = el('div', 'row wrap design-filters')
  const catalog = el('div', 'design-catalog ' + key)
  const preview = el('canvas')
  preview.width = 540
  preview.height = 440
  const caption = title(''),
    detail = hint('')
  const note = context
    ? (applied.rule ? 'キーワード「' + applied.rule + '」を適用中。' : '') +
      (target.auto ? '選ぶとこの文は手動指定になります。' : 'この文だけ変更します。')
    : 'この設定を使う作品内の文章に反映します。'
  let pending,
    last = null
  function show(value) {
    if (last === value) return
    last = value
    cancelAnimationFrame(pending)
    pending = requestAnimationFrame(() => {
      const current = value === undefined
      const result = designPreview(book, target, current ? {} : changeTo(value), context)
      const { style } = result.item
      const visible = drawDesign(preview, result)
      caption.textContent = current ? '現在の表示' : names[value] || empty
      detail.textContent = !visible
        ? 'この設定では枠と文字が見えません。'
        : style.frame === 'bare'
          ? '文字のみのため輪郭は表示されません。'
          : designs.frame.names[style.frame] + '　／　' + (M.cries[style.outline] || '元の輪郭')
    })
  }
  function option(value, text, cls) {
    const b = btn(
      text,
      () => {
        dialog.close()
        const changes = changeTo(value)
        if (Object.entries(changes).every(([k, v]) => target[k] === v)) return
        edit(() => Object.assign(target, changes))
      },
      cls,
    )
    b.setAttribute('aria-pressed', String(selected === value))
    b.onmouseenter = b.onfocus = () => show(value)
    return b
  }
  const reset = option('', empty, 'design-reset')
  const side = el(
    'div',
    'design-preview',
    el('strong', 'cut', scope),
    hint(
      context && (target.text.trim() || target.link?.trim())
        ? '編集中の文章でプレビュー'
        : '例文でプレビュー',
    ),
    preview,
    caption,
    detail,
    el('div', 'design-note', '選択中　' + (names[selected] || empty), el('br'), note),
    reset,
  )
  const sections = groups.map(([name, description, values]) => {
    const tiles = el('div', 'design-tiles')
    for (const value of values) {
      const tile = option(value, names[value], 'design-tile')
      tile.prepend(el('span', 'design-art'))
      tile.dataset.value = value
      tiles.append(tile)
    }
    const heading = el('div', 'row wrap', title(name), hint(description))
    return el('section', '', heading, tiles)
  })
  catalog.append(...sections)
  function filter(index) {
    sections.forEach((section, i) => (section.hidden = index >= 0 && i !== index))
    Array.from(filters.children).forEach((b, i) => b.setAttribute('aria-pressed', String(index === i - 1)))
    catalog.scrollTop = 0
    show()
  }
  if (key === 'frame') {
    filters.append(
      btn('すべて', () => filter(-1)),
      ...groups.map(([name], i) => btn(name, () => filter(i))),
    )
    filter(-1)
  }
  const help = hint('標準見本にポインターを合わせてプレビュー、クリックで適用します。')
  const body = el('div', 'design-browser', catalog, side)
  modal(label + 'を選ぶ', [...(filters.childElementCount ? [filters] : []), help, body], null)
  const chosen = catalog.querySelector('[aria-pressed="true"]')
  chosen?.scrollIntoView({ block: 'nearest' })
  const stop = watchSamples(catalog, key)
  dialog.addEventListener(
    'close',
    () => {
      stop()
      cancelAnimationFrame(pending)
      filters.remove()
      body.remove()
    },
    { once: true },
  )
  show()
}

// Render only visible samples, one per frame. Closing or filtering cancels
// work for tiles that left the catalog.
function watchSamples(catalog, key) {
  const queue = new Set()
  let task
  function next() {
    task = 0
    if (!queue.size) return
    const tile = queue.values().next().value
    queue.delete(tile)
    tile.firstChild.replaceChildren(designSample(key, tile.dataset.value))
    observer.unobserve(tile)
    if (queue.size) task = requestAnimationFrame(next)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) queue.add(e.target)
        else queue.delete(e.target)
      }
      if (queue.size && !task) task = requestAnimationFrame(next)
    },
    { root: catalog },
  )
  for (const tile of catalog.querySelectorAll('.design-tile')) observer.observe(tile)
  return () => {
    observer.disconnect()
    queue.clear()
    cancelAnimationFrame(task)
  }
}
function refreshHeader() {
  $('projects').textContent = '作品一覧 ▾　' + book.name
  $('projects').title = book.name + '　／　プロジェクト切り替え・新規作成・名前変更'
  options($('lang'), Object.fromEntries([...book.languages.map((l) => [l, l]), ['+', '＋ 言語を追加']]), lang)
  for (const k of ['batch', 'scripts', 'export', 'remove', 'nextOrder', 'prevOrder'])
    $(k).disabled = !currentPage()
  $('back').disabled = idx <= 0
  $('next').disabled = idx >= book.pages.length - 1
}
async function activate(b) {
  if (book) await flush()
  thumbs.reset(true)
  listed = []
  original = null
  ticket++
  idx = 0
  $('pages').scrollTop = 0
  book = b
  version = persisted = 0
  hist.length = future.length = 0
  lang = b.languages[0]
  actor = b.people[0].id
  selected.clear()
  onlyIssues = false
  $('search').value = ''
  $('alerts').classList.remove('selected')
  status()
  localStorage.setItem('lastBook', b.id)
  if (!b.revision) {
    mark()
    await flush()
  }
  for (const f of b.fonts)
    try {
      await font(book, f)
    } catch {
      toast('フォントを読み込めません　' + f.name)
    }
  await loadPage(0)
}
$('projects').onclick = async () => {
  await flush()
  const list = await api('list')
  const buttons = el(
    'div',
    'list',
    ...list.map((b) =>
      btn(
        (b.id === book.id ? '編集中　' : '') +
          b.name +
          '　·　' +
          b.count +
          '枚　·　' +
          new Date(b.updated).toLocaleString(),
        async () => {
          $('modal').close()
          if (b.id === book.id) return
          await job(async () => {
            await flush()
            await activate(await api('load', b.id))
          })
        },
        b.id === book.id ? 'selected' : '',
      ),
    ),
  )
  modal(
    '作品一覧 ・ プロジェクト切り替え',
    [
      hint('CG集ごとに別の作品を作成できます。画像・人物・ルール・配置・演出は作品ごとに保存されます。'),
      buttons,
      row(
        btn('＋ 新しい作品', () => ask('新しい作品', '', (name) => activate(M.project(name))), 'primary'),
        btn('作品名を変更', () =>
          ask('作品名を変更', book.name, (name) => {
            edit(() => (book.name = name))
            refreshHeader()
          }),
        ),
      ),
      hint('画像・フォントと編集データは projects 内の作品別フォルダに保存されます。'),
      hint('編集中の作品ID　' + book.id),
    ],
    null,
  )
}
$('lang').onchange = () => {
  const next = $('lang').value
  if (next === '+') {
    refreshHeader()
    ask('現在の文章を複製して言語を追加', 'English', (name) => {
      if (book.languages.includes(name) || name === '+') throw Error('この言語名は使用済みです。')
      edit(() => {
        for (const p of book.pages) {
          p.scripts[name] = clone(p.scripts[lang] || [])
          for (const l of p.scripts[name]) l.vertical = false
        }
        book.languages.push(name)
        lang = name
        refreshHeader()
      })
    })
  } else {
    lang = next
    current = 0
    renderTools()
    renderList()
    schedule()
  }
}
function issues(p) {
  return inspect(book, p, lang).notes
}
function visible() {
  const q = $('search').value.toLowerCase()
  return book.pages.filter(
    (p) => p.name.toLowerCase().includes(q) && (!onlyIssues || issues(p).length || !p.scripts[lang]?.length),
  )
}
let finishedThumbs = localStorage.getItem('thumbMode') !== 'raw'
const thumbs = createThumbnails($('pages'), (p) => ({
  book,
  lang,
  finished: finishedThumbs,
  original: p === currentPage() ? original : null,
}))
function thumbMode(finished) {
  finishedThumbs = finished
  localStorage.setItem('thumbMode', finished ? 'finished' : 'raw')
  $('rawThumbs').setAttribute('aria-pressed', String(!finished))
  $('editedThumbs').setAttribute('aria-pressed', String(finished))
  thumbs.switchMode()
}
$('rawThumbs').onclick = () => thumbMode(false)
$('editedThumbs').onclick = () => thumbMode(true)
thumbMode(finishedThumbs)
$('largeThumbs').checked = localStorage.getItem('thumbSize') === 'large'
$('largeThumbs').onchange = () => {
  const large = $('largeThumbs').checked
  localStorage.setItem('thumbSize', large ? 'large' : 'small')
  $('pages').classList.toggle('large', large)
  $('pages').querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
}
$('largeThumbs').onchange()
let listed = [],
  listedLang
function countSelection(matched = visible()) {
  $('checked').textContent = selected.size + '枚選択'
  $('all').checked = matched.length > 0 && matched.every((p) => selected.has(p.id))
}
function renderList(scroll = false) {
  refreshHeader()
  const matches = visible()
  countSelection(matches)
  const pages = $('pages'),
    top = pages.scrollTop
  $('amount').textContent = book.pages.length + '枚'
  const order = new Map(book.pages.map((p, index) => [p, index]))
  const info = (p, n) => String(n + 1).padStart(3, '0') + '　' + (p.scripts[lang]?.length || 0) + '文'
  if (
    listed.length === matches.length &&
    listed.length &&
    listed.every((entry, i) => entry.p === matches[i] && entry.n === order.get(entry.p))
  ) {
    for (const { p, n, chk, a, caption } of listed) {
      chk.checked = selected.has(p.id)
      a.classList.toggle('selected', n === idx)
      const text = info(p, n)
      if (caption.textContent !== text) caption.textContent = text
    }
    if (listedLang !== lang) thumbs.switchMode()
    listedLang = lang
    if (scroll) pages.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
    return
  }
  thumbs.reset()
  listedLang = lang
  listed = []
  const list = matches.map((p) => {
    const n = order.get(p),
      img = el('div', 'page-thumb'),
      caption = hint(info(p, n))
    thumbs.watch(img, p)
    const chk = el('input')
    chk.type = 'checkbox'
    chk.checked = selected.has(p.id)
    chk.onclick = (e) => e.stopPropagation()
    chk.onchange = () => {
      chk.checked ? selected.add(p.id) : selected.delete(p.id)
      countSelection()
    }
    const a = el(
      'div',
      'page' + (n === idx ? ' selected' : ''),
      chk,
      img,
      el('div', '', el('strong', '', p.name.split('/').at(-1)), caption),
    )
    a.title = p.name + '　ドラッグして画像順を変更'
    a.onclick = () => loadPage(n)
    img.draggable = false
    a.draggable = true
    const dragType = 'application/x-lettering-page'
    a.ondragstart = (e) => {
      e.dataTransfer.setData(dragType, p.id)
      e.dataTransfer.effectAllowed = 'move'
    }
    a.ondragover = (e) => {
      if (!e.dataTransfer.types.includes(dragType)) return
      e.preventDefault()
      a.classList.toggle('after', e.clientY > a.getBoundingClientRect().top + a.offsetHeight / 2)
      a.classList.add('landing')
    }
    a.ondragleave = () => a.classList.remove('landing')
    a.ondrop = (e) => {
      const from = book.pages.findIndex((x) => x.id === e.dataTransfer.getData(dragType))
      if (from < 0) return
      e.preventDefault()
      e.stopPropagation()
      a.classList.remove('landing')
      const to = n + Number(a.classList.contains('after')) - Number(from < n)
      if (from === to) return
      const active = currentPage()
      edit(() => {
        book.pages.splice(to, 0, ...book.pages.splice(from, 1))
        idx = book.pages.indexOf(active)
      })
      $('size').textContent = idx + 1 + ' / ' + book.pages.length + '　' + active.w + ' × ' + active.h
    }
    listed.push({ p, n, chk, a, caption })
    return a
  })
  pages.replaceChildren(...list)
  pages.scrollTop = top
  if (scroll) pages.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
}
$('search').oninput = () => renderList()
$('all').onchange = () => {
  for (const p of visible()) $('all').checked ? selected.add(p.id) : selected.delete(p.id)
  renderList()
}
$('alerts').onclick = () => {
  onlyIssues = !onlyIssues
  $('alerts').classList.toggle('selected', onlyIssues)
  renderList()
}
async function loadPage(n, retain = false) {
  ticket++
  const id = ticket
  idx = M.clamp(n, 0, Math.max(0, book.pages.length - 1))
  const p = currentPage()
  if (!retain) {
    current = 0
    fit = true
    actor = p?.main || Object.keys(p?.actors || {})[0] || book.people[0].id
  }
  drag = null
  pickFocus = false
  part = captureOrder()[0]
  original = null
  lastKey = null
  $('paper').hidden = true
  $('empty').hidden = !!p
  $('warnings').textContent = ''
  $('pageName').textContent = p ? p.name : 'キャンバス'
  $('pageName').title = p?.name || ''
  $('size').textContent = p ? idx + 1 + ' / ' + book.pages.length + '　' + p.w + ' × ' + p.h : '画像未選択'
  renderList(true)
  renderTools()
  if (!p) return
  const img = await image(src(book, p))
  if (id !== ticket) return
  original = img
  for (const key of ['base', 'letters']) {
    const c = $(key)
    c.width = p.w
    c.height = p.h
  }
  $('paper').hidden = false
  resize()
  schedule(true)
}
for (const [id, dir] of [
  ['back', -1],
  ['next', 1],
])
  $(id).onclick = () => loadPage(idx + dir)
for (const [id, dir] of [
  ['prevOrder', -1],
  ['nextOrder', 1],
])
  $(id).onclick = () => {
    const to = idx + dir
    if (!book.pages[to]) return
    remember()
    book.pages.splice(to, 0, ...book.pages.splice(idx, 1))
    mark()
    loadPage(to)
  }
$('remove').onclick = () =>
  modal(
    '現在の画像を作品から外しますか？',
    [el('p', '', currentPage().name), hint('原画像と管理フォルダのファイルは残ります。')],
    () => {
      remember()
      selected.delete(currentPage().id)
      book.pages.splice(idx, 1)
      mark()
      loadPage(idx)
    },
    '外す',
  )

const supported = '.png,.jpg,.jpeg,.webp,.avif,.bmp,.otf,.ttf,.woff,.woff2'
function fileDialog(folder = false, fonts = false) {
  const node = $(folder ? 'dirs' : 'files')
  node.value = ''
  node.accept = fonts ? '.ttf,.otf,.woff,.woff2' : supported
  node.onchange = () =>
    ingest(
      [...node.files].filter((f) => !folder || $('deep').checked || f.webkitRelativePath.split('/').length === 2),
      fonts,
    )
  node.click()
}
$('add').onclick = $('pick').onclick = () => fileDialog()
$('folder').onclick = () => fileDialog(true)
window.ondragover = (e) => {
  if (!e.dataTransfer.types.includes('Files')) return
  e.preventDefault()
  if (!activeJob && !$('modal').open) $('drop').hidden = false
}
window.ondragleave = (e) => {
  if (!e.relatedTarget) $('drop').hidden = true
}
window.ondrop = async (e) => {
  e.preventDefault()
  $('drop').hidden = true
  if (!activeJob && !$('modal').open) await ingest(await dropped(e.dataTransfer, $('deep').checked))
}
async function ingest(files, fontsOnly = false, demo = false) {
  return job(async () => {
    const path = (f) => f.relative || f.webkitRelativePath || f.name
    files = files
      .filter((f) => supported.split(',').some((e) => f.name.toLowerCase().endsWith(e)))
      .sort((a, b) => path(a).localeCompare(path(b), 'ja', { numeric: true }))
    if (!files.length) throw Error('対応する画像・フォントがありません。')
    const added = [],
      fonts = [],
      errors = []
    for (const [i, f] of files.entries()) {
      busy('読み込み ' + (i + 1) + ' / ' + files.length + '　' + f.name)
      try {
        const ext = f.name.split('.').pop().toLowerCase()
        const typeFont = ['otf', 'ttf', 'woff', 'woff2'].includes(ext)
        if (fontsOnly && !typeFont) continue
        const { key } = await api('import', book.id, f, { ext })
        if (typeFont) {
          if ([...book.fonts, ...fonts].some((d) => d.key === key)) continue
          const d = { name: f.name, key }
          await font(book, d)
          fonts.push(d)
        } else {
          const img = await image(src(book, { key }))
          const p = M.page(path(f), key, img.naturalWidth, img.naturalHeight)
          if (demo) {
            const a = book.people[0].id
            p.main = a
            p.actors[a] = { M: { x: 0.5, y: 0.34 }, B: { x: 0.5, y: 0.55 }, V: { x: 0.5, y: 0.79 } }
            p.scripts[lang] = [
              { ...M.line(a), frame: 'cloud', text: '今日はどこへ\n行こうかな？', x: 0.73, y: 0.3 },
              { ...M.line(a, 'thought'), frame: 'puff', text: 'いい天気…', x: 0.26, y: 0.58 },
            ]
          }
          added.push(p)
        }
      } catch (e) {
        errors.push(f.name + '　' + e.message)
      }
    }
    if (added.length || fonts.length) {
      const start = book.pages.length
      remember()
      book.pages.push(...added)
      book.fonts.push(...fonts)
      mark()
      await flush()
      if (added.length) {
        $('search').value = ''
        onlyIssues = false
        $('alerts').classList.remove('selected')
        await loadPage(start)
      } else {
        renderTools()
        schedule()
      }
    }
    if (errors.length) modal('読み込めなかったファイル', [el('p', '', errors.join('\n'))], null)
    else toast('画像 ' + added.length + '枚 ・ フォント ' + fonts.length + '件を追加')
  })
}
$('sample').onclick = async () => {
  const c = el('canvas')
  c.width = 1440
  c.height = 1080
  const t = c.getContext('2d'),
    sky = t.createLinearGradient(0, 0, 0, 1000)
  sky.addColorStop(0, '#769fc9')
  sky.addColorStop(0.58, '#f5cdb9')
  sky.addColorStop(1, '#f9dbab')
  t.fillStyle = sky
  t.fillRect(0, 0, c.width, c.height)
  function circle(x, y, r, color) {
    t.fillStyle = color
    t.beginPath()
    t.arc(x, y, r, 0, Math.PI * 2)
    t.fill()
  }
  circle(361, 275, 93, '#ffedbc')
  for (const [i, color] of ['#bca0aa', '#8e829d', '#516483', '#29435e'].entries()) {
    t.fillStyle = color
    t.beginPath()
    t.moveTo(0, 1080)
    for (let x = 0; x <= 1440; x += 9)
      t.lineTo(x, 515 + i * 136 + 100 * Math.sin(x / 276 + i * 3) + 34 * Math.cos(x / 100 + i))
    t.lineTo(1440, 1080)
    t.fill()
  }
  circle(720, 360, 115, '#25334b')
  t.fillStyle = '#263751'
  t.beginPath()
  t.moveTo(500, 1080)
  t.quadraticCurveTo(520, 415, 720, 427)
  t.quadraticCurveTo(925, 410, 940, 1080)
  t.fill()
  t.fillStyle = '#d27b75'
  t.fillRect(620, 446, 200, 54)
  t.fill(new Path2D('M650 454 Q510 504 400 401 Q482 532 665 488Z'))
  await ingest([new File([await toPNG(c)], '練習用.png')], false, true)
}
function subset() {
  const checked = book.pages.filter((p) => selected.has(p.id))
  const list = {
    page: '現在の画像',
    ...(checked.length ? { selected: 'チェックした画像（' + checked.length + '枚）' } : {}),
    all: '作品全体（' + book.pages.length + '枚）',
  }
  const node = select(list, checked.length ? 'selected' : 'all', () => {})
  return {
    node,
    read: () => (node.value === 'page' ? [currentPage()] : node.value === 'all' ? book.pages : checked),
  }
}
function fontChoices(def) {
  return {
    '': def,
    'sans-serif': 'ゴシック',
    serif: '明朝',
    monospace: '等幅',
    ...Object.fromEntries(book.fonts.map((f) => [f.key, f.name])),
  }
}
function copyFrom(src, dest, keys) {
  for (const key of keys) {
    if (key === 'scripts') {
      if (dest !== src) dest.scripts[lang] = clone(src.scripts[lang] || []).map((l) => ({ ...l, id: M.uid() }))
    } else if (key === 'actors') {
      dest.actors = clone(src.actors)
      dest.main = src.main
    } else if (key === 'masks') {
      dest.masks = clone(src.masks)
      dest.mosaic = clone(src.mosaic)
    } else {
      dest[key] = clone(src[key])
      if (key === 'fx') dest.seed = src.seed
    }
  }
}
function batch(previous = false) {
  const source = book.pages[idx - (previous ? 1 : 0)],
    range = subset(),
    keys = new Set(previous ? ['actors'] : [])
  const group = box(
    title(previous ? '前の画像からコピー' : '現在の画像からコピー'),
    hint(source.name + '　選んだ項目を上書きします。'),
  )
  for (const [k, t] of Object.entries({
    actors: '人物と部位',
    scripts: '文章・吹き出し・位置（現在の言語）',
    layout: '配置条件',
    fx: '演出',
    masks: 'モザイク設定と範囲',
  }))
    group.append(check(t, keys.has(k), (v) => (v ? keys.add(k) : keys.delete(k))))
  const face = select(fontChoices('変更しない'), '', () => {})
  const size = input('', () => {}, 'number')
  size.min = 10
  size.max = 90
  size.placeholder = '変更しない'
  modal(
    previous ? '差分CGに引き継ぐ' : '一括編集',
    [
      ...(previous ? [] : [field('対象', range.node)]),
      group,
      field('フォント', face),
      field('文字サイズ', size),
      hint('固定していない枠は画像ごとの人物・文章・ルールに合わせて自動配置します。'),
      hint('コピーした文章には新しいIDを割り当てます。翻訳前に行ってください。'),
    ],
    () => {
      const list = previous ? [currentPage()] : range.read()
      edit(() => {
        for (const p of list) {
          copyFrom(source, p, keys)
          for (const l of p.scripts[lang] || []) {
            if (face.value) l.font = face.value
            if (size.value) l.size = +size.value
          }
        }
        actor = currentPage().main || actor
        current = 0
      }, true)
      toast(list.length + '枚を更新しました')
    },
    '反映',
  )
}
$('batch').onclick = () => batch()
$('export').onclick = () => {
  const group = subset(),
    prefix = input('CG_', preview),
    start = input(1, preview, 'number'),
    digits = input(3, preview, 'number')
  Object.assign(start, { min: 0, max: 9999999, required: true })
  Object.assign(digits, { min: 1, max: 8, required: true })
  const what = select(
    { both: '両方を別フォルダに保存', on: '完成版のみ', off: '吹き出しなしのみ' },
    'both',
    preview,
  )
  const msg = el('p'),
    issuesBox = el('div', 'stack')
  function preview() {
    try {
      const n = group.read().length
      msg.textContent =
        M.filename(prefix.value, +start.value, +digits.value, 0) +
        ' 〜 ' +
        M.filename(prefix.value, +start.value, +digits.value, n - 1) +
        '　計 ' +
        n * (what.value === 'both' ? 2 : 1) +
        '枚'
    } catch (e) {
      msg.textContent = e.message
    }
  }
  group.node.onchange = () => {
    preview()
    issuesBox.replaceChildren()
  }
  const inspectBtn = btn('対象画像の要確認箇所を調べる', () => {
    const out = group.read().flatMap((p) => {
      const a = issues(p)
      if (!p.scripts[lang]?.length) a.push('文章なし')
      return a.length
        ? [
            btn(p.name + '　' + a.join(' / '), () => {
              $('modal').close()
              loadPage(book.pages.indexOf(p))
            }),
          ]
        : []
    })
    issuesBox.replaceChildren(hint(out.length + '枚に確認事項があります'), el('div', 'list', ...out))
  })
  preview()
  modal(
    '連番 PNG 書き出し',
    [
      field('対象', group.node),
      field('出力内容', what),
      field('接頭辞', prefix),
      row(field('開始番号', start), field('桁数', digits)),
      msg,
      hint(
        '現在の言語で原寸出力します。「吹き出しなし」ではナレーションを含むすべての文字入れを外し、演出とモザイクは残します。プレビューの表示切替は影響しません。',
      ),
      inspectBtn,
      issuesBox,
    ],
    async () => {
      const list = group.read(),
        variants = what.value === 'both' ? [true, false] : [what.value === 'on']
      const names = list.map((_, i) => M.filename(prefix.value, +start.value, +digits.value, i))
      $('modal').close()
      await job(async () => {
        await flush()
        const { run, folder } = await api('batch', book.id, {})
        for (const [i, p] of list.entries()) {
          busy('PNG 書き出し ' + (i + 1) + ' / ' + list.length + '　' + names[i])
          const img = await image(src(book, p)),
            base = el('canvas')
          base.width = p.w
          base.height = p.h
          drawBase(base.getContext('2d'), img, p)
          for (const withText of variants) {
            const canvas = compose(base, book, p, lang, withText)
            const blob = await toPNG(canvas)
            await api('output', book.id, blob, {
              run,
              variant: withText ? '完成版' : '吹き出しなし',
              name: names[i],
            })
            canvas.width = 1
          }
          base.width = 1
        }
        modal(
          '書き出しました',
          [
            hint(msg.textContent),
            el('p', '', folder),
            btn('保存先をコピー', async () => {
              await navigator.clipboard.writeText(folder)
              toast('コピーしました')
            }),
          ],
          null,
        )
      })
      return false
    },
    '書き出す',
  )
}

const tabNames = ['文章', '人物', '配置', '演出', 'モザイク']
function reflow() {
  const p = currentPage()
  if (p) inspect(book, p, lang, true)
}
function autoButton() {
  return btn('自動配置', () => edit(reflow), 'primary')
}
function pasteLines() {
  const p = currentPage(),
    fieldText = el('textarea'),
    count = hint('0件')
  const kind = select(M.kinds, 'speech', () => {})
  const who = select({ '': '話者なし', ...charOptions() }, actor, () => {})
  fieldText.placeholder = 'ここに文章を貼り付け'
  fieldText.rows = 9
  fieldText.oninput = () => (count.textContent = M.paragraphs(fieldText.value).length + '件を追加')
  modal(
    'まとめて入力',
    [
      hint('1行ずつ別の吹き出しにします。空行は飛ばします。枠内の改行には半角の \\n を使えます。'),
      row(who, kind),
      fieldText,
      count,
    ],
    () => {
      const entries = M.paragraphs(fieldText.value)
      if (!entries.length) throw Error('文章を入力してください。')
      edit(() => {
        const speaker = kind.value === 'caption' ? '' : who.value
        if (speaker) {
          actor = speaker
          p.actors[speaker] ??= {}
          p.main ||= speaker
        }
        const script = (p.scripts[lang] ??= [])
        current = script.length
        for (const text of entries)
          script.push({ ...M.line(speaker, kind.value, lang === '日本語' && kind.value !== 'caption'), text })
        reflow()
      })
    },
    '末尾に追加して配置',
  )
  fieldText.focus()
}
function addLine(kind) {
  const p = currentPage()
  edit(() => {
    const script = (p.scripts[lang] ??= [])
    const l = M.line(kind === 'caption' ? '' : actor, kind, lang === '日本語' && kind !== 'caption')
    if (l.actor) {
      p.actors[l.actor] ??= {}
      p.main ||= l.actor
    }
    script.push(l)
    current = script.length - 1
    reflow()
  })
  $('bodyText')?.focus()
}
function selectTab(t) {
  tab = t
  pickFocus = false
  drag = null
  renderTools(true)
  schedule()
}
function charOptions() {
  return Object.fromEntries(book.people.map((a) => [a.id, a.name]))
}
function personSelect() {
  return select(charOptions(), actor, (id) => {
    actor = id
    part = captureOrder()[0]
    renderTools()
    schedule()
  })
}
function renderTools(reset = false) {
  const controls = $('controls'),
    p = currentPage(),
    scroll = controls.scrollTop
  $('tabs').replaceChildren(...tabNames.map((t) => btn(t, () => selectTab(t), t === tab ? 'selected' : '')))
  controls.replaceChildren()
  if (!p) {
    controls.append(
      title('はじめに'),
      box(
        title('01　画像を追加'),
        hint('画像・フォントをまとめてドロップ。フォルダ内の画像はファイル名の自然順で並びます。'),
      ),
      box(title('02　文章を入力'), hint('台詞・思考・ナレーションを選び、吹き出しを直接ドラッグして調整します。')),
      box(title('03　連番で書き出し'), hint('完成版と吹き出しなし版の両方を、同じ番号で保存できます。')),
    )
    return
  }
  if (!book.people.some((a) => a.id === actor)) actor = book.people[0].id
  if (idx > 0) controls.append(btn('← 前の画像から設定をコピー', () => batch(true)))
  if (tab === '文章') textTools(controls, p)
  if (tab === '人物') actorTools(controls, p)
  if (tab === '配置') layoutTools(controls, p)
  if (tab === '演出') effectTools(controls, p)
  if (tab === 'モザイク') maskTools(controls, p)
  controls.scrollTop = reset ? 0 : scroll
}
function textTools(root, p) {
  const list = lines()
  current = M.clamp(current, 0, Math.max(0, list.length - 1))
  const l = currentLine()
  root.append(
    row(title('文章　' + list.length), push(), btn('まとめて入力', pasteLines), autoButton()),
    row(
      ...Object.entries(M.kinds)
        .filter(([id]) => id !== 'cry')
        .map(([id, name]) => btn('＋ ' + name, () => addLine(id))),
    ),
  )
  if (list.length) {
    const entries = el('div', 'list')
    list.forEach((o, index) => {
      const b = btn(
        '',
        () => {
          current = index
          renderTools()
          schedule()
        },
        index === current ? 'selected' : '',
      )
      const name = o.kind === 'caption' ? 'ナレーション' : charOptions()[o.actor] || '話者なし'
      b.textContent =
        index + 1 + '  ' + (o.fixed ? '◆ ' : '') + (o.hidden ? '非表示 ' : '') + name + '　' + (o.text || '未入力')
      b.dataset.index = index
      entries.append(b)
    })
    root.append(entries)
  } else root.append(hint('「＋ 台詞」で始められます。人物の部位は後から設定しても構いません。'))
  if (l) {
    const speaker = select({ '': '話者なし', ...charOptions() }, l.actor, (v) =>
      edit(() => {
        l.actor = v
        if (v) {
          actor = v
          p.actors[v] ??= {}
          p.main ||= v
        }
      }),
    )
    const body = el('textarea')
    body.id = 'bodyText'
    body.value = l.text
    body.placeholder = '本文を入力　Enter で改行'
    const second = el('textarea')
    second.value = l.link
    second.placeholder = '連結する文章を入力。空欄で連結を解除'
    const update = (field, key) => {
      field.oninput = () => {
        change(l, key, field.value, 'reflow')
        if (key === 'text') {
          const b = root.querySelector('[data-index="' + current + '"]')
          b.textContent = current + 1 + '  ' + (charOptions()[l.actor] || M.kinds[l.kind]) + '　' + field.value
        }
      }
    }
    update(body, 'text')
    update(second, 'link')
    function reorder(delta) {
      if (!list[current + delta]) return
      edit(() => {
        list.splice(current + delta, 0, ...list.splice(current, 1))
        current += delta
        reflow()
      })
    }
    const block = box(
      row(
        speaker,
        select(M.kinds, l.kind, (v) =>
          edit(() => {
            l.kind = v
            l.auto = false
            reflow()
          }),
        ),
      ),
      body,
      row(
        check('縦書き', l.vertical, (v) =>
          edit(() => {
            l.vertical = v
            reflow()
          }),
        ),
        check('位置固定', l.fixed, (v) => edit(() => (l.fixed = v))),
        check('表示', !l.hidden, (v) => edit(() => (l.hidden = !v))),
      ),
      row(
        btn('↑', () => reorder(-1)),
        btn('↓', () => reorder(1)),
        btn('複製', () =>
          edit(() => {
            list.splice(++current, 0, { ...l, fixed: false, id: M.uid() })
            reflow()
          }),
        ),
        btn('削除', () => edit(() => list.splice(current, 1))),
        push(),
        btn('連結欄を開閉', () => {
          second.hidden = !second.hidden
          if (!second.hidden) second.focus()
        }),
      ),
    )
    second.hidden = !l.link
    block.append(second)
    root.append(block)
    const desc = el('small')
    desc.id = 'matched'
    root.append(desc)
    if (book.useRules) root.append(check('この文にキーワード判定を使う', l.auto, (v) => edit(() => (l.auto = v))))
    const scope = (current + 1) + '文目　' + (charOptions()[l.actor] || M.kinds[l.kind])
    const panel = box(
      title('デザイン'),
      designField(l, 'frame', '既定', scope),
      designField(l, 'outline', '元の輪郭', scope),
      range('文字サイズ', l, 'size', 10, 90, 1, 'reflow'),
      check('折り返し文字数を指定', M.hasWrapLimit(l), (v) =>
        edit(() => {
          l.manualWrap = v
          reflow()
        }),
      ),
      M.hasWrapLimit(l)
        ? range('全角文字の目安', l, 'wrap', 3, 120, 1, 'reflow')
        : hint('入力した改行を優先し、画像の配置範囲に収まらない行だけ折り返します。'),
      pick('フォント', l, 'font', fontChoices('人物の設定')),
    )
    root.append(panel)
    const style = M.resolved(book, l)
    root.append(
      fold(
        '文字色・背景色・透明度',
        color('文字', l, 'ink', style.ink || '#322734'),
        color('背景', l, 'fill', style.fill),
        color('枠線', l, 'edge', '#352e40'),
        range('枠の不透明度', l, 'alpha', 0, 100),
        range('文字の不透明度', l, 'textAlpha', 0, 100),
        ...(!M.fancy[style.frame] ? [range('線幅', l, 'stroke', 0, 10, 0.5)] : []),
      ),
    )
    root.append(
      fold(
        '形状・しっぽ',
        hint('画像上の緑の点で幅と高さ、橙の点でしっぽを調整。手動方向にすると口元追従を解除します。'),
        pick('しっぽ', l, 'tail', { auto: '口元に自動追従', none: 'なし', left: '左', right: '右' }),
        range('長さ', l, 'length', 12, 60),
        range('先端の高さ', l, 'tip', -38, 38),
        range('曲がり', l, 'curve', -7, 7),
        range('横の余白', l, 'width', -12, 24),
        range('縦の余白', l, 'height', -10, 21),
        range('文字位置 X', l, 'offsetX', -18, 18),
        range('文字位置 Y', l, 'offsetY', -12, 12),
        range('波・角の数', l, 'spikes', 8, 22),
        range('張り出し', l, 'swell', 3, 22),
        hint('波や角の調整は対応する枠のみ有効です。'),
        btn('輪郭と意匠を再抽選', () => edit(() => l.seed++)),
      ),
    )
  }
  const rules = fold(
    'キーワードで自動選択',
    check('作品全体で有効にする', book.useRules, (v) => edit(() => (book.useRules = v))),
    hint(
      '本文・連結文に含まれる語を上から判定し、最初の一致を採用。「|」区切りでいずれかに一致。枠を手動選択した文は自動判定を外します。',
    ),
  )
  const content = rules.querySelector('.content')
  book.rules.forEach((r, i) => {
    const test = input(r.match, (v) => change(r, 'match', v))
    test.placeholder = 'キーワード'
    content.append(
      box(
        row(
          test,
          btn('↑', () => {
            if (i) edit(() => book.rules.splice(i - 1, 0, ...book.rules.splice(i, 1)))
          }),
          btn('削除', () => edit(() => book.rules.splice(i, 1))),
        ),
        field(
          '種類',
          select({ '': '変更しない', ...M.kinds }, r.kind, (v) => edit(() => (r.kind = v))),
        ),
        designField(r, 'frame', '変更しない', 'キーワード条件 ' + (i + 1)),
        designField(r, 'outline', '変更しない', 'キーワード条件 ' + (i + 1)),
      ),
    )
  })
  content.append(
    btn('＋ 条件を追加', () => edit(() => book.rules.push({ match: '', kind: '', frame: '', outline: '' }))),
  )
  root.append(
    rules,
    btn('フォントを追加', () => fileDialog(false, true)),
  )
}
function captureOrder() {
  const all = book.partOrder || M.partNames
  return book.singleB ? all.filter((id) => id !== 'B2') : all
}
function actorTools(root, p) {
  const a = book.people.find((c) => c.id === actor),
    parts = p.actors[actor]
  const name = input(a.name, (v) => change(a, 'name', v))
  name.onchange = () => renderTools()
  root.append(
    row(
      personSelect(),
      btn('＋ 人物', () =>
        ask('人物を追加', '', (name) => {
          edit(() => {
            const a = M.person(name, book.people.length)
            book.people.push(a)
            actor = a.id
            p.actors[actor] = {}
            p.main ||= actor
          })
        }),
      ),
    ),
    field('人物名', name),
    check('この画像に登場する', !!parts, (v) =>
      edit(() => {
        if (v) {
          p.actors[actor] = {}
          p.main ||= actor
        } else {
          delete p.actors[actor]
          if (p.main === actor) p.main = Object.keys(p.actors)[0] || ''
        }
      }, true),
    ),
  )
  if (parts) {
    const auto = M.automaticParts(book)
    const nextPart = M.nextPart(book, parts)
    const guide = box(
      title('部位を指定'),
      check('上下の位置で自動判定（作品共通）', auto, (v) =>
        edit(() => {
          book.autoParts = v
          part = M.nextPart(book, parts) || 'M'
        }),
      ),
      hint(
        auto
          ? '順不同でクリック。3点なら上から M・B1・V、4点なら M・B1・B2・V です。点はドラッグで移動できます。'
          : '部位を選び、画像をクリック。↑↓ で次に指定する順序を変更できます。',
      ),
    )
    const order = book.partOrder || M.partNames
    guide.append(
      check('Bを1点だけ指定する（作品共通）', !!book.singleB, (v) =>
        edit(() => {
          book.singleB = v
          if (v && part === 'B2') part = captureOrder().find((k) => !parts[k]) || captureOrder()[0]
        }),
      ),
      ...(auto
        ? [
            btn('今ある点を上下順で再判定', () =>
              edit(() => {
                p.actors[actor] = M.sortParts(parts)
              }, true),
            ),
          ]
        : []),
    )
    for (const [i, id] of order.entries()) {
      const shift = (delta) => {
        if (order[i + delta])
          edit(() => {
            const next = [...order]
            next.splice(i + delta, 0, ...next.splice(i, 1))
            book.partOrder = next
            part = captureOrder().find((k) => !parts[k]) || captureOrder()[0]
          })
      }
      const pos = parts[id]
      guide.append(
        row(
          auto
            ? el('strong', nextPart === id ? 'part-next' : '', M.partLabel(id))
            : btn(
                M.partLabel(id),
                () => {
                  part = id
                  renderTools()
                  schedule()
                },
                part === id ? 'selected' : '',
              ),
          hint(pos ? Math.round(pos.x * p.w) + ' , ' + Math.round(pos.y * p.h) : id === 'B2' ? '任意' : '未指定'),
          push(),
          ...(auto ? [] : [btn('↑', () => shift(-1)), btn('↓', () => shift(1))]),
          btn('消す', () =>
            edit(() => {
              delete parts[id]
              part = id
            }, true),
          ),
        ),
      )
    }
    guide.append(
      btn(p.main === actor ? '✓ 演出の主役' : '演出の主役にする', () =>
        edit(() => {
          p.main = actor
          p.fx.focus = null
        }, true),
      ),
    )
    root.append(guide)
  }
  root.append(
    box(
      title('この人物の既定値 ／ 全画像共通'),
      designField(a, 'frame', '種類に合わせる', a.name + 'の既定値'),
      color('背景', a, 'fill'),
      color('文字', a, 'ink', '#282332'),
      pick('フォント', a, 'font', fontChoices('標準')),
      row(
        btn('ファイルから', () => fileDialog(false, true)),
        btn('フォルダから', () => fileDialog(true, true)),
      ),
    ),
  )
}
function layoutTools(root, p) {
  const s = p.layout
  root.append(
    row(title('自動配置'), push(), autoButton()),
    hint(
      '部位・文章・ルールの変更に合わせて自動配置します。手で動かした枠は「位置固定」を外すまでその場所に残ります。',
    ),
    pick('探索順', s, 'preset', M.presets),
    check('右上から左下へ読む', s.rtl, (v) =>
      edit(() => {
        s.rtl = v
        reflow()
      }),
    ),
    ...['left', 'right', 'top', 'bottom'].map((k, i) =>
      range(['左余白 %', '右余白 %', '上余白 %', '下余白 %'][i], s, k, 0, 45, 1, 'reflow'),
    ),
    range('枠の間隔', s, 'avoid', 0, 80, 1, 'reflow'),
    check('人物の範囲を避ける', s.guard, (v) =>
      edit(() => {
        s.guard = v
        reflow()
      }),
    ),
    check('身体を上下に分割', s.split, (v) =>
      edit(() => {
        s.split = v
        reflow()
      }),
    ),
    range('顔の半径 %', s, 'face', 0, 30, 1, 'reflow'),
    range('身体の範囲 %', s, 'body', 0, 180, 1, 'reflow'),
    range('口元追従 %', s, 'follow', 0, 100),
    btn('位置固定をすべて解除', () => edit(() => lines().forEach((l) => (l.fixed = false)))),
    btn('この配置条件を保存', () =>
      ask('プリセット名', '', (name) => {
        edit(() => book.templates.push({ name, layout: clone(s) }))
      }),
    ),
  )
  for (const t of book.templates)
    root.append(
      row(
        btn(
          t.name,
          () =>
            edit(() => {
              p.layout = clone(t.layout)
              reflow()
            }),
          'cut',
        ),
        push(),
        btn('削除', () => edit(() => book.templates.splice(book.templates.indexOf(t), 1))),
      ),
    )
}
function effectTools(root, p) {
  const f = p.fx
  root.append(
    title('演出'),
    hint('0で無効。演出の中心は主役の部位か、画像をクリックして指定した点です。'),
    row(
      btn(
        '中心をクリック指定',
        () => {
          pickFocus = true
          renderTools()
          schedule()
        },
        pickFocus ? 'selected' : '',
      ),
      btn('人物に合わせる', () =>
        edit(() => {
          pickFocus = false
          f.focus = null
        }, true),
      ),
    ),
    ...[
      ['blur', '周辺ぼかし', 40],
      ['inner', '中心保護 %', 90],
      ['radial', '集中線', 500],
      ['speed', '動線', 300],
    ].map(([k, n, m]) => range(n, f, k, 0, m, 1, 'base')),
    box(
      range('方向ブラー', f, 'direction', 0, 100, 1, 'base'),
      range('方向 °', f, 'angle', 0, 360, 1, 'base'),
      check('中心から遠いほど強くする', !!f.directionFalloff, (v) => edit(() => (f.directionFalloff = v), true)),
    ),
    box(
      range('色収差', f, 'split', 0, 30, 1, 'base'),
      check('中心から遠いほど強くする', !!f.splitFalloff, (v) => edit(() => (f.splitFalloff = v), true)),
    ),
    hint('距離に応じて強くする場合、周辺ぼかしと同じ「中心保護」の円内には効果がかかりません。'),
    color('線の色', f, 'color', '#211a2c'),
    btn('線を再抽選', () => edit(() => p.seed++, true)),
    btn('演出をリセット', () => edit(() => (p.fx = M.page().fx), true)),
  )
}
function maskTools(root, p) {
  const m = p.mosaic
  root.append(
    title('モザイク'),
    check('モザイクを表示・出力', m.on, (v) => edit(() => (m.on = v), true)),
    check('登場人物全員のVを自動処理', m.auto, (v) => edit(() => (m.auto = v), true)),
    range('V半径 %', m, 'radius', 1, 30, 0.5, 'base'),
    range('追加の余白 %', m, 'grow', 0, 15, 0.25, 'base'),
    range('粒の大きさ %', m, 'pixel', 0.25, 10, 0.05, 'base'),
    hint('各数値は画像の短辺に対する割合です。書き出す前に範囲を確認してください。'),
    row(
      ...Object.entries({ rect: '長方形', pen: '自由囲み' }).map(([k, t]) =>
        btn(
          t,
          () => {
            maskTool = k
            renderTools()
          },
          k === maskTool ? 'selected' : '',
        ),
      ),
    ),
    hint('画像上をドラッグして追加します。'),
  )
  p.masks.forEach((m, i) =>
    root.append(
      row(
        hint(i + 1 + '　' + (m.kind === 'pen' ? '自由囲み' : '長方形')),
        push(),
        btn('削除', () => edit(() => p.masks.splice(i, 1), true)),
      ),
    ),
  )
}

const paper = $('paper'),
  viewport = $('viewport'),
  svg = $('guides')
function resize() {
  if (!original) return
  const p = currentPage(),
    vw = viewport.clientWidth,
    vh = viewport.clientHeight
  if (fit) zoom = Math.min((vw - 44) / p.w, (vh - 44) / p.h)
  const w = p.w * zoom,
    h = p.h * zoom
  Object.assign(paper.style, {
    width: w + 'px',
    height: h + 'px',
    margin: Math.max(20, (vh - h) / 2) + 'px ' + Math.max(20, (vw - w) / 2) + 'px',
  })
  $('zoom').textContent = Math.round(zoom * 100) + '%'
  guides()
}
new ResizeObserver(resize).observe(viewport)
function magnify(scale, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
  if (!original) return
  const p = currentPage(),
    base = paper.getBoundingClientRect(),
    v = viewport.getBoundingClientRect()
  const u = (x + v.left - base.left) / base.width,
    t = (y + v.top - base.top) / base.height
  fit = false
  zoom = M.clamp(scale, 0.01, 8)
  resize()
  viewport.scrollLeft = paper.offsetLeft - viewport.offsetLeft + p.w * zoom * u - x
  viewport.scrollTop = paper.offsetTop - viewport.offsetTop + p.h * zoom * t - y
}
$('fit').onclick = () => {
  fit = true
  resize()
}
$('minus').onclick = () => magnify(zoom / 1.25)
$('plus').onclick = () => magnify(zoom * 1.25)
viewport.onwheel = (e) => {
  if (!original || (!e.ctrlKey && !e.metaKey)) return
  e.preventDefault()
  const v = viewport.getBoundingClientRect()
  magnify(zoom * (e.deltaY > 0 ? 0.9 : 1.1), e.clientX - v.left, e.clientY - v.top)
}
for (const key of ['ld', 'rd']) {
  const node = $(key),
    left = key === 'ld'
  node.onpointerdown = (e) => node.setPointerCapture(e.pointerId)
  node.onpointermove = (e) => {
    if (node.hasPointerCapture(e.pointerId)) {
      const value = left ? e.clientX : innerWidth - e.clientX
      const max = innerWidth - 350 - $(left ? 'inspector' : 'library').clientWidth
      document.documentElement.style.setProperty(
        left ? '--l' : '--r',
        M.clamp(value, left ? 178 : 310, max) + 'px',
      )
    }
  }
}
function schedule(base = false) {
  needsBase ||= base
  if (refresh) return
  refresh = requestAnimationFrame(() => {
    refresh = 0
    if (!original) return
    const p = currentPage()
    if (needsBase) {
      const c = ctx('base')
      if (compare) {
        c.clearRect(0, 0, p.w, p.h)
        c.drawImage(original, 0, 0)
      } else drawBase(c, original, p)
      needsBase = false
    }
    const t = ctx('letters')
    t.clearRect(0, 0, p.w, p.h)
    if ($('show').checked && !compare) drawText(t, book, p, lang)
    $('warnings').textContent = issues(p).join('　')
    if ($('matched') && currentLine()) {
      const r = M.resolved(book, currentLine())
      for (const button of $('controls').querySelectorAll('[data-design]')) {
        const key = button.dataset.design
        const value = r.rule ? r[key] : currentLine()[key]
        const name = designs[key].names[value] || (key === 'frame' ? '既定' : '元の輪郭')
        if (button.firstChild.textContent !== name) button.firstChild.textContent = name
      }
      $('matched').textContent =
        (r.rule ? 'キーワード「' + r.rule + '」 → ' : '') +
        (M.plain[r.frame] || M.fancy[r.frame]) +
        ' ・ ' +
        (M.cries[r.outline] || M.kinds[r.kind])
    }
    guides()
  })
}
$('show').onchange = () => schedule()
$('guide').onchange = guides
function compareOriginal(v) {
  if (compare === v) return
  compare = v
  schedule(true)
}
$('compare').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId)
  compareOriginal(true)
}
$('compare').onlostpointercapture = () => compareOriginal(false)
window.onblur = () => compareOriginal(false)
function guides() {
  svg.replaceChildren()
  if (!original || compare) return
  const p = currentPage(),
    { W, H } = M.units(p),
    u = W / paper.getBoundingClientRect().width,
    draw = $('guide').checked
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H)
  svg.style.cursor = tab === '人物' || tab === 'モザイク' || pickFocus ? 'crosshair' : 'default'
  function add(tag, attrs, mode, id, text) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    if (mode) {
      n.dataset.mode = mode
      n.dataset.id = id
      n.style.cursor = mode === 'width' ? 'ew-resize' : mode === 'height' ? 'ns-resize' : 'move'
    } else n.style.pointerEvents = 'none'
    if (text) n.textContent = text
    svg.append(n)
    return n
  }
  const mint = '#79ffca',
    orange = '#ffb769',
    blue = '#95bcff'
  const rect = (x, y, w, h, color, mode, id) =>
    add(
      'rect',
      {
        x,
        y,
        width: w,
        height: h,
        fill: 'transparent',
        stroke: color,
        'stroke-dasharray': 5 * u + ' ' + 3 * u,
        'stroke-width': 1.65 * u,
      },
      mode,
      id,
    )
  function dot(x, y, color, mode, id, label) {
    add(
      'circle',
      { cx: x, cy: y, r: u * (label ? 8 : 5.7), fill: color, stroke: '#162031', 'stroke-width': 1.5 * u },
      mode,
      id,
    )
    if (label)
      add(
        'text',
        {
          x: x + 10 * u,
          y: y - 6 * u,
          fill: color,
          'font-size': 14 * u,
          stroke: '#111722',
          'stroke-width': 3 * u,
          'paint-order': 'stroke',
        },
        null,
        null,
        label,
      )
  }
  if (draw && ['配置', '人物'].includes(tab)) {
    const b = M.bounds(p)
    rect(b.x, b.y, b.right - b.x, b.bottom - b.y, mint)
    for (const e of M.protection(p))
      add('ellipse', {
        cx: e.x,
        cy: e.y,
        rx: e.rx,
        ry: e.ry,
        transform: 'rotate(' + (e.angle * 180) / Math.PI + ' ' + e.x + ' ' + e.y + ')',
        stroke: orange,
        'stroke-width': 1.4 * u,
        fill: '#ffad6726',
      })
  }
  if (tab === '人物' && draw)
    for (const [id, a] of Object.entries(p.actors)) {
      const color = book.people.find((c) => c.id === id)?.color || mint
      for (const [key, v] of Object.entries(a))
        dot(v.x * W, v.y * H, color, 'part', id + '|' + key, M.partLabel(key))
    }
  if (tab === '演出' && draw) {
    const f = M.focus(p)
    if (p.fx.blur || p.fx.directionFalloff || p.fx.splitFalloff)
      add('circle', {
        cx: f.x * W,
        cy: f.y * H,
        r: M.effectRadius(Math.min(W, H), p.fx.inner),
        fill: 'none',
        stroke: orange,
        'stroke-width': 1.5 * u,
        'stroke-dasharray': 5 * u + ' ' + 4 * u,
      })
    dot(f.x * W, f.y * H, orange, 'focus', '', p.fx.focus ? '演出中心' : '自動')
  }
  if (tab === 'モザイク' && draw) {
    for (const v of [...p.masks, ...(drag?.mask ? [drag.mask] : [])]) {
      if (v.kind === 'rect') rect(v.x * W, v.y * H, v.w * W, v.h * H, blue)
      else
        add('polygon', {
          points: v.points.map((t) => t.x * W + ',' + t.y * H).join(' '),
          fill: '#76aaee20',
          stroke: blue,
          'stroke-width': u * 1.5,
        })
    }
    if (p.mosaic.auto)
      for (const a of Object.values(p.actors))
        if (a.V)
          add('circle', {
            cx: a.V.x * W,
            cy: a.V.y * H,
            r: ((p.mosaic.radius + p.mosaic.grow) * Math.min(W, H)) / 100,
            stroke: orange,
            'stroke-width': u * 1.5,
            fill: 'none',
          })
  }
  if (!['文章', '配置'].includes(tab) || !$('show').checked) return
  const list = items(book, p, lang)
  list.forEach(({ l, w, h }, i) => {
    if (!l.hidden)
      rect(l.x * W - w / 2, l.y * H - h / 2, w, h, draw && i === current ? mint : 'transparent', 'move', i)
  })
  if (!draw || !list[current] || list[current].l.hidden) return
  const { l, w, h, z, style: s } = list[current],
    x = l.x * W,
    y = l.y * H
  dot(x + w / 2, y, mint, 'width', current)
  dot(x, y + h / 2, mint, 'height', current)
  if (!s.noTail && s.frame !== 'bare') {
    const m = p.actors[l.actor]?.M,
      right = l.tail === 'right' || (l.tail === 'auto' && m?.x > l.x)
    dot(x + (right ? 1 : -1) * (w / 2 + z * l.length), y + z * l.tip, orange, 'tail', current)
  }
}
function coords(e) {
  const b = paper.getBoundingClientRect()
  return { x: M.clamp((e.clientX - b.left) / b.width, 0, 1), y: M.clamp((e.clientY - b.top) / b.height, 0, 1) }
}
svg.onpointerdown = (e) => {
  if (!original || compare || e.button !== 0) return
  const p = currentPage(),
    start = coords(e)
  let { mode, id } = e.target.dataset
  if (!mode && tab === '人物') {
    mode = 'part'
    const key = M.automaticParts(book) ? M.nextPart(book, p.actors[actor]) : part
    if (!key) return toast('点はすべて指定済みです。既存の点をドラッグして調整できます。')
    id = actor + '|' + key
  } else if (!mode && tab === 'モザイク') mode = 'mask'
  else if (!mode && tab === '演出' && pickFocus) mode = 'focus'
  if (!mode) return
  e.preventDefault()
  svg.setPointerCapture(e.pointerId)
  if (['move', 'width', 'height', 'tail'].includes(mode)) {
    current = +id
    renderTools()
  }
  const l = currentLine()
  drag = {
    mode,
    id,
    start,
    l,
    old: l && clone(l),
    changed: false,
    insert: mode === 'part' && !e.target.dataset.mode,
    startParts: mode === 'part' ? p.actors[id.split('|')[0]] || {} : undefined,
  }
  if (mode === 'mask')
    drag.mask = maskTool === 'rect' ? { kind: 'rect', ...start, w: 0, h: 0 } : { kind: 'pen', points: [start] }
  if (mode === 'part' || mode === 'focus') move(e)
  guides()
}
function move(e) {
  if (!drag) return
  const p = currentPage(),
    { W, H } = M.units(p),
    pt = coords(e)
  const { mode, id, start, l, old, mask } = drag
  if (mask) {
    if (mask.kind === 'pen') mask.points.push(pt)
    else
      Object.assign(mask, {
        x: Math.min(start.x, pt.x),
        y: Math.min(start.y, pt.y),
        w: Math.abs(start.x - pt.x),
        h: Math.abs(start.y - pt.y),
      })
    guides()
    return
  }
  if (
    !drag.changed &&
    mode !== 'part' &&
    mode !== 'focus' &&
    Math.hypot((pt.x - start.x) * W, (pt.y - start.y) * H) < 2
  )
    return
  if (!drag.changed) {
    remember()
    drag.changed = true
  }
  if (mode === 'part') {
    const [pid, key] = id.split('|')
    actor = pid
    p.main ||= pid
    p.actors[pid] = M.setPart(drag.startParts, key, pt, M.automaticParts(book))
  } else if (mode === 'focus') p.fx.focus = pt
  else if (mode === 'move') {
    l.x = M.clamp(old.x + pt.x - start.x, 0, 1)
    l.y = M.clamp(old.y + pt.y - start.y, 0, 1)
    l.fixed = true
  } else if (mode === 'width')
    l.width = M.clamp(Math.round(old.width + ((pt.x - start.x) * W * 20) / l.size), -12, 24)
  else if (mode === 'height')
    l.height = M.clamp(Math.round(old.height + ((pt.y - start.y) * H * 20) / l.size), -10, 21)
  else if (mode === 'tail') {
    const item = items(book, p, lang)[current]
    l.tail = pt.x > l.x ? 'right' : 'left'
    l.tip = M.clamp(Math.round(((pt.y - l.y) * H) / item.z), -38, 38)
    l.length = M.clamp(Math.round((Math.abs(pt.x - l.x) * W - item.w / 2) / item.z), 12, 60)
  }
  schedule(mode === 'focus' || mode === 'part')
}
svg.onpointermove = move
svg.onlostpointercapture = () => {
  if (!drag) return
  const { mask, mode, insert, id } = drag,
    p = currentPage()
  if (mask && (mask.kind === 'pen' ? mask.points.length >= 3 : mask.w > 0.001 && mask.h > 0.001)) {
    remember()
    p.masks.push(mask)
    p.mosaic.on = true
    drag.changed = true
  }
  if (insert) {
    const order = captureOrder()
    const last = order.indexOf(id.split('|')[1])
    part = [...order.slice(last + 1), ...order].find((k) => !p.actors[actor][k]) || order[0]
  }
  if (mode === 'focus') pickFocus = false
  if (drag.changed) mark()
  drag = null
  renderTools()
  schedule(true)
}
window.onkeydown = (e) => {
  const k = e.key.toLowerCase()
  if ((e.ctrlKey || e.metaKey) && k === 's') {
    e.preventDefault()
    if (!e.repeat && !activeJob && !$('modal').open) $('save').click()
    return
  }
  if (activeJob || $('modal').open || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.isComposing)
    return
  if (e.ctrlKey || e.metaKey) {
    if (!['z', 'y'].includes(k)) return
    e.preventDefault()
    if (!e.repeat) $(k === 'z' && !e.shiftKey ? 'undo' : 'redo').click()
  } else if (e.code === 'Space') {
    e.preventDefault()
    compareOriginal(true)
  } else if (k === 'arrowleft') $('back').click()
  else if (k === 'arrowright') $('next').click()
}
window.onkeyup = (e) => {
  if (e.code === 'Space') compareOriginal(false)
}
async function start() {
  const list = await api('list')
  const last = list.find((b) => b.id === localStorage.getItem('lastBook')) || list[0]
  await activate(last ? await api('load', last.id) : M.project('無題の作品'))
}

$('scripts').onclick = () => {
  const file = el('input')
  file.type = 'file'
  file.accept = '.json,application/json'
  const source = el('textarea', 'script-input')
  source.spellcheck = false
  source.placeholder = 'JSONファイルを選ぶか、ここに貼り付け'
  let reading = 0
  file.onchange = async () => {
    const f = file.files[0]
    if (!f) return
    const id = ++reading
    source.disabled = true
    source.value = ''
    try {
      const text = await f.text()
      if (id === reading) source.value = text
    } finally {
      if (id === reading) source.disabled = false
    }
  }
  const guide = el('textarea', 'script-guide')
  guide.readOnly = true
  guide.value = writingGuide(book, lang)
  const copy = btn('ルールをコピー', async () => {
    try {
      await navigator.clipboard.writeText(guide.value)
      copy.textContent = 'コピーしました'
    } catch {
      guide.focus()
      guide.select()
      copy.textContent = 'Ctrl+C でコピー'
    }
  })
  const name = book.name + '_' + lang
  const instructions = fold('JSON作成ルールとこの作品の人物・画像一覧', guide)
  function open() {
    modal(
      '文章 JSON',
      [
        hint(
          book.name +
            '　／　' +
            lang +
            '　／　画像一覧順に全' +
            book.pages.length +
            '枚（絞り込みやチェックに関係なく適用）',
        ),
        box(
          title('人やAIに原稿作成を依頼する'),
          hint('ルールには人物名・ID・画像名・登場人物・台詞IDが入ります。原画や本文は含みません。'),
          row(
            copy,
            btn('ルールを保存', () => download(name + '_作成ルール.txt', guide.value)),
            btn('空のひな形', () => download(name + '_ひな形.json', script(book, lang, true))),
          ),
          instructions,
          btn('現在の文章をJSONで書き出す', () => download(name + '.json', script(book, lang))),
        ),
        box(
          title('原稿を取り込む'),
          el('code', 'example', '["おはよう。", ["待って！", "どこへ？"], []]'),
          hint(
            '1枚につき1要素。複数の文は配列、変更しない画像は [] です。IDがあればIDで、なければ順番で照合します。',
          ),
          file,
          source,
          hint(
            '選択中の言語に反映します。翻訳の場合は先に言語を追加してください。確定するまで作品は変わりません。',
          ),
        ),
      ],
      () => {
        if (source.disabled) throw Error('ファイルを読み込んでいます。')
        if (!source.value.trim()) throw Error('ファイルを選ぶか文章JSONを貼り付けてください。')
        const data = JSON.parse(source.value.trim())
        const plan = planScript(book, data, lang)
        const review = () => previewScript(plan, open)
        if (plan.warnings.length) {
          modal(
            '取り込み前の確認',
            [
              title(scriptSummary(plan)),
              el('div', 'script-warning', ...plan.warnings.map((w) => el('div', '', w))),
              hint('未指定の画像・文章は消しません。反映先を確認したい場合は、仮適用に進んでください。'),
              btn('入力に戻る', open),
            ],
            () => {
              review()
              return false
            },
            '仮適用して確認',
          )
        } else review()
        return false
      },
      '内容を確認',
    )
  }
  open()
}
function scriptSummary(plan) {
  return (
    plan.pages.length + '枚　追加 ' + plan.added + '文　更新 ' + plan.updated + '文　同じ ' + plan.unchanged + '文'
  )
}
function previewScript(plan, back) {
  const { pages, lang } = plan
  let pageIndex = 0,
    showBefore = false,
    serial = 0
  const choices = el('select')
  for (const [i, v] of pages.entries())
    choices.add(new Option(v.index + 1 + '　' + v.page.name + '　' + v.rows.length + '文', i))
  const left = btn('‹ 前', () => go(pageIndex - 1)),
    right = btn('次 ›', () => go(pageIndex + 1))
  choices.onchange = () => go(+choices.value)
  const view = el('div', 'script-visual'),
    diff = el('div', 'script-diff'),
    location = hint(''),
    alert = el('small', 'warn')
  const compare = check('変更前を表示', false, (v) => {
    showBefore = v
    go(pageIndex)
  })
  function describe(l) {
    const s = M.resolved(book, l)
    const who = book.people.find((a) => a.id === l.actor)?.name || '話者なし'
    return el(
      'div',
      'script-line',
      hint(
        [
          who,
          M.kinds[s.kind],
          M.plain[s.frame] || M.fancy[s.frame],
          M.cries[s.outline],
          l.fixed ? '固定' : '',
          l.hidden ? '非表示' : '',
        ]
          .filter(Boolean)
          .join(' ・ '),
      ),
      el('div', '', l.text || '（空欄）'),
      ...(l.link ? [el('div', '', '＋ ' + l.link)] : []),
    )
  }
  async function go(i) {
    const id = ++serial
    pageIndex = i
    const v = pages[i]
    choices.value = String(i)
    left.disabled = !i
    right.disabled = i === pages.length - 1
    location.textContent =
      'JSONの' +
      (v.source + 1) +
      '枚目 → 作品の' +
      (v.index + 1) +
      '枚目（' +
      (v.byId ? '画像ID' : '画像順') +
      '）'
    diff.replaceChildren()
    diff.scrollTop = 0
    view.replaceChildren(hint('読み込み中…'))
    alert.textContent = ''
    try {
      const result = inspect(book, v.page, lang)
      alert.textContent = result.notes.join('　')
      const changed = new Map(v.rows.map((r) => [r.pos, r]))
      for (const [pos, l] of v.page.scripts[lang].entries()) {
        const r = changed.get(pos)
        const block = box(
          title(
            pos + 1 + '文目　' + (r ? r.status + ' ・ ' + (r.exact ? '台詞ID' : '文章順') : '入力なし ・ 維持'),
          ),
        )
        if (r?.status === '更新') block.append(hint('変更前'), describe(r.old), hint('変更後'))
        block.append(describe(l))
        diff.append(block)
      }
      const p = showBefore ? structuredClone(v.prior) : v.page
      const img = await image(src(book, p))
      if (id !== serial || !view.isConnected) return
      const c = el('canvas')
      c.width = p.w
      c.height = p.h
      const context = c.getContext('2d')
      drawBase(context, img, p)
      drawText(context, book, p, lang)
      view.replaceChildren(c)
    } catch (e) {
      if (id === serial) view.replaceChildren(el('div', 'warn', '画像をプレビューできません。' + e.message))
    }
  }
  modal(
    'この内容で反映しますか？',
    [
      title(lang + '　／　' + scriptSummary(plan)),
      row(left, choices, right),
      row(location, push(), compare),
      el('div', 'script-review', view, diff),
      alert,
      row(
        btn('入力に戻る', back),
        hint('仮適用中です。「閉じる」で破棄できます。確定後も1回のUndoで元に戻せます。'),
      ),
    ],
    () => {
      remember()
      applyScript(plan)
      mark()
      const v = pages[pageIndex]
      const focus = v.rows.find((r) => r.status !== '同じ') || v.rows[0]
      current = focus.pos
      actor = focus.line.actor || v.page.main || book.people[0].id
      tab = '文章'
      loadPage(v.index, true)
      toast(scriptSummary(plan) + ' を反映しました')
    },
    'この内容で確定',
  )
  go(0)
}

job(start)
