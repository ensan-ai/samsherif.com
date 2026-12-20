'use client'
import PackFallback from './pack-fallback'
import { useEffect, useState, type ComponentType } from 'react'
import type { PackQuality } from './pack-geometry'
import { PACK_IDS, type PackId } from './pack-look'

type Stage = {
  detectPackQuality: () => PackQuality | 'none'
  PackObject: ComponentType<{ id: PackId; quality: PackQuality | 'none' }>
  PackTear: ComponentType<{ id: PackId; quality: PackQuality | 'none' }>
}

export function asPackId(id: string): PackId {
  return PACK_IDS.includes(id as PackId) ? (id as PackId) : 'html'
}

function useStage() {
  const [stage, setStage] = useState<Stage | null>(null)
  const [quality, setQuality] = useState<PackQuality | 'none' | 'pending'>(
    'pending',
  )
  useEffect(() => {
    let live = true
    import('./pack-stage').then((mod) => {
      if (!live) return
      setStage(mod)
      setQuality(mod.detectPackQuality())
    })
    return () => {
      live = false
    }
  }, [])
  return { stage, quality }
}

export default function PackVolume({ id }: { id: string }) {
  const { stage, quality } = useStage()
  if (!stage || quality === 'pending')
    return (
      <div className="pack-object">
        <PackFallback id={asPackId(id)} />
      </div>
    )
  const PackObject = stage.PackObject
  return <PackObject id={asPackId(id)} quality={quality} />
}

export function PackOpenTear({ id }: { id: string }) {
  const { stage, quality } = useStage()
  if (!stage || quality === 'pending')
    return <div className="pack-object pack-object--tear" />
  const PackTear = stage.PackTear
  return <PackTear id={asPackId(id)} quality={quality} />
}
