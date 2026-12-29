export async function api(action, id, body, params = {}) {
  const token = document.querySelector('meta[name=session]').content
  const query = new URLSearchParams({ id, ...params })
  const res = await fetch('/api/' + action + '?' + query, {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Lettering': token },
    body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error || '通信に失敗しました。')
  return data
}
export const src = (book, p) => '/assets/' + book.id + '/images/' + p.key
export async function image(url) {
  const i = new Image()
  i.src = url
  await i.decode()
  return i
}
export function toPNG(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error('PNGを生成できません。画像サイズを確認してください。'))),
      'image/png',
    ),
  )
}
const fonts = new Map()
export async function font(book, f) {
  if (fonts.has(f.key)) return
  const face = new FontFace(
    'font-' + f.key.replace('.', '-'),
    'url("/assets/' + book.id + '/fonts/' + f.key + '")',
  )
  await face.load()
  document.fonts.add(face)
  fonts.set(f.key, face)
}
export async function dropped(transfer, deep) {
  const files = [...transfer.files],
    roots = [...transfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean)
  if (!roots.length) return files
  const out = []
  async function visit(e) {
    if (e.isFile) {
      const f = await new Promise((ok, no) => e.file(ok, no))
      f.relative = e.fullPath.slice(1)
      out.push(f)
      return
    }
    const reader = e.createReader()
    for (;;) {
      const children = await new Promise((ok, no) => reader.readEntries(ok, no))
      if (!children.length) break
      for (const child of children) if (deep || child.isFile) await visit(child)
    }
  }
  for (const e of roots) await visit(e)
  return out
}
export function download(name, json) {
  const plain = typeof json === 'string'
  const blob = new Blob([plain ? json : JSON.stringify(json, null, 2)], {
    type: plain ? 'text/plain;charset=utf-8' : 'application/json',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
