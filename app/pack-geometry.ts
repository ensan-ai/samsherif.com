import { BufferGeometry, Float32BufferAttribute } from 'three'
export type PackQuality = 'high' | 'low'
const sat = (v: number) => Math.max(0, Math.min(1, v))
export function createFoilPackGeometry(quality: PackQuality = 'high') {
  const n = quality === 'high' ? 128 : 80,
    m = quality === 'high' ? 88 : 56
  const xyz: number[] = [],
    uv: number[] = [],
    tri: number[] = []
  const stride = n + 1,
    face = stride * (m + 1)
  for (const s of [1, -1]) {
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m,
          x = u - 0.5,
          h = Math.min(v, 1 - v)
        const rim = Math.cos(2 * Math.PI * 32 * u)
        const end = 1 - sat((h - 0.046) / 0.025)
        const inner = sat((h - 0.064) / 0.43)
        const e = Math.min(u, 1 - u)
        const fullness =
          Math.sqrt(1 - (1 - inner) ** 4) * Math.sqrt(1 - (1 - 2 * e) ** 8)
        const crease =
          Math.cos(94 * (e + 0.12 * h)) * Math.exp(-18 * e) * 0.009 +
          Math.sin(53 * (h - 0.066) - 11 * x * x) *
            Math.exp(-16 * Math.abs(h - 0.066)) *
            0.008
        const z =
          0.0025 + fullness * (0.082 + crease + 0.002 * Math.sin(7 * u + 5 * v))
        xyz.push(
          x * (1 - 0.042 * Math.sin(Math.PI * v) ** 0.48),
          (v - 0.5) * 1.66 +
            end * (0.003 * rim + 0.013 * x * (v > 0.5 ? 1 : -1)),
          s * z + end * 0.002 * rim,
        )
        uv.push(u, v)
        if (i < n && j < m) {
          const a = j * stride + i + (s === 1 ? 0 : face),
            b = a + 1,
            c = a + stride,
            d = c + 1
          if (s === 1) tri.push(a, b, c, b, d, c)
          else tri.push(a, c, b, b, c, d)
        }
      }
  }
  // Wind the narrow edge strip around the full perimeter.
  const join = (a: number, b: number) =>
    tri.push(a, a + face, b, b, a + face, b + face)
  for (let i = 0; i < n; i++) {
    join(i, i + 1)
    join(face - 1 - i, face - 2 - i)
  }
  for (let j = 0; j < m; j++) {
    join((j + 1) * stride, j * stride)
    join(j * stride + n, (j + 1) * stride + n)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}
