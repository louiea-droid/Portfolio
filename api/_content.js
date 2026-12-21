// What src/content.json may hold. Used by the admin's publish (api/admin.js) and by npm test,
// so the repo never holds data the admin would refuse. Returns { value } (cleaned) or { error }.
const fail = (p, msg) => { throw new Error(`${p}: ${msg}`) }
const empty = (v) => v === undefined || v === '' || (Array.isArray(v) && !v.length)

const text = (max) => (v, p) =>
  typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : fail(p, `text, 1 to ${max} characters`)
const https = (v) => { try { return new URL(v).protocol === 'https:' } catch { return false } }
// A file on the site ('/work/x.webp') or an uploaded one (https://...blob.vercel-storage.com/...).
const url = (v, p) =>
  typeof v === 'string' && v.length <= 500 && (/^\/(?!\/)\S*$/.test(v) || https(v)) ? v : fail(p, "a path starting with '/' or an https:// address")
const link = (v, p) => (typeof v === 'string' && /^mailto:[^\s@]+@[^\s@]+$/.test(v) ? v : url(v, p))
const num = (max) => (v, p) => (Number.isFinite(v) && v >= 0 && v <= max ? v : fail(p, `a number from 0 to ${max}`))
const oneOf = (...ok) => (v, p) => (ok.includes(v) ? v : fail(p, `one of ${ok.join(', ')}`))
const id = (v, p) => (typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(v) ? v : fail(p, 'lowercase letters, numbers and dashes'))
const list = (item, max) => (v, p) =>
  Array.isArray(v) && v.length <= max ? v.map((x, i) => item(x, `${p}[${i}]`)) : fail(p, `a list of up to ${max}`)
const pair = (v, p) => (Array.isArray(v) && v.length === 2 ? [text(40)(v[0], `${p}[0]`), text(200)(v[1], `${p}[1]`)] : fail(p, 'a label and a value'))
// Optional keys left empty ('' or []) are dropped; unknown keys are refused.
const obj = (req, opt = {}) => (v, p) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail(p, 'an object')
  for (const k of Object.keys(v)) if (!(k in req) && !(k in opt)) fail(`${p}.${k}`, 'unknown field')
  const out = {}
  for (const [k, f] of Object.entries(req)) out[k] = f(v[k], `${p}.${k}`)
  for (const [k, f] of Object.entries(opt)) if (!empty(v[k])) out[k] = f(v[k], `${p}.${k}`)
  return out
}

const linkItem = obj({ label: text(40), url: link })
const media = obj({ src: url, alt: text(200) })

const project = obj(
  { id, chapter: oneOf('graphic', 'image', 'model', 'web'), name: text(80), title: text(160), summary: text(300), details: text(2000), role: text(120), year: text(40) },
  { outcome: text(160), kind: oneOf('website', 'webapp', 'app'), image: url, alt: text(200), gallery: list(media, 20), links: list(linkItem, 5), stack: list(pair, 10), features: list(text(160), 10) },
)

const base = { id, kind: oneOf('parts', 'model', 'video'), name: text(80), subtitle: text(160) }
const KINDS = {
  parts: obj(
    { ...base, file: url, parts: list(obj({ node: text(120), label: text(80) }, { text: text(600) }), 30), tour: obj({ intro: text(400), apart: text(400), outro: text(400) }) },
    { text: text(600) },
  ),
  model: obj({ ...base, file: url }, { text: text(600) }),
  video: obj({ ...base, src: url }, { poster: url, text: text(600) }),
}
const model3d = (v, p) => (KINDS[v?.kind] ?? fail(`${p}.kind`, 'one of parts, model, video'))(v, p)

const tools = list(text(40), 30)
const content = obj({
  profile: obj({
    name: text(80), role: text(120), pitch: text(300), availability: text(80), location: text(80),
    photo: obj({ src: url, alt: text(120), width: num(4000), height: num(4000) }, { cutout: url }),
    links: list(linkItem, 10), email: (v, p) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v ?? '') ? v : fail(p, 'an email address')),
  }),
  about: obj({ text: list(text(800), 10) }),
  projects: list(project, 60),
  models3d: list(model3d, 30),
  reel: obj({ photos: list(media, 60), videos: list(obj({ src: url, title: text(80) }, { poster: url, length: num(36000) }), 30) }),
  experience: list(obj({ title: text(120), org: text(120), years: text(40) }), 30),
  quotes: list(obj({ text: text(600), name: text(80), role: text(120) }), 20),
  tools: obj({ graphic: tools, image: tools, model: tools, web: tools }),
})

const unique = (items, p) => items.forEach((x, i) => items.findIndex((y) => y.id === x.id) !== i && fail(`${p}[${i}].id`, `"${x.id}" is used twice`))

export function validateContent(data) {
  try {
    const value = content(data, 'content')
    unique(value.projects, 'projects')
    unique(value.models3d, 'models3d')
    value.projects.forEach((x, i) => {
      if (x.chapter === 'web' && !(x.kind && x.stack && x.features)) fail(`projects[${i}]`, 'a web project needs a kind, a stack and features')
    })
    return { value }
  } catch (e) {
    return { error: e.message }
  }
}
