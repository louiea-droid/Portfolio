// Pure helpers for the photo and video page (Camera.jsx).

// Index i wrapped into 0..n-1 (0 when there's nothing).
export const wrap = (i, n) => (n ? ((i % n) + n) % n : 0)

// Where each video sits on the timeline, in % of its width. A clip without a known length
// counts as the average of the others (or 1 when none are known), so they share evenly.
export function clipLayout(videos) {
  const known = videos.map((v) => v.length).filter((l) => l > 0)
  const fill = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1
  const lens = videos.map((v) => (v.length > 0 ? v.length : fill))
  const total = lens.reduce((a, b) => a + b, 0)
  let at = 0
  return lens.map((l) => {
    const c = { left: (at / total) * 100, width: (l / total) * 100 }
    at += l
    return c
  })
}

// Seconds as mm:ss.
export const timecode = (s) => {
  const t = Math.floor(s)
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
