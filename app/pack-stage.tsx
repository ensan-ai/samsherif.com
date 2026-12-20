'use client'
import { Canvas } from '@react-three/fiber'
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  useCallback,
  type PointerEvent,
} from 'react'
import PackFallback from './pack-fallback'
import { PackMesh } from './pack-mesh'
import type { PackQuality } from './pack-geometry'
import type { PackId } from './pack-look'

let detected: PackQuality | 'none' | undefined
export function detectPackQuality(): PackQuality | 'none' {
  if (detected) return detected
  try {
    const context = document.createElement('canvas').getContext('webgl2')
    if (!context) return (detected = 'none')
    context.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    return (detected = 'none')
  }
  return (detected = (navigator.hardwareConcurrency || 8) <= 4 ? 'low' : 'high')
}
type Props = { id: PackId; quality: PackQuality | 'none' }
export function PackObject({
  id,
  quality,
  opening = false,
}: Props & { opening?: boolean }) {
  const holder = useRef<HTMLDivElement>(null)
  const aim = useRef({ x: 0, y: 0, active: false })
  const [visible, show] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const ready = useCallback(() => setLoaded(true), [])
  const [reduced, reduce] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => reduce(mq.matches)
    mq.addEventListener('change', update)
    const obs = new IntersectionObserver(([entry]) =>
      show(entry.isIntersecting),
    )
    if (holder.current) obs.observe(holder.current)
    return () => {
      obs.disconnect()
      mq.removeEventListener('change', update)
    }
  }, [])
  function move(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    aim.current = {
      x: (2 * (e.clientX - box.left)) / box.width - 1,
      y: 1 - (2 * (e.clientY - box.top)) / box.height,
      active: true,
    }
  }
  const reset = () => {
    aim.current.active = false
  }
  return (
    <div
      aria-hidden="true"
      ref={holder}
      className={'pack-object' + (opening ? ' pack-object--tear' : '')}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onPointerUp={reset}
    >
      {!loaded && <PackFallback id={id} />}
      {quality !== 'none' && (
        <Canvas
          orthographic
          camera={{ position: [0, 0, 500], near: 0.1, far: 1500, zoom: 1 }}
          dpr={quality === 'high' ? [1, 1.6] : 1}
          gl={{ alpha: true, antialias: true }}
          frameloop={!visible || reduced ? 'demand' : 'always'}
        >
          <Suspense fallback={null}>
            <Fit>
              <PackMesh
                id={id}
                quality={quality}
                aim={aim}
                reduced={reduced}
                opening={opening}
                ready={ready}
              />
            </Fit>
          </Suspense>
        </Canvas>
      )}
    </div>
  )
}
import { useThree } from '@react-three/fiber'
function Fit({ children }: { children: React.ReactNode }) {
  const size = useThree((s) => s.size)
  return (
    <group scale={Math.min(size.width / 1.18, size.height / 1.94, 2000)}>
      {children}
    </group>
  )
}
export function PackTear(props: Props) {
  return <PackObject {...props} opening />
}
