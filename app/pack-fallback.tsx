'use client'
import type { PackId } from './pack-look'

/** Reference foil pack still, used while WebGL loads or when it is unavailable. */
export default function PackFallback({ id }: { id: PackId }) {
  return (
    <img
      className="pack-fallback"
      src={`/games/sam-foil/${id}-still.webp`}
      alt=""
    />
  )
}
