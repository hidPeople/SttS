import { line, kinds } from './model.mjs'

const format = 'lettering-text-1'
export function script(book, lang, template = false) {
  return {
    format,
    project: book.id,
    language: lang,
    images: book.pages.map((p) => ({
      id: p.id,
      name: p.name,
      lines: template
        ? []
        : (p.scripts[lang] || []).map(({ id, text, link, actor, kind }) => ({
            id,
            speakerId: actor || undefined,
            speaker: book.people.find((a) => a.id === actor)?.name || '',
            kind,
            text,
            link,
          })),
    })),
  }
}

export function writingGuide(book, lang) {
  const name = (id) => book.people.find((a) => a.id === id)?.name || '話者なし'
  return [
    'Lettering Studio　文章JSONの作り方',
    '作品 ' + book.name + '　対象言語 ' + lang + '　全' + book.pages.length + '枚',
    '返すものはUTF-8のJSONだけです。説明、コメント、Markdownの囲みは付けません。',
    '',
    '【文章だけで作る】',
    '外側の配列は画像一覧の順。画像1枚につき1要素です。次は3枚分の例です。',
    '["おはよう。", ["待って！", "どこへ行くの？"], []]',
    '1文は文字列、複数の吹き出しは文字列の配列、変更しない画像は [] 。1つの吹き出しで改行する場合は \\n を使います。',
    '',
    '【人物や種類を指定する】',
    '{"images":[{"lines":[{"speaker":"人物名","kind":"speech","text":"本文","link":"連結する文"}]}]}',
    'text 以外の指定は任意。kind は speech（台詞）、thought（思考）、caption（ナレーション）、cry（叫び・声）。',
    'speaker は下の人物名、同名の人物は speakerId で指定します。両方あれば speakerId が優先です。speaker が空文字なら話者なしです。',
    '新規の文は指定がなければ話者なしの台詞になります。既存の文では省略した項目を保ちます。link を空文字にすると連結を解除します。',
    '',
    '【対応付けと翻訳】',
    'images の各要素に id があれば画像IDで、lines の各要素に id があればその画像の台詞IDで照合します。',
    'id を省略した要素は配列の同じ順番に対応します。画像名は照合に使いません。画像IDと台詞IDは別々に省略できます。',
    'IDは作らず、下記の実在するものだけを使います。不明なID、重複した反映先はエラーです。IDなしで既存の文数を超えた分は追加されます。',
    '翻訳する場合は出力された文章JSONのIDと構成を維持し、text と link だけを書き換えてください。',
    '画像や文が足りない場合は残りを維持します。余分な画像に新規ページは作りません。件数が異なる場合は確認があります。',
    '',
    '【作品の人物】',
    ...book.people.map((a) => JSON.stringify({ speaker: a.name, speakerId: a.id })),
    '',
    '【画像の順番・登場人物・既存の台詞ID】',
    ...book.pages.map((p, i) =>
      JSON.stringify({
        number: i + 1,
        name: p.name,
        id: p.id,
        actors: Object.keys(p.actors).map((id) => ({ speaker: name(id), speakerId: id })),
        lines: (p.scripts[lang] || []).map((l) => ({ id: l.id, speaker: name(l.actor), kind: l.kind })),
      }),
    ),
  ].join('\n')
}

function check(ok, msg) {
  if (!ok) throw Error(msg)
}
function object(v) {
  return v && typeof v === 'object' && !Array.isArray(v)
}
function hasId(v, where) {
  if (v.id == null || v.id === '') return false
  check(typeof v.id === 'string', where + 'の id は文字列で指定してください。')
  return true
}
function imageEntry(raw, index) {
  if (typeof raw === 'string') return { lines: raw ? [raw] : [] }
  if (Array.isArray(raw)) return { lines: raw }
  check(object(raw), index + '枚目の形式を確認してください。')
  if (Array.isArray(raw.lines)) return raw
  if (typeof raw.text === 'string') {
    const { id, ...entry } = raw
    return { id, lines: [entry] }
  }
  throw Error(index + '枚目に lines 配列がありません。')
}
function speaker(book, item, where, prior) {
  if (item.speakerId != null && item.speakerId !== '') {
    check(
      book.people.some((a) => a.id === item.speakerId),
      where + 'の話者IDが見つかりません。',
    )
    return item.speakerId
  }
  if (item.speaker == null) return prior || ''
  if (item.speaker === '') return ''
  const candidates = book.people.filter((a) => a.name === item.speaker)
  if (candidates.some((a) => a.id === prior)) return prior
  check(
    candidates.length === 1,
    where + 'の話者「' + item.speaker + '」を特定できません。人物名か speakerId を確認してください。',
  )
  return candidates[0].id
}

// Plan against the unmodified image/line order. Never count a newly appended
// bubble as a target for another entry in the same file.
export function planScript(book, data, lang) {
  const input = Array.isArray(data) ? { images: data } : data
  check(object(input) && Array.isArray(input.images), '画像順の配列、または images 配列を指定してください。')
  check(input.format == null || input.format === format, '対応していない文章JSON形式です。')
  check(input.project == null || input.project === book.id, '別の作品のJSONです。作品と画像IDを確認してください。')
  const warnings = [],
    pages = [],
    seen = new Set()
  const images = input.images
  const ids = new Map(book.pages.map((p, i) => [p.id, i]))
  let added = 0,
    updated = 0,
    unchanged = 0,
    extra = 0
  if (images.length !== book.pages.length)
    warnings.push('作品は' + book.pages.length + '枚、JSONは' + images.length + '枚です。')
  if (input.language && input.language !== lang)
    warnings.push('JSONの言語は「' + input.language + '」です。変更先は「' + lang + '」です。')
  for (const [i, raw] of images.entries()) {
    const img = imageEntry(raw, i + 1)
    const byId = hasId(img, i + 1 + '枚目')
    const index = byId ? ids.get(img.id) : i
    if (!byId && index >= book.pages.length) {
      extra++
      continue
    }
    const p = book.pages[index]
    check(p, i + 1 + '枚目の画像IDが見つかりません。')
    check(!seen.has(p), '画像「' + p.name + '」が重複しています。画像IDと順番を確認してください。')
    seen.add(p)
    const prior = p.scripts[lang] || []
    const targets = new Map(prior.map((l, j) => [l.id, j]))
    const used = new Set(),
      rows = []
    const next = structuredClone(prior),
      actors = structuredClone(p.actors)
    let main = p.main
    if (prior.length && img.lines.length !== prior.length)
      warnings.push(
        index +
          1 +
          '枚目 ' +
          p.name +
          '　既存' +
          prior.length +
          '文 → 入力' +
          img.lines.length +
          '文。' +
          (img.lines.length < prior.length ? '未指定の文は残します。' : '超過分を追加します。'),
      )
    for (const [j, entry] of img.lines.entries()) {
      const where = 'JSON ' + (i + 1) + '枚目・' + (j + 1) + '文目'
      const it = typeof entry === 'string' ? { text: entry } : entry
      check(object(it) && typeof it.text === 'string', where + 'に text を指定してください。')
      check(it.link === undefined || typeof it.link === 'string', where + 'の link は文字列で指定してください。')
      check(
        it.kind === undefined || (typeof it.kind === 'string' && Object.hasOwn(kinds, it.kind)),
        where + 'の kind を確認してください。',
      )
      const exact = hasId(it, where)
      const pos = exact ? targets.get(it.id) : j
      check(pos !== undefined, where + 'の台詞IDが見つかりません。')
      check(!used.has(pos), where + 'で台詞の反映先が重複しています。')
      used.add(pos)
      const old = prior[pos]
      const kind = it.kind ?? old?.kind ?? 'speech'
      const actor = speaker(book, it, where, old?.actor)
      const l = old ? next[pos] : line(actor, kind, lang === '日本語' && kind !== 'caption')
      Object.assign(l, { actor, kind, text: it.text, link: it.link ?? l.link })
      if (actor && actor !== old?.actor) {
        actors[actor] ??= {}
        main ||= actor
      }
      next[pos] = l
      const status = !old
        ? '追加'
        : ['text', 'link', 'actor', 'kind'].some((k) => old[k] !== l[k])
          ? '更新'
          : '同じ'
      if (!old) added++
      else if (status === '更新') updated++
      else unchanged++
      rows.push({ pos, old, line: l, exact, status })
    }
    if (rows.length) {
      const page = { ...p, actors, main, scripts: { ...p.scripts, [lang]: next } }
      pages.push({ index, source: i, byId, rows, page, prior: p })
    }
  }
  if (extra) warnings.push('対応先がない末尾の' + extra + '枚は取り込みません。')
  if (seen.size < book.pages.length)
    warnings.push('対応のない' + (book.pages.length - seen.size) + '枚はそのままです。')
  check(pages.length, warnings.concat('取り込める文章がありません。').join(' '))
  return { pages, lang, warnings, added, updated, unchanged, total: added + updated + unchanged }
}
export function applyScript(plan) {
  for (const { prior, page } of plan.pages) {
    prior.actors = page.actors
    prior.main = page.main
    prior.scripts[plan.lang] = page.scripts[plan.lang]
  }
  return plan.total
}
export function mergeScript(book, data, lang) {
  return applyScript(planScript(book, data, lang))
}
