import { lazy, Suspense } from 'react'
import { getMode } from './mode.js'
import Flat from './flat/Flat.jsx'

// The interactive folder (and three.js with it) only downloads when someone picks it.
const Book = lazy(() => import('./book/Book.jsx'))

export default function App() {
  return getMode() === 'folder' ? <Suspense fallback={null}><Book /></Suspense> : <Flat />
}
