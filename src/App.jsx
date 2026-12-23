import { lazy, Suspense } from 'react'
import { getMode } from './mode.js'
import Flat from './flat/Flat.jsx'

// The 3D folder (and three.js with it) only downloads when someone picks it.
const Book = lazy(() => import('./book/Book.jsx'))

export default function App() {
  return getMode() === '3d' ? <Suspense fallback={null}><Book /></Suspense> : <Flat />
}
