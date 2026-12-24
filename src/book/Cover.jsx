// The folder version's title screen, like the start screen of Louie's game: his name as the title,
// his photo framed as "Player 1", a short intro and a menu (Press start opens the file).
// Opening it (opening.js): he steps out of the portrait, a portal opens on the ground and he jumps in.
// The class names .cover, .front and .photo are what portal.js and opening.js look for.
import { useEffect, useSyncExternalStore } from 'react'
import { profile, chapters } from '../content.js'
import { PAGES, hashFor } from './book.js'
import { subscribe, snapshot } from './hud.js'
import * as sound from '../sound.js'
import { leave } from '../portal.js'
import Land from './Land.jsx'

export default function Cover({ stageRef, bookRef, coverRef, photoRef, ringRef, onOpen, hint }) {
  // Continue: back to the last page reached (hud.js), past the first one. Opening reads the hash.
  const { last } = useSyncExternalStore(subscribe, snapshot)
  const { sound: sfxOn, music } = useSyncExternalStore(sound.subscribe, sound.snapshot)
  // The chiptune plays through the whole game while music is on (the cover stays mounted inside too).
  useEffect(() => { sound.playMusic(music); return () => sound.playMusic(false) }, [music])
  const resume = () => { history.replaceState(null, '', hashFor(last)); onOpen() }
  const start = () => { history.replaceState(null, '', location.pathname + location.search); onOpen() }
  return (
    <div className="stage" ref={stageRef}>
      <div className="book title-screen" ref={bookRef}>
        <Land />
        <canvas className="ring" ref={ringRef} width="36" height="36" aria-hidden="true" />
        <div className="cover" ref={coverRef}>
          <div className="front">
            <header className="title-head">
              <p className="title-kicker">A portfolio you can play</p>
              <h1 className="name">{profile.name.split(' ').map((w) => <span key={w}>{w}</span>)}</h1>
            </header>
            <div className="title-body">
              {/* The whole portrait also starts the game. */}
              <figure className="player" onClick={onOpen}>
                <div className="photo">
                  <img ref={photoRef} src={profile.photo.src} alt={profile.photo.alt}
                    width={profile.photo.width} height={profile.photo.height} />
                </div>
                <figcaption>Player 1</figcaption>
              </figure>
              <div className="title-side">
                <p className="pitch">Computer engineer. {profile.pitch}</p>
                <nav className="title-menu" aria-label="Start" onFocus={sound.sfx.tick} onPointerOver={(e) => { if (e.target.closest('button') !== e.relatedTarget?.closest('button')) sound.sfx.tick() }}>
                  {last > 0 ? <>
                    <button type="button" className="open-btn" onClick={resume}>Continue <small>Lv {last + 1}, {chapters.find((c) => c.id === PAGES[last]).nav}</small></button>
                    <button type="button" onClick={start}>New game</button>
                  </> : <button type="button" className="open-btn" onClick={onOpen}>Press start</button>}
                  <button type="button" onClick={() => leave('classic')}>Classic site</button>
                  <button type="button" aria-pressed={sfxOn} onClick={sound.toggleSound}>Sound {sfxOn ? 'on' : 'off'}</button>
                  <button type="button" aria-pressed={music} onClick={sound.toggleMusic}>Music {music ? 'on' : 'off'}</button>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="hint" hidden={!hint}>Press start or Enter. Inside, use the dialog, the arrow keys, scroll or swipe. Esc goes back to this screen.</p>
    </div>
  )
}
