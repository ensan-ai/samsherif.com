'use client'
import { useCallback, useEffect, useState } from 'react'
import { api } from './account'
type Queue = {
  owner: boolean
  items: { id: string; kind: string; state: string; version: number; payload_json: string }[]
  settings: { seq: number; draft_json: string }
}
type Draft = {
  slug: string
  en: { title: string; summary: string }
  ar: { title: string; summary: string }
  slide: number
  tools: string[]
  goals: string[]
  [key: string]: unknown
}
type Layout = typeof import('../lib/content/studio').defaults
const blank: Draft = {
  slug: '',
  en: { title: '', summary: '' },
  ar: { title: '', summary: '' },
  slide: 0,
  tools: [],
  goals: [],
}
export default function Studio() {
  const [queue, set] = useState<Queue>(),
    [id, choose] = useState(''),
    [kind, type] = useState('tool')
  const [form, edit] = useState<Draft | Layout>(blank),
    [dirty, mark] = useState(false),
    [message, status] = useState(''),
    [busy, lock] = useState(false)
  const data = form as Draft
  const appearance = form as Layout
  const layout = id === 'layout'
  const row = queue?.items.find((x) => x.id === id)
  const base = layout ? queue?.settings.seq : row?.version
  function select(q: Queue, key: string) {
    const item = q.items.find((x) => x.id === key)
    edit(
      key === 'layout'
        ? JSON.parse(q.settings.draft_json)
        : item
          ? JSON.parse(item.payload_json)
          : blank,
    )
    type(item?.kind || 'tool')
    choose(key)
    mark(false)
  }
  useEffect(() => {
    api<Queue>('studio/content')
      .then(set)
      .catch(() => status('Studio access required.'))
  }, [])
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = ''
    }
    if (dirty) window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  async function act(action: string) {
    if (busy) return
    lock(true)
    status('')
    try {
      const seq = action === 'restore' ? Number(prompt('Revision number')) : undefined
      const r = layout
        ? await api('studio/layout/site', 'PUT', { data, publish: action === 'publish' }, base)
        : await api(
            'studio/content' + (id ? '/' + id : '') + (action === 'save' ? '' : '/' + action),
            id && action === 'save' ? 'PATCH' : 'POST',
            { data, kind, seq },
            base,
          )
      const q = await api<Queue>('studio/content')
      set(q)
      select(q, r.id || id)
      status('Recorded version ' + r.version)
    } catch (e) {
      status(
        String(e).includes('409')
          ? 'Conflict. Copy your changes and reload before editing.'
          : 'Action failed. Check the fields and permissions.',
      )
    } finally {
      lock(false)
    }
  }
  function update(value: Draft | Layout) {
    mark(true)
    edit(value)
  }
  if (!queue) return <main role="status">{message || '…'}</main>
  return (
    <main className="studio" dir="ltr">
      <h1>Studio</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (dirty) return
          try {
            const { id } = await api('imports', 'POST', {
              url: new FormData(e.currentTarget).get('url'),
              key: crypto.randomUUID(),
            })
            const q = await api<Queue>('studio/content')
            set(q)
            select(q, id)
          } catch {
            status('Import unavailable. Enter the draft manually.')
          }
        }}
      >
        <label>
          Import public URL
          <input name="url" type="url" required />
        </label>
        <button disabled={dirty}>Open draft</button>
      </form>
      {queue.owner && (
        <>
          {kind === 'reel' && data.slug && (
            <p>
              Short link: /r/{data.slug}{' '}
              <button type="button" onClick={() => navigator.clipboard.writeText(location.origin + '/r/' + data.slug)}>
                Copy short link
              </button>
            </p>
          )}
          {queue?.owner && (
            <button
              type="button"
              onClick={() =>
                fetch('/api/v1/studio/agent-tokens', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', 'x-sam-action': 'edit' },
                  body: '{}',
                })
                  .then((r) => r.json() as Promise<{ token?: string }>)
                  .then((x) =>
                    status(x.token ? 'Agent token created. Copy it now; it is shown once.' : 'Token unavailable'),
                  )
              }
            >
              Create agent draft token
            </button>
          )}
          <Health />
          <Moderation />
          <Campaigns />
        </>
      )}
      <div className="editor">
        <div>
          <label>
            Content
            <select
              value={id}
              disabled={busy}
              onChange={(e) => {
                if (!dirty || confirm('Discard unsaved changes?')) select(queue, e.target.value)
              }}
            >
              <option value="">New draft</option>
              {queue.owner && <option value="layout">Appearance</option>}
              {queue.items.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.state} · {JSON.parse(x.payload_json).slug}
                </option>
              ))}
            </select>
          </label>
          <p>
            {row?.state} · v{base || 0} {dirty ? '· Unsaved' : ''}
          </p>
          <p role="status">{message}</p>
        </div>
        <fieldset disabled={busy}>
          <legend>{layout ? 'Layout' : kind}</legend>
          {!id && (
            <label>
              Type
              <select value={kind} onChange={(e) => type(e.target.value)}>
                {['tool', 'guide', 'reel', 'resource', 'project', 'news', 'faq', 'service'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {!layout && (
            <>
              <label>
                Cover · single-frame WebP, up to 2 MiB
                <input
                  type="file"
                  accept="image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file || !confirm('Do you have the rights to publish this image?')) return
                    lock(true)
                    try {
                      const res = await fetch('/api/studio/media', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'image/webp',
                          'X-Sam-Action': 'edit',
                          'X-Media-Rights': 'confirmed',
                        },
                        body: file,
                      })
                      if (!res.ok) throw Error()
                      const result = (await res.json()) as { url: string }
                      update({ ...data, image: result.url })
                      status('Cover staged. Save your draft.')
                    } catch {
                      status('Upload failed. Check the size and WebP encoding.')
                    } finally {
                      lock(false)
                    }
                  }}
                />
              </label>
              {data.image ? (
                <button type="button" onClick={() => update({ ...data, image: undefined })}>
                  Remove cover from draft
                </button>
              ) : null}
              {[
                'slug',
                'url',
                'reel',
                'slide',
                'prompt',
                ...(kind === 'news' ? ['sourceDate', 'breakingUntil'] : []),
              ].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    value={String(data[k] ?? '')}
                    onChange={(e) =>
                      update({
                        ...data,
                        [k]:
                          ['slide', 'sourceDate', 'breakingUntil'].includes(k) && e.target.value
                            ? Number(e.target.value)
                            : e.target.value || undefined,
                      })
                    }
                  />
                </label>
              ))}
              {(['en', 'ar'] as const).map((l) => (
                <div key={l} dir={l === 'ar' ? 'rtl' : 'ltr'}>
                  <label>
                    {l} title
                    <input
                      value={data[l]?.title || ''}
                      onChange={(e) => update({ ...data, [l]: { ...data[l], title: e.target.value } })}
                    />
                  </label>
                  <label>
                    {l} summary
                    <textarea
                      value={data[l]?.summary || ''}
                      onChange={(e) => update({ ...data, [l]: { ...data[l], summary: e.target.value } })}
                    />
                  </label>
                  <h2>{data[l]?.title}</h2>
                  <p>{data[l]?.summary}</p>
                </div>
              ))}
              {kind === 'reel' &&
                queue.items
                  .filter((x) => x.kind === 'tool' && x.state === 'public')
                  .map((x) => (
                    <label key={x.id}>
                      <input
                        type="checkbox"
                        checked={data.tools.includes(x.id)}
                        onChange={(e) =>
                          update({
                            ...data,
                            tools: e.target.checked
                              ? [...data.tools, x.id]
                              : data.tools.filter((i: string) => i !== x.id),
                          })
                        }
                      />
                      {JSON.parse(x.payload_json).slug}
                    </label>
                  ))}
            </>
          )}
          {layout && (
            <>
              <label>
                Accent
                <input
                  type="color"
                  value={appearance.accent}
                  onChange={(e) => update({ ...appearance, accent: e.target.value })}
                />
              </label>
              <label>
                Slide seconds
                <input
                  type="number"
                  value={appearance.seconds}
                  onChange={(e) => update({ ...appearance, seconds: Number(e.target.value) })}
                />
              </label>
              <label>
                Sections in order
                <input
                  value={appearance.rows.join(',')}
                  onChange={(e) => update({ ...appearance, rows: e.target.value.split(',') })}
                />
              </label>
              <label>
                Logo strip
                <input
                  type="checkbox"
                  checked={appearance.band.visible}
                  onChange={(e) =>
                    update({ ...appearance, band: { ...appearance.band, visible: e.target.checked } })
                  }
                />
              </label>
              <label>
                Hidden logo IDs
                <input
                  value={appearance.band.hidden.join(',')}
                  onChange={(e) =>
                    update({
                      ...appearance,
                      band: {
                        ...appearance.band,
                        hidden: e.target.value ? e.target.value.split(',') : [],
                      },
                    })
                  }
                />
              </label>
            </>
          )}
          <div className="actions">
            <button onClick={() => act('save')}>Save draft</button>
            {id &&
              queue.owner &&
              (layout ? ['publish'] : ['publish', 'hide', 'restore']).map((x) => (
                <button key={x} disabled={dirty} onClick={() => act(x)}>
                  {x}
                </button>
              ))}
          </div>
        </fieldset>
      </div>
    </main>
  )
}
function Moderation() {
  const [items, set] = useState<{ id: string; state: string; body: string; reports: number }[]>([])
  const refresh = useCallback(
    () =>
      api<typeof items>('studio/submissions')
        .then(set)
        .catch(() => set([])),
    [],
  )
  useEffect(() => {
    refresh()
  }, [refresh])
  return (
    <details>
      <summary>Community review</summary>
      {items.map((x) => (
        <article key={x.id}>
          <p>{x.body}</p>
          <small>
            {x.state} · {x.reports} reports
          </small>
          <div className="actions">
            {['accepted', 'rejected', 'hidden'].map((state) => (
              <button
                key={state}
                onClick={() =>
                  api('studio/submissions/' + x.id + '/review', 'POST', { state }).then(refresh)
                }
              >
                {state}
              </button>
            ))}
          </div>
        </article>
      ))}
    </details>
  )
}
function Campaigns() {
  const [rows, set] = useState<
      {
        id: string
        state: string
        body: string
        topic: string
        locale: string
        period_key: string
        body_version: number
      }[]
    >([]),
    [error, status] = useState('')
  const refresh = useCallback(
    () =>
      api<typeof rows>('studio/campaigns')
        .then(set)
        .catch(() => status('Unavailable')),
    [],
  )
  useEffect(() => {
    refresh()
  }, [refresh])
  return (
    <details>
      <summary>Campaigns · simulation only</summary>
      <p role="status">{error}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          api('studio/campaigns', 'POST', Object.fromEntries(new FormData(e.currentTarget)))
            .then(refresh)
            .catch(() => status('Check date and duplicate periods'))
        }}
      >
        {Object.entries({
          topic: ['news', 'offers'],
          locale: ['en', 'ar'],
          cadence: ['daily', 'weekly'],
        }).map(([k, options]) => (
          <label key={k}>
            {k}
            <select name={k}>
              {options.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Local date
          <input type="date" name="date" required />
        </label>
        <label>
          Body
          <textarea name="body" required />
        </label>
        <button>Create draft</button>
      </form>
      {rows.map((x) => (
        <article key={x.id}>
          <h3>
            {x.topic} · {x.locale} · {x.period_key}
          </h3>
          <p>{x.body}</p>
          {x.state === 'draft' ? (
            <button
              onClick={() => {
                if (confirm('Lock this message and audience for simulation?'))
                  api('studio/campaigns/' + x.id + '/approve', 'POST', {
                    version: x.body_version,
                    confirm: true,
                  })
                    .then(refresh)
                    .catch(() => status('Approval failed'))
              }}
            >
              Approve
            </button>
          ) : (
            x.state
          )}
        </article>
      ))}
    </details>
  )
}
function Health() {
  const [status, set] = useState<{
    counts: Record<string, number>
    history: { at: number; action: string }[]
    seo: { slug: string; missing_en: number; missing_ar: number; missing_image: number }[]
  }>()
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open)
          api<NonNullable<typeof status>>('studio/health')
            .then(set)
            .catch(() => set(undefined))
      }}
    >
      <summary>Operations and SEO</summary>
      {!status ? (
        <p>Waiting for health data</p>
      ) : (
        <>
          <dl>
            {Object.entries(status.counts).map(([key, value]) => (
              <div key={key}>
                <dt>{key.replaceAll('_', ' ')}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <h3>Recent actions</h3>
          {status.history.map((x, i) => (
            <p key={i}>
              {new Date(x.at * 1000).toISOString()} · {x.action}
            </p>
          ))}
          <h3>V7 readiness</h3>
          <p>Ranked games, leaderboard and agent drafts stay local until flags are enabled on a hosted Worker.</p>
          <h3>Publication checks</h3>
          {status.seo.map((x) => (
            <p key={x.slug}>
              {x.slug} ·{' '}
              {[
                x.missing_en ? 'English' : '',
                x.missing_ar ? 'Arabic' : '',
                x.missing_image ? 'image' : '',
              ]
                .filter(Boolean)
                .join(', ') || 'Ready'}
            </p>
          ))}
        </>
      )}
    </details>
  )
}
