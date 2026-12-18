// The cover photo breaking into pixels: the cut-out sampled down to `cols` columns,
// colours posterized and alpha made hard, ready to be scaled up pixelated.
export function pixelate(img, canvas, cols) {
  const rows = Math.round((cols * img.naturalHeight) / img.naturalWidth)
  canvas.width = cols
  canvas.height = rows
  const x = canvas.getContext('2d', { willReadFrequently: true })
  x.clearRect(0, 0, cols, rows)
  x.drawImage(img, 0, 0, cols, rows)
  const d = x.getImageData(0, 0, cols, rows)
  const p = d.data
  for (let i = 0; i < p.length; i += 4) {
    p[i] = Math.round(p[i] / 48) * 48
    p[i + 1] = Math.round(p[i + 1] / 48) * 48
    p[i + 2] = Math.round(p[i + 2] / 48) * 48
    p[i + 3] = p[i + 3] > 110 ? 255 : 0
  }
  x.putImageData(d, 0, 0)
}
