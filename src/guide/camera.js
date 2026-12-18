// A 16 x 12 pixel camera the guide holds up on the photo page (Book camIntro), drawn in the
// guide's style: dark body, brand-blue lens, warm shutter button.
export const CAM = { w: 16, h: 12 }

function pixel(x, y) {
  if (y < 2) return y === 1 && x >= 12 && x <= 13 ? '#f2b880' : x >= 4 && x <= 9 ? (y === 0 || x === 4 || x === 9 ? '#0e1016' : '#3a3f4d') : null
  if (y === 2 || y === 11 || x === 0 || x === 15) return '#0e1016'
  const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 7)
  if (d < 1.6) return x === 7 && y === 6 ? '#a9b4f0' : '#4b5bd6'
  if (d < 2.6) return '#1a1d26'
  if (d < 3.6) return '#5b6170'
  if (y === 3 && x >= 12 && x <= 14) return '#e8ecf5' // flash window
  return x <= 2 ? '#1e2129' : '#2b2f3a' // grip, body
}

export function drawCamera(canvas) {
  canvas.width = CAM.w
  canvas.height = CAM.h
  const c = canvas.getContext('2d')
  for (let y = 0; y < CAM.h; y++) for (let x = 0; x < CAM.w; x++) {
    const p = pixel(x, y)
    if (p) { c.fillStyle = p; c.fillRect(x, y, 1, 1) }
  }
}
