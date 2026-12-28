import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { createApp } from '../server.mjs'
import { project, page } from '../src/model.mjs'
import { createCanvas } from '@napi-rs/canvas'
test('isolated workspace, uploads, revisions, paired output and path validation', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'letter-test-'))
  const server = createApp(dir)
  await new Promise((yes, no) => server.once('error', no).listen(0, '127.0.0.1', yes))
  t.after(async () => {
    server.close()
    await fs.rm(dir, { recursive: true, force: true })
  })
  const url = 'http://127.0.0.1:' + server.address().port
  const shell = await (await fetch(url)).text(),
    token = shell.match(/name="session" content="(.*?)"/)[1]
  const b = project('試し')
  const req = (action, body, q = {}) =>
    fetch(url + '/api/' + action + '?' + new URLSearchParams({ id: b.id, ...q }), {
      method: body ? 'POST' : 'GET',
      body,
      headers: { 'X-Lettering': token },
    })
  assert.equal((await fetch(url + '/api/list')).status, 403)
  const seen = new Set()
  async function moduleTree(file) {
    if (seen.has(file)) return
    seen.add(file)
    const res = await fetch(file)
    assert.equal(res.status, 200, file)
    assert.match(res.headers.get('content-type'), /javascript/)
    const source = await res.text()
    for (const [, dep] of source.matchAll(/from\s*['"]([^'"]+\.mjs)['"]/g)) {
      const next = new URL(dep, file)
      assert.equal(next.origin, url)
      await moduleTree(next.href)
    }
    if (file.endsWith('/app.mjs'))
      for (const [, id] of source.matchAll(/\$\(['"]([\w-]+)['"]\)/g)) {
        if (!['matched', 'bodyText'].includes(id)) assert.ok(shell.includes('id="' + id + '"'), id)
      }
  }
  await moduleTree(url + '/src/app.mjs')
  assert.ok(seen.size >= 8)
  assert.equal((await fetch(url + '/src/style.css')).status, 200)
  assert.equal((await fetch(url + '/server.mjs')).status, 403)
  const save = async () => req('save', JSON.stringify(b))
  assert.equal((await (await save()).json()).revision, 1)
  assert.equal((await save()).status, 409)
  b.revision = 1
  assert.equal((await (await save()).json()).revision, 2)
  assert.equal((await (await req('load')).json()).name, b.name)
  assert.equal((await req('load', null, { id: '../' })).status, 400)
  const c = createCanvas(20, 20),
    png = c.toBuffer('image/png')
  const { key } = await (await req('import', png, { ext: 'png' })).json()
  assert.equal((await fetch(url + '/assets/' + b.id + '/images/' + key)).status, 200)
  const other = project('二冊目')
  other.people[0].name = '別の人物'
  const pg = page('other.png', 'other', 20, 20)
  pg.fx.splitFalloff = true
  other.pages.push(pg)
  const second = { id: other.id }
  assert.equal((await req('save', JSON.stringify(other), second)).status, 200)
  const list = await (await req('list')).json()
  assert.equal(list.find((p) => p.id === b.id).count, 0)
  assert.equal(list.find((p) => p.id === other.id).count, 1)
  assert.equal((await (await req('load', null, second)).json()).pages[0].fx.splitFalloff, true)
  const first = await (await req('load')).json()
  assert.equal(first.people[0].name, b.people[0].name)
  assert.equal(first.pages.length, 0)
  assert.notEqual((await fetch(url + '/assets/' + other.id + '/images/' + key)).status, 200)
  const { run, folder } = await (await req('batch', '{}')).json()
  assert.ok(folder.startsWith(dir))
  const name = '作品_001.png'
  for (const variant of ['完成版', '吹き出しなし']) {
    const r = await req('output', png, { name, variant, run })
    assert.equal(r.status, 200, await r.text())
    assert.deepEqual(await fs.readFile(path.join(folder, variant, name)), png)
    assert.equal((await req('output', png, { name, variant, run })).status, 400)
    assert.equal((await req('output', png, { name: '../1.png', variant, run })).status, 400)
  }
})
