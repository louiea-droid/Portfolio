// The portal on the first sheet: a 36 x 36 pixel ring spiralling in the brand colours
// around a dark hole with drifting stars. The canvas is scaled up with image-rendering: pixelated.
const N = 36
const C = N / 2
const BANDS = ['#8b9cff', '#4b5bd6', '#f2b880', '#a9b4f0', '#e2a08f']

export function createRing(canvas) {
  const x = canvas.getContext('2d')
  let raf = 0
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const t = now / 1000
    x.clearRect(0, 0, N, N)
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const dx = px + 0.5 - C, dy = py + 0.5 - C, d = Math.hypot(dx, dy)
      if (d > 17) continue
      if (d < 9) {
        const star = (px * 7 + py * 13 + Math.floor(t * 8)) % 23 === 0
        x.fillStyle = star ? '#f4f1e6' : d < 6 ? '#0c0f18' : '#1c2240'
      } else {
        const a = Math.atan2(dy, dx) + d * 0.35 - t * 4
        x.fillStyle = d > 16 ? '#14192488' : BANDS[((Math.floor((a / 6.283) * 10) % 5) + 5) % 5]
      }
      x.fillRect(px, py, 1, 1)
    }
  }
  return {
    start() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) },
    stop() { cancelAnimationFrame(raf) },
  }
}
