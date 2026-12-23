import { lazy, Suspense, useEffect, useState } from 'react'
import { getMode } from './mode.js'
import Flat from './flat/Flat.jsx'

// The interactive folder (and three.js with it) only downloads when someone picks it.
const Book = lazy(() => import('./book/Book.jsx'))

export default function App() {
  const [mode, setMode] = useState(getMode)
  // switchTo() in mode.js swaps the version without a reload, so the transition can run across it.
  useEffect(() => {
    const on = (e) => setMode(e.detail)
    addEventListener('mode:set', on)
    return () => removeEventListener('mode:set', on)
  }, [])
  return mode === 'folder' ? <Suspense fallback={null}><Book /></Suspense> : <Flat />
}
