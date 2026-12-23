// Which version of the site to show: the classic one-page site (default) or the interactive folder.
// ?v=classic / ?v=folder in the URL wins, then the visitor's last choice on this device.
// Old names (2d / 3d) from before the rename still map across.
const OLD = { '2d': 'classic', '3d': 'folder' }
const norm = (v) => OLD[v] ?? v
const MODES = ['classic', 'folder']

export function pickMode(search, stored) {
  const v = norm(new URLSearchParams(search).get('v'))
  if (MODES.includes(v)) return v
  return MODES.includes(norm(stored)) ? norm(stored) : 'classic'
}

function stored() {
  try { return localStorage.getItem('view') } catch { return null }
}

export const getMode = () => pickMode(location.search, stored())

// Swaps the version in place (App listens for mode:set), keeping the hash so #web or #work/<id>
// lands in the same place. The transition (src/portal.js) plays around this.
export function switchTo(mode) {
  try { localStorage.setItem('view', mode) } catch { /* private mode: the ?v= still works */ }
  history.replaceState(history.state, '', `?v=${mode}${location.hash}`)
  dispatchEvent(new CustomEvent('mode:set', { detail: mode }))
}
