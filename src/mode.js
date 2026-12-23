// Which version of the site to show: the regular 2D site (default) or the 3D folder.
// ?v=2d / ?v=3d in the URL wins, then the visitor's last choice on this device.
const MODES = ['2d', '3d']

export function pickMode(search, stored) {
  const v = new URLSearchParams(search).get('v')
  if (MODES.includes(v)) return v
  return MODES.includes(stored) ? stored : '2d'
}

function stored() {
  try { return localStorage.getItem('view') } catch { return null }
}

export const getMode = () => pickMode(location.search, stored())

// Reloads into the other version, keeping the hash so #web or #work/<id> lands in the same place.
export function switchTo(mode) {
  try { localStorage.setItem('view', mode) } catch { /* private mode: the ?v= still works */ }
  location.assign(`?v=${mode}${location.hash}`)
}
