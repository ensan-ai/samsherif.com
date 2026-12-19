'use client'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { brands, defaultBand } from './brands'

export default function LogoBand({
  ar,
  settings = defaultBand,
}: {
  ar: boolean
  settings?: typeof defaultBand
}) {
  const [paused, pause] = useState(false)
  const group = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(0)
  const list = Object.entries(brands).filter(([id]) => !settings.hidden.includes(id))
  useEffect(() => {
    const el = group.current
    if (!el) return
    const observer = new ResizeObserver(() => setSize(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [list.length, settings.visible])
  if (!settings.visible || !list.length) return null
  const motion = list.length >= 6
  const label = ar ? 'أدوات ومنصات' : 'Tools & platforms'
  return (
    <section className="logoBand" aria-label={label}>
      <div className="bandTitle">
        <span>{label}</span>
        {motion && (
          <button
            type="button"
            aria-label={
              ar
                ? paused
                  ? 'تشغيل حركة الشعارات'
                  : 'إيقاف حركة الشعارات'
                : paused
                  ? 'Play logo strip'
                  : 'Pause logo strip'
            }
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        )}
      </div>
      <div
        tabIndex={0}
        role="group"
        aria-label={label}
        className={'bandView' + (motion ? '' : ' compact')}
        dir="ltr"
      >
        <div
          className={'bandTrack' + (paused ? ' stopped' : '')}
          style={{ animationDuration: (size || list.length * 192) / settings.speed + 's' }}
        >
          {[0, 1].map((i) => (
            <div className="bandGroup" key={i} aria-hidden={!!i} ref={i === 0 ? group : null}>
              {list.map(([id, name]) => (
                <span key={id} title={name}>
                  <img width="31" height="31" alt="" src={'/brands/' + id + '.svg'} />
                  {name}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
