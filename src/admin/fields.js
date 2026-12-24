// What each admin section edits. api/_content.js enforces the same fields on publish.
// A field is [key, label, type, extra]; types: text (default), area, select, number, file, lines, paras, rows, pairs, group.
const IMG = 'image/jpeg,image/png,image/webp,image/gif,image/avif'
const VID = 'video/mp4,video/webm'
const PAGES = ['graphic', 'image', 'model', 'web']

export const PROJECT = [
  ['id', 'ID (in the link: #work/id)'],
  ['chapter', 'Page', 'select', PAGES],
  ['name', 'Name'],
  ['title', 'Title'],
  ['summary', 'Summary', 'area'],
  ['details', 'Details', 'area'],
  ['role', 'Role'],
  ['year', 'Year'],
  ['outcome', 'Outcome (optional)'],
  ['kind', 'Kind (web projects)', 'select', ['', 'website', 'webapp', 'app']],
  ['image', 'Main image', 'file', IMG],
  ['alt', 'Main image description'],
  ['gallery', 'More images', 'rows', [['src', 'Image', 'file', IMG], ['alt', 'Description']]],
  ['links', 'Links', 'rows', [['label', 'Label'], ['url', 'Address (https://)']]],
  ['stack', 'Stack (web projects)', 'pairs', ['What (e.g. Frontend)', 'Used (e.g. React, Vite)']],
  ['features', 'Features (web projects, one per line)', 'lines'],
]
export const newProject = () => ({ id: '', chapter: 'web', name: '', title: '', summary: '', details: '', role: '', year: '' })

const MODEL_BASE = [
  ['id', 'ID'],
  ['kind', 'Kind', 'select', ['model', 'video', 'parts']],
  ['name', 'Name (the tab)'],
  ['subtitle', 'Subtitle (e.g. Modelled in Blender)'],
  ['text', 'What Louie says about it (optional)', 'area'],
]
export const MODEL = {
  model: [...MODEL_BASE, ['file', 'Model (.glb; shrink it first: node scripts/compress-glb.mjs file.glb)', 'file', '.glb']],
  video: [...MODEL_BASE, ['src', 'Video (.mp4, up to 25 MB, or an https link)', 'file', VID], ['poster', 'Still shown before it plays (optional)', 'file', IMG]],
  parts: [
    ...MODEL_BASE,
    ['file', 'Assembly (.glb from scripts/convert-step.mjs)', 'file', '.glb'],
    ['parts', 'Parts, in tour order', 'rows', [['node', 'Part name in the model', 'node'], ['label', 'Label'], ['text', 'What it does (optional)', 'area']]],
    ['tour', 'Tour', 'group', [['intro', 'First line'], ['apart', 'When it comes apart'], ['outro', 'Last line']]],
  ],
}
export const newModel = () => ({ id: '', kind: 'model', name: '', subtitle: '', file: '' })

export const REEL = [
  ['photos', 'Photos (shown on the camera)', 'rows', [['src', 'Photo', 'file', IMG], ['alt', 'What is in it']]],
  ['videos', 'Videos (on the timeline)', 'rows', [['src', 'Video', 'file', VID], ['title', 'Title'], ['poster', 'Still (optional)', 'file', IMG], ['length', 'Length in seconds', 'number']]],
]
export const EXPERIENCE = [['title', 'Title'], ['org', 'Where'], ['years', 'Years (e.g. 2025 to now)']]
export const QUOTES = [['text', 'Quote', 'area'], ['name', 'Name'], ['role', 'Role or organisation']]
export const TOOLS = PAGES.map((p) => [p, `${{ graphic: 'Graphic', image: 'Photo and video', model: '3D', web: 'Web' }[p]} page (one per line)`, 'lines'])
export const PROFILE = [
  ['name', 'Name'],
  ['role', 'Role'],
  ['pitch', 'One-line pitch', 'area'],
  ['availability', 'Status'],
  ['location', 'City'],
  ['email', 'Public email'],
  ['photo', 'Photo', 'group', [['src', 'Photo', 'file', IMG], ['cutout', 'Cut-out (transparent WebP)', 'file', IMG], ['alt', 'Description'], ['width', 'Width (px)', 'number'], ['height', 'Height (px)', 'number']]],
  ['links', 'Links (LinkedIn, résumé PDF...)', 'rows', [['label', 'Label'], ['url', 'Address or file', 'file', 'application/pdf']]],
]

// Empty lines in a one-per-line list are dropped before publishing.
export const tidy = (v) =>
  Array.isArray(v) ? v.filter((x) => x !== '').map(tidy)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)]))
      : typeof v === 'string' ? v.trim() : v
