// The closed folder lying on a desk: Louie's photo taped to the cover, his name, and "Open the file".
// Behind the cover, the first sheet holds the pixel portal the guide jumps into (opening.js).
import { profile } from '../content.js'
import { useRef } from 'react'
import Desk from './Desk.jsx'

export default function Cover({ stageRef, bookRef, coverRef, photoRef, ringRef, onOpen, hint }) {
  const pressed = useRef(false)
  // A press on the cover can be released over another part of the 3D folder (the hit test shifts
  // between press and release), and then the click lands on .book, not the cover. Still open.
  const onBook = (e) => { if (pressed.current && !e.target.closest('.cover')) onOpen(); pressed.current = false }
  return (
    <div className="stage" ref={stageRef}>
      <div className="book" ref={bookRef} onClick={onBook}>
        <Desk />
        <div className="back" />
        <div className="leaf page1">
          <div className="face front"><canvas className="ring" ref={ringRef} width="36" height="36" aria-hidden="true" /></div>
        </div>
        <div className="leaf cover" ref={coverRef}>
          {/* The whole cover opens the file on click; the button is its keyboard way in. */}
          <div className="face front" onClick={onOpen} onPointerDown={() => { pressed.current = true }}>
            <div className="photo">
              <img ref={photoRef} src={profile.photo.src} alt={profile.photo.alt}
                width={profile.photo.width} height={profile.photo.height} />
            </div>
            <h1 className="name">{profile.name.split(' ').map((w) => <span key={w}>{w}</span>)}</h1>
            <p className="pitch">Computer engineer. {profile.pitch}</p>
            <button type="button" className="open-btn">Open the file</button>
          </div>
          <div className="face rev" />
        </div>
      </div>
      <p className="hint" hidden={!hint}>Open the file, then use the dialog, the arrow keys, scroll or swipe. Esc closes the file.</p>
    </div>
  )
}
