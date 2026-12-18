// The photo and video page's art: the back of a camera whose screen shows the photos (the d-pad
// flips through them), and an editing timeline under it with one clip per video. Clicking a clip
// plays it on the camera's screen and the playhead follows. Empty lists keep honest placeholders.
// Book plays the intro: Louie raises a pixel camera that flies here, then this screen powers on
// (the sheet's data-cam goes off → on).
import { useRef, useState } from 'react'
import { wrap, clipLayout, timecode } from './reel.js'

export default function Camera({ photos, videos }) {
  const [at, setAt] = useState(0)
  const [clip, setClip] = useState(null) // index of the video on screen, or null for photos
  const [time, setTime] = useState(0) // seconds into that video
  const [paused, setPaused] = useState(false)
  const vid = useRef(null)
  const lay = clipLayout(videos)
  const i = wrap(at, photos.length)
  const photo = photos[i]
  const v = clip == null ? null : videos[clip]
  const total = videos.reduce((a, x) => a + (x.length > 0 ? x.length : 0), 0)

  const flip = (d) => { setClip(null); setAt(i + d) }
  const pick = (n) => {
    if (n === clip) { // the clip on screen: pause or play it
      const el = vid.current
      if (el?.paused) el.play()
      else el?.pause()
      return
    }
    setTime(0)
    setPaused(false)
    setClip(n)
  }
  const ended = () => (clip + 1 < videos.length ? pick(clip + 1) : setClip(null))
  const head = v ? lay[clip].left + (v.length > 0 ? Math.min(1, time / v.length) : 0) * lay[clip].width : 0

  return (
    <div className="reel">
      <div className="camera">
        <div className="cam-top" aria-hidden="true"><i className="cam-dial" /><i className="cam-shutter" /></div>
        <div className="cam-body">
          <div className="cam-screen">
            {v ? (
              <video key={v.src} ref={vid} src={v.src} poster={v.poster} autoPlay playsInline aria-label={v.title}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onEnded={ended}
                onPause={() => setPaused(true)} onPlay={() => setPaused(false)} />
            ) : photo ? (
              <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
            ) : (
              <p className="cam-empty">No image</p>
            )}
            <div className="cam-osd" aria-hidden="true">
              <span>{v ? (paused ? '❚❚' : '▶') : '▣'}</span>
              <span>{v ? timecode(time) : photos.length ? `${i + 1}/${photos.length}` : '0/0'}</span>
            </div>
          </div>
          <div className="cam-pad">
            <button type="button" className="pad-prev" onClick={() => flip(-1)} disabled={photos.length < 2} aria-label="Previous photo">◀</button>
            <button type="button" className="pad-next" onClick={() => flip(1)} disabled={photos.length < 2} aria-label="Next photo">▶</button>
            <span className="pad-ok" aria-hidden="true" />
          </div>
        </div>
      </div>
      <p className="cam-caption" aria-live="polite">{v ? v.title : photo ? photo.alt : 'Photos coming soon.'}</p>

      <div className="timeline" role="group" aria-label="Video timeline">
        <div className="tl-ruler" aria-hidden="true">
          <span>00:00</span>{total > 0 && <><span>{timecode(total / 2)}</span><span>{timecode(total)}</span></>}
        </div>
        <div className="tl-track">
          <span className="tl-label" aria-hidden="true">V1</span>
          <div className="tl-lane">
            {videos.length ? videos.map((x, n) => (
              <button key={x.src} type="button" className="tl-clip" aria-pressed={n === clip} onClick={() => pick(n)}
                style={{ left: `${lay[n].left}%`, width: `${lay[n].width}%`, backgroundImage: x.poster ? `url(${x.poster})` : undefined }}>
                <span>{x.title}</span>
              </button>
            )) : <span className="tl-clip tl-empty">Videos coming soon</span>}
          </div>
        </div>
        <div className="tl-track" aria-hidden="true">
          <span className="tl-label">A1</span>
          <div className="tl-lane">
            {videos.map((x, n) => <i key={x.src} className="tl-wave" style={{ left: `${lay[n].left}%`, width: `${lay[n].width}%` }} />)}
          </div>
        </div>
        {v && <i className="tl-head" style={{ left: `calc(40px + (100% - 40px) * ${head / 100})` }} aria-hidden="true" />}
      </div>
    </div>
  )
}
