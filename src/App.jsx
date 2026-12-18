import { useEffect, useState } from 'react'
import { projects } from './content.js'
import Pages from './book/Pages.jsx'
import { CaseDialog } from './work.jsx'
import { ViewportVisual } from './visuals.jsx'

// Deep links: #work/<project id> opens that case study.
const projectFromHash = () => projects.find((p) => location.hash === `#work/${p.id}`) ?? null

export default function App() {
  const [open, setOpen] = useState(projectFromHash)

  useEffect(() => {
    if (open) history.replaceState(null, '', `#work/${open.id}`)
    else if (location.hash.startsWith('#work/')) history.replaceState(null, '', location.pathname + location.search)
  }, [open])

  return (
    <>
      <Pages page={0} onOpen={setOpen} room={<ViewportVisual />} className="stacked" />
      {open && <CaseDialog project={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
