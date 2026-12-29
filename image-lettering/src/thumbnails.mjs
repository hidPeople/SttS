import { drawBase, drawText } from './render.mjs'
import { image, src } from './io.mjs'
import { surface } from './art/reactionDecor.mjs'

// Cache reduced canvases only. A queue item never retains a decoded source image.
export function thumbnailStamp(book, p, lang, finished) {
  return JSON.stringify(
    finished
      ? [
          book.id,
          p.key,
          p.w,
          p.h,
          p.actors,
          p.main,
          p.fx,
          p.seed,
          p.masks,
          p.mosaic,
          p.layout,
          lang,
          book.people,
          book.useRules && book.rules,
          p.scripts[lang],
        ]
      : [book.id, p.key],
  )
}
export function thumbnail(book, p, lang, finished, img) {
  const scale = Math.min(1, 320 / p.w, 270 / p.h)
  const w = Math.max(1, Math.round(p.w * scale)),
    h = Math.max(1, Math.round(p.h * scale))
  const ctx = surface(w, h)
  ctx.imageSmoothingQuality = 'high'
  if (finished) {
    drawBase(ctx, img, p)
    ctx.scale(w / p.w, h / p.h)
    drawText(ctx, book, p, lang)
  } else ctx.drawImage(img, 0, 0, w, h)
  return ctx.canvas
}
export function createThumbnails(root, state) {
  const pages = new WeakMap(),
    visible = new Set(),
    pending = new Set(),
    cache = new Map()
  let busy = false,
    timer,
    revision = 0
  function enqueue() {
    if (busy || !pending.size || timer) return
    busy = true
    if (window.requestIdleCallback) window.requestIdleCallback(processNext, { timeout: 180 })
    else setTimeout(processNext, 16)
  }
  function refresh(delay = 100) {
    revision++
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = 0
      for (const node of visible) pending.add(node)
      enqueue()
    }, delay)
  }
  function clear(node) {
    visible.delete(node)
    pending.delete(node)
    node.replaceChildren()
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target: node, isIntersecting } of entries) {
        if (!isIntersecting || !root.contains(node)) {
          clear(node)
          continue
        }
        visible.add(node)
        pending.add(node)
      }
      enqueue()
    },
    { root },
  )
  const inView = (node) => visible.has(node) && root.contains(node)
  async function processNext() {
    let node
    const started = revision
    try {
      if (timer) return
      while (pending.size) {
        node = pending.values().next().value
        pending.delete(node)
        if (!inView(node)) continue
        const p = pages.get(node)
        const { book, lang, finished, original } = state(p)
        const key = (finished ? 'edit:' : 'original:') + p.id
        const old = cache.get(key)
        let canvas
        if (old?.stamp === thumbnailStamp(book, p, lang, finished)) {
          canvas = old.canvas
          cache.delete(key)
          cache.set(key, old)
        } else {
          const img = original || (await image(src(book, p)))
          if (started !== revision || !inView(node)) return
          canvas = thumbnail(book, p, lang, finished, img)
          cache.delete(key)
          cache.set(key, { canvas, stamp: thumbnailStamp(book, p, lang, finished) })
          if (cache.size > 40) cache.delete(cache.keys().next().value)
        }
        if (node.firstChild !== canvas) node.replaceChildren(canvas)
        node.title = finished ? '完成版（選択中の言語）' : '原画'
        return
      }
    } catch (error) {
      if (started === revision && node && inView(node)) {
        node.textContent = '読込失敗'
        node.title = error.message
      }
    } finally {
      busy = false
      enqueue()
    }
  }
  return {
    refresh,
    watch(node, p) {
      pages.set(node, p)
      observer.observe(node)
    },
    reset(clearCache = false) {
      revision++
      observer.disconnect()
      for (const node of visible) clear(node)
      pending.clear()
      if (clearCache) cache.clear()
    },
    switchMode() {
      for (const node of visible) node.replaceChildren()
      refresh(0)
    },
  }
}
