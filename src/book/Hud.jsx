// The game HUD: the level you're on, its name and an EXP bar that fills as you visit pages, plus
// achievement pop-ups (hud.js). The .crumb element also carries data-phase for portal.js.
import { useEffect, useSyncExternalStore } from 'react'
import { PAGES } from './book.js'
import { subscribe, snapshot, visit, achieve } from './hud.js'
import * as sound from '../sound.js'

export default function Hud({ phase, page, title, className }) {
  const { exp, toast } = useSyncExternalStore(subscribe, snapshot)
  const { sound: on, music } = useSyncExternalStore(sound.subscribe, sound.snapshot)
  const open = phase === 'open'

  useEffect(() => { if (open) { visit(page); sound.sfx.blip() } }, [open, page])
  useEffect(() => { if (phase === 'opening') sound.sfx.start() }, [phase])
  useEffect(() => {
    const onPresent = (e) => { if (e.detail?.id) achieve('project') }
    const onPart = (e) => { if (e.detail) achieve('parts') }
    addEventListener('guide:present', onPresent)
    addEventListener('room:part', onPart)
    return () => { removeEventListener('guide:present', onPresent); removeEventListener('room:part', onPart) }
  }, [])

  return (
    <>
      <p data-phase={phase} className={className}>
        {phase !== 'closed' && <>
          <b className="hud-lv">Lv {page + 1}</b><span className="hud-title">{title}</span>
          <span className="hud-exp" role="img" aria-label={`${Math.round(exp * PAGES.length)} of ${PAGES.length} pages visited`}>
            <span>EXP</span><i style={{ '--exp': exp }} />
          </span>
          <button type="button" className="hud-sound" aria-pressed={on} onClick={sound.toggleSound}>Sound {on ? 'on' : 'off'}</button>
          <button type="button" className="hud-sound" aria-pressed={music} onClick={sound.toggleMusic}>Music {music ? 'on' : 'off'}</button>
        </>}
      </p>
      <div className={`hud-toast${toast ? ' on' : ''}`} role="status">
        {toast && <><b>Achievement unlocked</b>{toast}</>}
      </div>
    </>
  )
}
