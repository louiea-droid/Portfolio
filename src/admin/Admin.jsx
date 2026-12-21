// The admin: edit content.json, upload media, publish (a commit on GitHub; Vercel rebuilds), read messages.
import { useEffect, useId, useState } from 'react'
import { upload } from '@vercel/blob/client'
import { PROJECT, newProject, MODEL, newModel, REEL, EXPERIENCE, QUOTES, TOOLS, PROFILE, tidy } from './fields.js'

async function api(op, { method = 'GET', body, query = '' } = {}) {
  const r = await fetch(`/api/admin?op=${op}${query}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body && JSON.stringify(body),
  })
  const json = await r.json().catch(() => ({ error: `The server answered ${r.status}. (npm run dev has no /api: use npx vercel dev.)` }))
  if (!r.ok) throw Object.assign(new Error(json.error || `Error ${r.status}`), { status: r.status })
  return json
}

const SECTIONS = [
  ['projects', 'Projects'],
  ['models3d', '3D page'],
  ['reel', 'Photo reel'],
  ['experience', 'Experience'],
  ['quotes', 'Quotes'],
  ['tools', 'Tools'],
  ['profile', 'Profile and About'],
  ['inbox', 'Inbox'],
]

export default function Admin() {
  const [phase, setPhase] = useState('checking')
  useEffect(() => {
    api('me').then(() => setPhase('ready'), () => setPhase('login'))
  }, [])
  if (phase === 'checking') return <main className="center"><p className="muted">Checking your login...</p></main>
  if (phase === 'login') return <Login onDone={() => setPhase('ready')} />
  return <Editor onLogout={() => api('logout', { method: 'POST' }).finally(() => setPhase('login'))} />
}

function Login({ onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api('login', { method: 'POST', body: { password: new FormData(e.target).get('password') } })
      onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <main className="center">
      <form className="panel login" onSubmit={submit}>
        <h1 className="panel-title">Portfolio admin</h1>
        <label>Password<input name="password" type="password" autoComplete="current-password" required autoFocus /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
      </form>
    </main>
  )
}

function Editor({ onLogout }) {
  const [doc, setDoc] = useState(null) // what is on GitHub: { data, sha }
  const [draft, setDraft] = useState(null)
  const [section, setSection] = useState('projects')
  const [status, setStatus] = useState({ text: 'Loading content...' })
  const [busy, setBusy] = useState(false)
  const [unread, setUnread] = useState(0)

  const load = () =>
    api('content').then(
      (d) => { setDoc(d); setDraft(d.data); setStatus({}) },
      (e) => setStatus({ text: e.message, error: true }),
    )
  useEffect(() => {
    load()
    api('messages').then((m) => setUnread(m.messages.filter((x) => !x.read).length), () => {})
  }, [])

  const dirty = Boolean(doc) && JSON.stringify(draft) !== JSON.stringify(doc.data)
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  const update = (fn) => setDraft((d) => { const n = structuredClone(d); fn(n); return n })

  const publish = async () => {
    setBusy(true)
    setStatus({ text: 'Publishing...' })
    try {
      const d = await api('content', { method: 'PUT', body: { data: tidy(draft), sha: doc.sha } })
      setDoc(d)
      setDraft(d.data)
      setStatus({ text: 'Published. The site updates in about a minute.', ok: true })
    } catch (e) {
      setStatus({ text: e.message, error: true })
    }
    setBusy(false)
  }

  return (
    <div className="admin">
      <header className="bar">
        <strong className="panel-title">Portfolio admin</strong>
        <a href="/" target="_blank" rel="noreferrer">Open the site</a>
        <span className="spacer" />
        <p className={`status${status.error ? ' error' : ''}${status.ok ? ' ok' : ''}`} role="status">{status.text}</p>
        {dirty && <button onClick={() => { setDraft(doc.data); setStatus({}) }} disabled={busy}>Discard changes</button>}
        <button className="primary" onClick={publish} disabled={!dirty || busy}>{dirty ? 'Publish' : 'Published'}</button>
        <button onClick={onLogout}>Log out</button>
      </header>
      <nav className="sections" aria-label="Sections">
        {SECTIONS.map(([id, label]) => (
          <button key={id} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
            {label}{id === 'inbox' && unread > 0 && <span className="badge">{unread}</span>}
          </button>
        ))}
      </nav>
      <main className="work">
        {section === 'inbox' ? <Inbox onUnread={setUnread} />
          : !draft ? (status.error && <section className="panel"><p className="error" role="alert">{status.text}</p><button onClick={load}>Try again</button></section>)
            : <Section id={section} draft={draft} update={update} />}
      </main>
    </div>
  )
}

function Section({ id, draft, update }) {
  if (id === 'projects') {
    return <Collection items={draft.projects} title="Projects" make={newProject} update={(fn) => update((d) => fn(d.projects))}
      label={(p) => `${p.name || 'New project'}`} hint={(p) => p.chapter}
      spec={() => PROJECT} />
  }
  if (id === 'models3d') {
    return <Collection items={draft.models3d} title="3D page (tabs, in order)" make={newModel} update={(fn) => update((d) => fn(d.models3d))}
      label={(m) => m.name || 'New entry'} hint={(m) => m.kind}
      spec={(m) => MODEL[m.kind]}
      onKind={(m, kind) => {
        // Keep only the fields the new kind has.
        const keep = new Set(MODEL[kind].map(([k]) => k))
        return { ...Object.fromEntries(Object.entries(m).filter(([k]) => keep.has(k))), kind, ...(kind === 'parts' && !m.tour && { parts: [], tour: { intro: '', apart: '', outro: '' } }) }
      }} />
  }
  const box = (title, body) => <section className="panel"><h2 className="panel-title">{title}</h2>{body}</section>
  if (id === 'reel') return box('Photo reel', <Fields spec={REEL} value={draft.reel} set={(k, v) => update((d) => { d.reel[k] = v })} />)
  if (id === 'experience') return box('Experience (newest first)', <Rows spec={EXPERIENCE} value={draft.experience} set={(v) => update((d) => { d.experience = v })} />)
  if (id === 'quotes') return box('Quotes (real ones only; hidden while empty)', <Rows spec={QUOTES} value={draft.quotes} set={(v) => update((d) => { d.quotes = v })} />)
  if (id === 'tools') return box('Tools on each page', <Fields spec={TOOLS} value={draft.tools} set={(k, v) => update((d) => { d.tools[k] = v })} />)
  return (
    <>
      {box('Profile', <Fields spec={PROFILE} value={draft.profile} set={(k, v) => update((d) => { d.profile[k] = v })} />)}
      {box('About me', <Fields spec={[['text', 'About text (a blank line between paragraphs)', 'paras']]} value={draft.about} set={(k, v) => update((d) => { d.about[k] = v })} />)}
    </>
  )
}

// A list on the left, the picked item's form on the right.
function Collection({ items, title, make, update, label, hint, spec, onKind }) {
  const [pick, setPick] = useState(0)
  const i = Math.min(pick, items.length - 1)
  const item = items[i]
  const move = (to) => { update((list) => list.splice(to, 0, ...list.splice(i, 1))); setPick(to) }
  return (
    <div className="collection">
      <section className="panel list">
        <h2 className="panel-title">{title}</h2>
        <ol>
          {items.map((x, n) => (
            <li key={n}><button aria-current={n === i ? 'true' : undefined} onClick={() => setPick(n)}>{label(x)}<small>{hint(x)}</small></button></li>
          ))}
        </ol>
        <button onClick={() => { update((list) => list.push(make())); setPick(items.length) }}>Add</button>
      </section>
      {item && (
        <section className="panel">
          <div className="row-tools">
            <button onClick={() => move(i - 1)} disabled={i === 0}>Move up</button>
            <button onClick={() => move(i + 1)} disabled={i === items.length - 1}>Move down</button>
            <button className="danger" onClick={() => { if (confirm(`Remove "${label(item)}"?`)) { update((list) => list.splice(i, 1)); setPick(Math.max(0, i - 1)) } }}>Remove</button>
          </div>
          <Fields key={i} spec={spec(item)} value={item} file={item.file}
            set={(k, v) => update((list) => { list[i] = k === 'kind' && onKind ? onKind(list[i], v) : { ...list[i], [k]: v } })} />
        </section>
      )}
    </div>
  )
}

function Fields({ spec, value = {}, set, file }) {
  return (
    <div className="fields">
      {spec.map(([k, label, type, extra]) => (
        <Field key={k} label={label} type={type} extra={extra} value={value[k]} set={(v) => set(k, v)} file={file} />
      ))}
    </div>
  )
}

function Field({ label, type = 'text', extra, value, set, file }) {
  if (type === 'rows') return <fieldset><legend>{label}</legend><Rows spec={extra} value={value ?? []} set={set} file={file} /></fieldset>
  if (type === 'group') return <fieldset><legend>{label}</legend><Fields spec={extra} value={value ?? {}} set={(k, v) => set({ ...value, [k]: v })} /></fieldset>
  if (type === 'pairs') {
    const spec = [[0, extra[0]], [1, extra[1]]]
    return <fieldset><legend>{label}</legend><Rows spec={spec} value={value ?? []} set={set} blank={() => ['', '']} /></fieldset>
  }
  return (
    <label className={type === 'area' || type === 'lines' || type === 'paras' ? 'wide' : undefined}>
      {label}
      <Input type={type} extra={extra} value={value} set={set} file={file} />
    </label>
  )
}

function Input({ type, extra, value, set, file }) {
  if (type === 'area') return <textarea rows={4} value={value ?? ''} onChange={(e) => set(e.target.value)} />
  if (type === 'lines') return <textarea rows={5} value={(value ?? []).join('\n')} onChange={(e) => set(e.target.value.split('\n'))} />
  if (type === 'paras') return <textarea rows={10} value={(value ?? []).join('\n\n')} onChange={(e) => set(e.target.value.split(/\n\s*\n/))} />
  if (type === 'select') return <select value={value ?? ''} onChange={(e) => set(e.target.value)}>{extra.map((o) => <option key={o} value={o}>{o || '(none)'}</option>)}</select>
  if (type === 'number') return <input type="number" min="0" value={value ?? ''} onChange={(e) => set(e.target.value === '' ? '' : Number(e.target.value))} />
  if (type === 'file') return <FileInput accept={extra} value={value} set={set} />
  if (type === 'node') return <NodeInput value={value} set={set} file={file} />
  return <input value={value ?? ''} onChange={(e) => set(e.target.value)} />
}

function Rows({ spec, value, set, file, blank = () => ({}) }) {
  const edit = (fn) => { const n = structuredClone(value); fn(n); set(n) }
  return (
    <div className="rows">
      {value.map((row, i) => (
        <div className="row" key={i}>
          {spec.map(([k, label, type, extra]) => (
            <label key={k} className={type === 'area' ? 'wide' : undefined}>
              {label}
              <Input type={type} extra={extra} value={row[k]} file={file} set={(v) => edit((n) => { n[i][k] = v })} />
            </label>
          ))}
          <div className="row-tools">
            <button onClick={() => edit((n) => n.splice(i - 1, 0, ...n.splice(i, 1)))} disabled={i === 0} aria-label="Move up">Up</button>
            <button onClick={() => edit((n) => n.splice(i + 1, 0, ...n.splice(i, 1)))} disabled={i === value.length - 1} aria-label="Move down">Down</button>
            <button className="danger" onClick={() => edit((n) => n.splice(i, 1))}>Remove</button>
          </div>
        </div>
      ))}
      <button onClick={() => edit((n) => n.push(blank()))}>Add</button>
    </div>
  )
}

// A URL field with an upload button: the file goes straight from the browser to Vercel Blob.
function FileInput({ accept, value, set }) {
  const [state, setState] = useState('')
  const send = async (f) => {
    if (!f) return
    setState(`Uploading ${f.name}...`)
    try {
      const blob = await upload(`work/${f.name.replace(/[^\w.-]+/g, '-')}`, f, {
        access: 'public',
        handleUploadUrl: '/api/admin?op=upload',
        onUploadProgress: ({ percentage }) => setState(`Uploading ${f.name}: ${Math.round(percentage)}%`),
      })
      set(blob.url)
      setState('')
    } catch (e) {
      setState(e.message)
    }
  }
  const image = /\.(jpe?g|png|webp|gif|avif)$/i.test(value ?? '')
  return (
    <span className="file">
      {image && <img src={value} alt="" />}
      <input value={value ?? ''} onChange={(e) => set(e.target.value)} placeholder="/work/x.webp or https://..." />
      <span className="upload">Upload<input type="file" accept={accept} onChange={(e) => { send(e.target.files[0]); e.target.value = '' }} /></span>
      {state && <small role="status">{state}</small>}
    </span>
  )
}

// A part's node name, picked from the names inside the assembly's .glb.
function NodeInput({ value, set, file }) {
  const [names, setNames] = useState([])
  const listId = useId()
  const read = async () => {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
    const gltf = await new GLTFLoader().loadAsync(file)
    const found = new Set()
    gltf.scene.traverse((o) => o !== gltf.scene && o.name && found.add(o.name))
    setNames([...found])
  }
  return (
    <span className="file">
      <input value={value ?? ''} onChange={(e) => set(e.target.value)} list={names.length ? listId : undefined} />
      {file && !names.length && <button type="button" onClick={read}>Read names from the model</button>}
      {names.length > 0 && <datalist id={listId}>{names.map((n) => <option key={n} value={n} />)}</datalist>}
    </span>
  )
}

function Inbox({ onUnread }) {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const show = (messages) => { setList(messages); onUnread(messages.filter((m) => !m.read).length) }
  useEffect(() => {
    api('messages').then((m) => show(m.messages), (e) => setError(e.message))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const mark = async (m) => {
    await api('messages', { method: 'PATCH', body: { id: m.id, read: !m.read } })
    show(list.map((x) => (x.id === m.id ? { ...x, read: !m.read } : x)))
  }
  const remove = async (m) => {
    if (!confirm(`Delete the message from ${m.name}?`)) return
    await api('messages', { method: 'DELETE', query: `&id=${encodeURIComponent(m.id)}` })
    show(list.filter((x) => x.id !== m.id))
  }
  return (
    <section className="panel">
      <h2 className="panel-title">Inbox</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {list && !list.length && <p className="muted">No messages yet. They show up here when someone uses the contact form.</p>}
      <ul className="messages">
        {list?.map((m) => (
          <li key={m.id} className={m.read ? 'read' : undefined}>
            <p className="from"><strong>{m.name}</strong> <a href={`mailto:${m.email}`}>{m.email}</a> <time dateTime={m.at}>{new Date(m.at).toLocaleString()}</time></p>
            <p className="body">{m.message}</p>
            <div className="row-tools">
              <a className="button" href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message')}`}>Reply</a>
              <button onClick={() => mark(m)}>{m.read ? 'Mark unread' : 'Mark read'}</button>
              <button className="danger" onClick={() => remove(m)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
