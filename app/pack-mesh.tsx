'use client'
/* eslint-disable react-hooks/immutability -- approved signature tear updates the shader uniform in the frame loop */
import { useMemo, useRef, useLayoutEffect, type MutableRefObject } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { TextureLoader, type Group, MathUtils } from 'three'
import { createFoilPackGeometry, type PackQuality } from './pack-geometry'
import { movement, type PackId } from './pack-look'

// The foil map already contains a photographed key light. Add moving softbox
// reflections in display space only, so the printed art retains its contrast.
const vertexShader = `
varying vec2 coord;
varying vec3 norm;
void main(){
 coord=uv;
 norm=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader = `
uniform sampler2D foil;
uniform float obsidian,sidePart,progress;
varying vec2 coord;
varying vec3 norm;
float strip(float x,float w){return exp(-x*x/(w*w));}
void main(){
 float seam=coord.y-.915+.008*sin(34.*coord.x)+.003*sin(120.*coord.x);
 if(sidePart*seam<0.)discard;
 vec3 c=texture2D(foil,coord).rgb;
 vec3 n=normalize(norm);
 float u=coord.x,v=coord.y;
 float x=u+.36*v+1.48*n.x+.32*n.y;
 float spec=.15*strip(x-.43,.108)+.075*strip(x-1.,.045);
 float edge=pow(1.-abs(n.z),1.55);
 vec3 light=vec3(1.,.956,.90)*(spec+.34*edge);
 vec3 prism=.52+.48*cos(vec3(.1,1.94,4.2)+7.*x+3.*v);
 float ribbon=strip(x-1.16,.12)+.8*strip(x-.24,.065);
 float band=1.-smoothstep(.052,.092,abs(v-.258-.265*(u-.5)));
 float violet=strip(x-.44,.19)+.60*strip(x-1.38,.12);
 float blue=strip(x-1.12,.135)+.55*strip(x-.10,.10);
 light+=obsidian*(1.-.90*band)*(.45*ribbon*prism+vec3(.52,.13,1.)*violet+vec3(.02,.49,1.)*blue+.80*edge*vec3(.68,.48,1.));
 c+=light*(1.-c)*(.42+1.22*c.g);
 if(sidePart!=0.)c+=vec3(1.,.65,.24)*strip(seam,.012)*sin(progress*3.14159);
 gl_FragColor=vec4(c,1.-smoothstep(.58,1.,progress));
}`
export type Aim = { x: number; y: number; active: boolean }
export function PackMesh({
  id,
  quality,
  aim,
  reduced,
  opening,
  ready,
}: {
  id: PackId
  quality: PackQuality
  aim: MutableRefObject<Aim>
  reduced: boolean
  opening: boolean
  ready: () => void
}) {
  const root = useRef<Group>(null),
    cap = useRef<Group>(null),
    body = useRef<Group>(null)
  const geometry = useMemo(() => createFoilPackGeometry(quality), [quality])
  const texture = useLoader(TextureLoader, '/games/sam-foil/' + id + '.webp')
  const progress = useMemo(() => ({ value: 0 }), [])
  const start = useRef<number | null>(null)
  const [phase, period, yaw, roll] = movement[id]
  useLayoutEffect(() => {
    ready()
  }, [ready])
  useFrame(({ clock }, dt) => {
    const g = root.current
    if (!g) return
    const t = clock.elapsedTime
    if (start.current === null) start.current = t
    const p = reduced || opening ? 0 : (2 * Math.PI * t) / period + phase
    const { x, y, active } = aim.current
    const hover = active && !reduced && !opening
    const smooth = reduced ? 1 : 1 - Math.exp(-10 * dt)
    g.position.y =
      reduced || opening
        ? 0
        : 0.027 * Math.sin(p) + 0.005 * Math.sin(1.51 * p + phase)
    g.rotation.y +=
      ((hover ? 0.27 * x : yaw + 0.035 * Math.sin(0.82 * p)) - g.rotation.y) *
      smooth
    g.rotation.x +=
      ((hover ? 0.16 * y : 0.018 * Math.cos(0.86 * p)) - g.rotation.x) * smooth
    g.rotation.z = roll + (reduced ? 0 : 0.013 * Math.sin(0.72 * p))
    if (opening && cap.current && body.current) {
      const k = MathUtils.smoothstep(t - start.current, 0.11, 0.95)
      progress.value = k
      cap.current.position.set(0.12 * k, 0.094 * k, 0.07 * k)
      cap.current.rotation.set(-0.45 * k, 0, 0.105 * k)
      body.current.position.y = -0.11 * k
      body.current.rotation.x = 0.24 * k
    }
  })
  function piece(part: number) {
    return (
      <mesh geometry={geometry}>
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent={opening}
          uniforms={{
            foil: { value: texture },
            obsidian: { value: id === 'python' ? 1 : 0 },
            sidePart: { value: part },
            progress,
          }}
        />
      </mesh>
    )
  }
  return (
    <group ref={root} rotation={[0, yaw, roll]}>
      {opening ? (
        <>
          <group ref={cap}>{piece(1)}</group>
          <group ref={body}>{piece(-1)}</group>
        </>
      ) : (
        piece(0)
      )}
    </group>
  )
}
