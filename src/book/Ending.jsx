// The game's ending: Next on the last page rolls the credits over the title screen's night sky,
// then offers Get in touch, Play again (the title screen) or the classic site. Only real content:
// his name, the pages ("levels"), the achievements earned and his tools.
// A native <dialog>, so Book ignores keys while it's open and Esc closes it.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { profile, chapters, tools } from '../content.js'
import { PAGES } from './book.js'
import { ACHIEVEMENTS, subscribe, snapshot, achieve } from './hud.js'
import { sfx } from '../sound.js'
import Land from './Land.jsx'

const levels = PAGES.map((id) => chapters.find((c) => c.id === id).title)
const allTools = [...new Set(Object.values(tools).flat())].join(', ')

export default function Ending({ open, onDone }) {
  const ref = useRef(null)
  const { earned } = useSyncExternalStore(subscribe, snapshot)
  // Closed here first, so the dialog hands focus back before Get in touch moves it to the form.
  const pick = (to) => { ref.current.close(); onDone(to) }

  useEffect(() => {
    const d = ref.current
    if (open && !d.open) {
      d.showModal()
      sfx.chime()
      achieve('finish')
    } else if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog className="ending" ref={ref} aria-labelledby="end-title" onClose={() => onDone(null)}>
      <Land />
      <div className="end-in">
        <div className="roll">
          <h2 id="end-title" className="name">The end</h2>
          <dl>
            <dt>Starring</dt><dd>{profile.name}</dd>
            <dt>Levels cleared</dt>{levels.map((t) => <dd key={t}>{t}</dd>)}
            <dt>Achievements</dt><dd>{earned.length} of {Object.keys(ACHIEVEMENTS).length}</dd>
            <dt>Tools of the trade</dt><dd>{allTools}</dd>
          </dl>
          <p className="thanks">Thanks for playing!</p>
        </div>
        <nav className="title-menu end-menu" aria-label="After the ending">
          <button type="button" onClick={() => pick('contact')}>Get in touch</button>
          <button type="button" onClick={() => pick('again')}>Play again</button>
          <button type="button" onClick={() => pick('classic')}>Classic site</button>
        </nav>
      </div>
    </dialog>
  )
}
