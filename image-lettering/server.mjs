import http from 'node:http'
import fs from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID, createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
const home = path.dirname(fileURLToPath(import.meta.url))
const types = {
  html: 'text/html',
  css: 'text/css',
  mjs: 'text/javascript',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  bmp: 'image/bmp',
  avif: 'image/avif',
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff: 'font/woff',
  woff2: 'font/woff2',
}
const validate = (ok, message = 'リクエストが無効です。', code = 400) => {
  if (!ok) throw Object.assign(Error(message), { code })
}
async function body(req, mb = 64) {
  const chunks = []
  let size = 0
  for await (const b of req) {
    size += b.length
    validate(size <= mb * 1024 * 1024, 'ファイルが大きすぎます。')
    chunks.push(b)
  }
  return Buffer.concat(chunks)
}
async function json(req) {
  return JSON.parse((await body(req)).toString())
}
const read = async (p) => JSON.parse(await fs.readFile(p, 'utf8'))
const slug = /^[0-9a-f-]{36}$/
async function directory(parent, id, create = false) {
  const dir = path.join(parent, id)
  if (create) await fs.mkdir(dir, { recursive: true })
  const st = await fs.lstat(dir)
  validate(st.isDirectory() && !st.isSymbolicLink())
  return dir
}
async function serve(res, file) {
  const st = await fs.lstat(file)
  validate(st.isFile())
  res.writeHead(200, { 'Content-Type': types[path.extname(file).slice(1)], 'Content-Length': st.size })
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res)
}
export function createApp(root = path.join(home, 'projects')) {
  const token = randomUUID(),
    busy = new Set()
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' blob: data:; font-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    )
    const send = (x) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(x))
    }
    try {
      const host = '127.0.0.1:' + req.socket.localPort
      validate(
        req.headers.host === host && (!req.headers.origin || req.headers.origin === 'http://' + host),
        '別のサイトからは利用できません。',
        403,
      )
      const url = new URL(req.url, 'http://' + host),
        p = url.pathname,
        post = req.method === 'POST'
      validate(req.method === 'GET' || post)
      if (!post && p === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        return res.end((await fs.readFile(path.join(home, 'index.html'), 'utf8')).replace('__TOKEN__', token))
      }
      if (!post && /^\/src\/(?:art\/)?[\w-]+\.(mjs|css)$/.test(p)) return await serve(res, path.join(home, p))
      await fs.mkdir(root, { recursive: true })
      if (!post && /^\/assets\/[\da-f-]{36}\/(images|fonts)\/[a-f0-9]{64}\.[a-z0-9]+$/.test(p)) {
        const [, , id, kind, key] = p.split('/')
        validate(/^(png|jpg|jpeg|webp|bmp|avif|ttf|otf|woff2?)$/.test(key.split('.')[1]))
        res.setHeader('Cache-Control', 'private, max-age=86400, immutable')
        return await serve(res, path.join(await directory(await directory(root, id), kind), key))
      }
      validate(req.headers['x-lettering'] === token, 'サーバーを再起動した場合はページを再読込してください。', 403)
      if (!post && p === '/api/list') {
        const list = []
        for (const id of await fs.readdir(root))
          if (slug.test(id)) {
            try {
              const { name, updated, pages } = await read(path.join(await directory(root, id), 'project.json'))
              list.push({ id, name, updated, count: pages.length })
            } catch {
              /* Incomplete project. */
            }
          }
        return send(list.sort((a, b) => b.updated - a.updated))
      }
      const id = url.searchParams.get('id')
      validate(slug.test(id))
      const dir = await directory(root, id, post && p === '/api/save'),
        file = path.join(dir, 'project.json')
      if (!post && p === '/api/load') return send(await read(file))
      validate(post)
      if (p === '/api/save') {
        const project = await json(req)
        validate(
          project.id === id &&
            project.version === 1 &&
            Array.isArray(project.pages) &&
            typeof project.name === 'string',
        )
        validate(!busy.has(id), '別の保存処理が進行中です。', 409)
        busy.add(id)
        try {
          const last = await read(file).catch((e) => {
            if (e.code !== 'ENOENT') throw e
          })
          validate(
            (last?.revision ?? 0) === project.revision,
            '別のタブで更新されました。プロジェクトを開き直してください。',
            409,
          )
          project.revision++
          project.updated = Date.now()
          const temp = file + '.' + randomUUID() + '.tmp'
          await fs.writeFile(temp, JSON.stringify(project, null, 2))
          if (last) await fs.copyFile(file, file + '.bak')
          await fs.rename(temp, file)
          return send({ revision: project.revision, updated: project.updated })
        } finally {
          busy.delete(id)
        }
      }
      if (p === '/api/import') {
        const ext = url.searchParams.get('ext')
        validate(/^(png|jpg|jpeg|webp|bmp|avif|ttf|otf|woff2?)$/.test(ext), '非対応形式')
        const data = await body(req, 200)
        validate(data.length)
        const kind = types[ext].startsWith('font/') ? 'fonts' : 'images'
        const key = createHash('sha256').update(data).digest('hex') + '.' + ext
        await fs.writeFile(path.join(await directory(dir, kind, true), key), data, { flag: 'wx' }).catch((e) => {
          if (e.code !== 'EEXIST') throw e
        })
        return send({ key })
      }
      if (p === '/api/batch') {
        const run = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 6)
        const folder = await directory(await directory(dir, 'output', true), run, true)
        return send({ run, folder })
      }
      if (p === '/api/output') {
        const run = url.searchParams.get('run'),
          variant = url.searchParams.get('variant'),
          name = url.searchParams.get('name')
        validate(/^[\dTZ-]{24}-[a-f0-9]{6}$/.test(run) && ['完成版', '吹き出しなし'].includes(variant))
        validate(
          name &&
            name.length <= 140 &&
            !/[<>:"/\\|?*\x00-\x1f]/.test(name) &&
            !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name) &&
            /\d\.png$/.test(name),
          '保存名に使えない文字が含まれています。',
        )
        const folder = await directory(await directory(await directory(dir, 'output'), run), variant, true)
        const data = await body(req, 300)
        validate(data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')), 'PNGの生成に失敗しました。')
        await fs.writeFile(path.join(folder, name), data, { flag: 'wx' })
        return send({ name })
      }
      validate(false, '見つかりません。', 404)
    } catch (e) {
      if (res.headersSent) return res.destroy()
      res.statusCode = typeof e.code === 'number' ? e.code : 400
      send({ error: e.message })
    }
  })
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createApp()
  server.on('error', (e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  server.listen(Number(process.env.LETTERING_PORT || 47861), '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + server.address().port + '/'
    console.log('Lettering Studio   ' + url + '\n終了するには Ctrl+C')
    if (process.argv.includes('--open') && process.platform === 'win32')
      spawn('explorer.exe', [url], { windowsHide: true })
  })
}
