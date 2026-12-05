import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { CONTENT, RING, partCentre, type LogoPart } from '../logo/parts'
import { clamp01, easeOutBack, smoothstep } from '../three/geometry'
import { rng } from '../three/palette'
import { glowTexture } from '../three/textures'
import {
  FOV,
  INK_PX,
  PAD,
  PLACEMENTS,
  RISE,
  ROUTES,
  SILK,
  T,
  UNIT,
  footprintOutline,
  padsOf,
  toWorld,
  type Fit,
  type Placement,
} from './stage'

/**
 * The loading sequence in 3D: the logo's eighteen parts are placed on a
 * board like an SMD assembly line, reflowed, powered, and then the camera
 * dives through the gold O onto the page.
 *
 * Everything is driven from one clock read every frame, so the sequence is
 * the same on every device, only smoother on faster ones.
 */

export interface LoaderSceneProps {
  fit: Fit
  /** The footprints are drawn; start the sequence */
  start: boolean
  bg: string
  /** Shaders are compiled and the first frame is on screen */
  onReady: () => void
  onTime: (t: number) => void
  /** Where the O is on screen and how far it has opened, in CSS pixels */
  onIris: (x: number, y: number, r: number) => void
  onReveal: () => void
  onDone: () => void
}

type Clock = { t: number; started: boolean; revealed: boolean; done: boolean }

const DEG = Math.PI / 180
const BEVEL = 2.2
const HEIGHTS = { brace: 20, line: 15, glyph: 9, ring: 26 }
const RING_TOP = (HEIGHTS.ring + 2 * BEVEL) / UNIT
const [RING_X, RING_Z] = toWorld(RING.cx, RING.cy)
const RING_IN = RING.inner / UNIT
const DIVE_END = 0.12
const [XL] = toWorld(CONTENT.x, 0)
const [XR] = toWorld(CONTENT.x + CONTENT.w, 0)
const BAND0 = XL - 1.4
const BAND1 = XR + 1.4
const HEAVY_LAND = PLACEMENTS[PLACEMENTS.length - 1].land

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Where the reflow heat band is at time t */
const bandX = (t: number) => BAND0 + (BAND1 - BAND0) * clamp01((t - T.reflow0) / (T.reflow1 - T.reflow0))
const bandPasses = (x: number) => T.reflow0 + ((x - BAND0) / (BAND1 - BAND0)) * (T.reflow1 - T.reflow0)

/* ── Materials ─────────────────────────────────────────────────────── */

const CERAMIC = new THREE.MeshPhysicalMaterial({ color: '#efe9df', roughness: 0.38, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.28 })
const INK = new THREE.MeshStandardMaterial({ color: '#ece6dc', roughness: 0.72, metalness: 0 })
// Gold keeps a little of its own colour, so a face that reflects nothing still reads as gold
const GOLD_BASE = 0.12
const GOLD = new THREE.MeshStandardMaterial({
  color: '#d9a64c',
  metalness: 1,
  roughness: 0.42,
  envMapIntensity: 0.8,
  emissive: new THREE.Color('#d9a248'),
  emissiveIntensity: GOLD_BASE,
})
const TIN = new THREE.MeshStandardMaterial({ color: '#e4e1e8', metalness: 0.85, roughness: 0.42 })

export default function LoaderScene(props: LoaderSceneProps) {
  const { fit, bg } = props
  const clock = useMemo<Clock>(() => ({ t: -1, started: false, revealed: false, done: false }), [])
  const small = Math.min(fit.w, fit.h) < 700

  return (
    <Canvas
      shadows="percentage"
      flat
      dpr={[1, 2]}
      camera={{ fov: FOV, near: 0.5, far: 400, position: [0, fit.H, 0.001] }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl, camera }) => {
        gl.setClearColor(bg, 1)
        camera.lookAt(0, 0, 0)
      }}
    >
      <Director clock={clock} {...props} />
      <fog attach="fog" args={[bg, fit.H * 1.25, fit.H * 2.7]} />
      <ambientLight intensity={0.45} color="#f2ecff" />
      <directionalLight
        position={[-3.2, 9, 4.6]}
        intensity={2.3}
        color="#fff1dc"
        castShadow
        shadow-mapSize={small ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={6.5}
        shadow-camera-bottom={-6.5}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
        shadow-radius={4}
      />
      <directionalLight position={[7, 4, -4]} intensity={0.55} color="#c4ccff" />
      <Environment resolution={128} frames={1} environmentIntensity={0.75}>
        <Lightformer form="rect" intensity={2.2} color="#fff3dc" position={[0, 8, 3]} rotation-x={Math.PI / 2} scale={[14, 7, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#b9c4ff" position={[-9, 3, -4]} rotation-y={Math.PI / 2} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffd38a" position={[9, 2, 4]} rotation-y={-Math.PI / 2} scale={[12, 2, 1]} />
        {/* Behind and above: what the tops of the parts reflect when seen at an angle */}
        <Lightformer form="rect" intensity={1.6} color="#fff0d2" position={[0, 5, -9]} rotation-x={Math.PI / 5} scale={[18, 6, 1]} />
      </Environment>
      <Board fit={fit} bg={bg} />
      <Traces clock={clock} />
      <Parts clock={clock} />
      <Effects clock={clock} />
    </Canvas>
  )
}

/* ── Camera and clock ──────────────────────────────────────────────── */

type Cam = { x: number; y: number; z: number; dist: number; el: number; az: number }
const cam = (dist: number, el: number, az: number, x = 0, y = 0, z = 0): Cam => ({ x, y, z, dist, el: el * DEG, az: az * DEG })
function lerpCam(a: Cam, b: Cam, t: number, out: Cam) {
  out.x = a.x + (b.x - a.x) * t
  out.y = a.y + (b.y - a.y) * t
  out.z = a.z + (b.z - a.z) * t
  out.dist = a.dist + (b.dist - a.dist) * t
  out.el = a.el + (b.el - a.el) * t
  out.az = a.az + (b.az - a.az) * t
  return out
}
const TOP_EL = 89.99
// Development only: ?introAt=2.5 holds the sequence at that moment, to inspect a frame
const FREEZE = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('introAt')) || null : null

function Director({ clock, fit, start, onReady, onTime, onIris, onReveal, onDone }: LoaderSceneProps & { clock: Clock }) {
  const { camera, gl, scene, size } = useThree()
  const s = useMemo(() => ({ cur: cam(1, TOP_EL, 0), v: new THREE.Vector3(), w: new THREE.Vector3() }), [])
  const cb = useRef({ onReady, onTime, onIris, onReveal, onDone })
  cb.current = { onReady, onTime, onIris, onReveal, onDone }

  // Compile every shader before the sequence starts, so nothing stalls when a part first appears
  useEffect(() => {
    let alive = true
    let raf = 0
    const ready = () => {
      if (!alive) return
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => alive && cb.current.onReady())))
    }
    const p = (gl as THREE.WebGLRenderer).compileAsync?.(scene, camera as THREE.Camera)
    if (p) p.then(ready, ready)
    else ready()
    return () => {
      alive = false
      cancelAnimationFrame(raf)
    }
  }, [gl, scene, camera])

  useFrame((_, delta) => {
    if (start && !clock.started) {
      clock.started = true
      clock.t = 0
    }
    // Real time, but a long stall only skips a tenth of a second
    if (clock.started) clock.t = FREEZE ?? clock.t + Math.min(delta, 0.1)
    const t = clock.started ? clock.t : -1
    const H = fit.H
    const top = cam(H, TOP_EL, 0)
    const side = fit.portrait ? cam(H * 0.98, 50, -10, 0, 0.1, 0.1) : cam(H * 0.8, 38, -24, 0, 0.1, 0.3)
    side.az += 7 * DEG * smoothstep(T.tilt, T.return0, t)

    const c = s.cur
    if (t < T.return0) lerpCam(top, side, easeInOut(clamp01(t / T.tilt)), c)
    else if (t < T.dive0) lerpCam(side, top, easeInOut(clamp01((t - T.return0) / (T.return1 - T.return0))), c)
    else {
      const u = clamp01((t - T.dive0) / (T.dive1 - T.dive0))
      const k = easeInOut(clamp01(u * 1.8))
      c.x = RING_X * k
      c.y = RING_TOP * k
      c.z = RING_Z * k
      c.dist = H * Math.pow(DIVE_END / H, u * u)
      c.el = TOP_EL * DEG
      c.az = 0
    }

    // Seen from straight above, flat gold mirrors the overhead light and clips to lemon; damp it as the camera rises.
    // Its own envMap, because a material that borrows scene.environment takes the scene's intensity instead of its own.
    if (GOLD.envMap !== scene.environment) {
      GOLD.envMap = scene.environment
      GOLD.needsUpdate = true
    }
    GOLD.envMapIntensity = 1.15 - 0.85 * smoothstep(55 * DEG, 85 * DEG, c.el)

    // The gold O lands hard enough to shake the camera
    const shake = t > HEAVY_LAND ? Math.exp(-(t - HEAVY_LAND) * 11) * c.dist * 0.0035 : 0
    const ce = Math.cos(c.el)
    camera.position.set(
      c.x + c.dist * ce * Math.sin(c.az) + Math.sin(t * 93) * shake,
      c.y + c.dist * Math.sin(c.el) - Math.abs(Math.sin(t * 71)) * shake,
      c.z + c.dist * ce * Math.cos(c.az) + Math.cos(t * 87) * shake,
    )
    camera.lookAt(c.x, c.y, c.z)
    const pc = camera as THREE.PerspectiveCamera
    pc.near = Math.max(0.02, c.dist * 0.04)
    pc.far = c.dist * 8 + 40
    pc.updateProjectionMatrix()

    cb.current.onTime(t)

    if (t >= T.dive0 && !clock.done) {
      const u = clamp01((t - T.dive0) / (T.dive1 - T.dive0))
      if (u >= T.irisAt) {
        if (!clock.revealed) {
          clock.revealed = true
          cb.current.onReveal()
        }
        const toPx = (v: THREE.Vector3) => v.project(camera)
        const a = toPx(s.v.set(RING_X, RING_TOP, RING_Z))
        const b = toPx(s.w.set(RING_X + RING_IN, RING_TOP, RING_Z))
        const x = ((a.x + 1) / 2) * size.width
        const y = ((1 - a.y) / 2) * size.height
        const r = Math.hypot(((b.x - a.x) / 2) * size.width, ((b.y - a.y) / 2) * size.height)
        const open = r * smoothstep(T.irisAt, T.irisAt + 0.16, u)
        cb.current.onIris(x, y, open)
        const far = Math.max(Math.hypot(x, y), Math.hypot(size.width - x, y), Math.hypot(x, size.height - y), Math.hypot(size.width - x, size.height - y))
        if (open > far + 2 || u >= 1) {
          clock.done = true
          cb.current.onDone()
        }
      }
    }
  })
  return null
}

/* ── The board ─────────────────────────────────────────────────────── */

/** Solder mask over a cross-hatched ground pour, tiled across the whole board */
function hatchTexture(bg: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = bg
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = 'rgba(244,239,228,0.032)'
  g.lineWidth = 1.2
  for (let d = -256; d <= 512; d += 16) {
    g.beginPath()
    g.moveTo(d, 0)
    g.lineTo(d + 256, 256)
    g.moveTo(d, 256)
    g.lineTo(d + 256, 0)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

// The footprints around the logo, printed at the same scale as the SVG that drew them first
const ZONE = { x: CONTENT.x - 140, y: CONTENT.y - 130, w: CONTENT.w + 280, h: CONTENT.h + 260 }
function zoneTexture(pxPerUnit: number) {
  const k = 2048 / ZONE.w
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = Math.round(ZONE.h * k)
  const g = c.getContext('2d')!
  g.scale(k, k)
  g.translate(-ZONE.x, -ZONE.y)
  g.fillStyle = PAD
  for (const r of ROUTES) {
    const [x, y] = r[0]
    g.fillRect(x - 9, y - 9, 18, 18)
  }
  for (const p of PLACEMENTS) for (const pad of padsOf(p.part)) g.fillRect(pad.x, pad.y, pad.w, pad.h)
  g.strokeStyle = SILK
  g.lineWidth = INK_PX / pxPerUnit
  g.lineJoin = 'round'
  for (const p of PLACEMENTS) g.stroke(new Path2D(footprintOutline(p.part)))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function Board({ fit, bg }: { fit: Fit; bg: string }) {
  const hatch = useMemo(() => {
    const t = hatchTexture(bg)
    t.repeat.set(160 / 3, 160 / 3)
    return t
  }, [bg])
  const zone = useMemo(() => zoneTexture(fit.pxPerUnit), [fit.pxPerUnit])
  useEffect(() => () => hatch.dispose(), [hatch])
  useEffect(() => () => zone.dispose(), [zone])
  const [zx, zz] = toWorld(ZONE.x + ZONE.w / 2, ZONE.y + ZONE.h / 2)

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[160, 160]} />
        <meshBasicMaterial map={hatch} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[zx, 0.003, zz]} renderOrder={2}>
        <planeGeometry args={[ZONE.w / UNIT, ZONE.h / UNIT]} />
        <meshBasicMaterial map={zone} transparent depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} receiveShadow renderOrder={3}>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ── Traces, and the power that runs along them ────────────────────── */

type Leg = { pts: [number, number][]; len: number[]; total: number }
/** Each route in world units, from the far end in to the pad */
const LEGS: Leg[] = ROUTES.map(r => {
  const pts = r.map(([x, y]) => toWorld(x, y)).reverse()
  const len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return { pts, len, total: len[len.length - 1] }
})

function pointOn(leg: Leg, d: number, out: { x: number; z: number; a: number }) {
  const { pts, len } = leg
  let i = 1
  while (i < len.length - 1 && len[i] < d) i++
  const f = clamp01((d - len[i - 1]) / (len[i] - len[i - 1] || 1))
  const [ax, az] = pts[i - 1]
  const [bx, bz] = pts[i]
  out.x = ax + (bx - ax) * f
  out.z = az + (bz - az) * f
  out.a = Math.atan2(bz - az, bx - ax)
  return out
}

function ribbonGeometry(width: number) {
  const pos: number[] = []
  const h = width / 2
  for (const { pts } of LEGS) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i]
      const [bx, bz] = pts[i + 1]
      const l = Math.hypot(bx - ax, bz - az) || 1
      const ux = ((bx - ax) / l) * h
      const uz = ((bz - az) / l) * h
      const quad = [
        [ax - ux - uz, az - uz + ux],
        [bx + ux - uz, bz + uz + ux],
        [bx + ux + uz, bz + uz - ux],
        [ax - ux + uz, az - uz - ux],
      ]
      for (const j of [0, 1, 2, 0, 2, 3]) pos.push(quad[j][0], 0, quad[j][1])
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

const PULSES_PER_LEG = 2
const PULSE_RUN = 9
const PULSE_TIME = 0.58

function Traces({ clock }: { clock: Clock }) {
  const geo = useMemo(() => ribbonGeometry(0.07), [])
  const live = useRef<THREE.MeshBasicMaterial>(null)
  const pulses = useRef<THREE.InstancedMesh>(null)
  const count = LEGS.length * PULSES_PER_LEG
  const plan = useMemo(() => {
    const r = rng(7)
    return Array.from({ length: count }, (_, i) => {
      const leg = i % LEGS.length
      const second = i >= LEGS.length
      return { leg, at: T.power + (leg % 7) * 0.035 + r() * 0.14 + (second ? 0.3 : 0) }
    })
  }, [count])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(), pt: { x: 0, z: 0, a: 0 } }), [])
  useEffect(() => () => geo.dispose(), [geo])

  useFrame(() => {
    const t = clock.started ? clock.t : -1
    if (live.current) live.current.opacity = 0.28 * smoothstep(T.power + 0.3, T.power + 0.85, t)
    const im = pulses.current
    if (!im) return
    plan.forEach((pl, i) => {
      const u = (t - pl.at) / PULSE_TIME
      const leg = LEGS[pl.leg]
      const on = u > 0 && u < 1.25
      const d = leg.total - PULSE_RUN * (1 - Math.min(1, u) * Math.min(1, u))
      pointOn(leg, d, tmp.pt)
      const arrived = u >= 1
      tmp.p.set(tmp.pt.x, 0.008, tmp.pt.z)
      tmp.q.setFromEuler(tmp.e.set(-Math.PI / 2, 0, -tmp.pt.a))
      const flare = arrived ? 1 + (u - 1) * 5 : 1
      tmp.s.set(arrived ? 0.34 * flare : 0.7, arrived ? 0.34 * flare : 0.16, 1)
      tmp.m.compose(tmp.p, tmp.q, on ? tmp.s : tmp.s.set(0, 0, 0))
      im.setMatrixAt(i, tmp.m)
      const b = arrived ? Math.max(0, 1 - (u - 1) * 4) : smoothstep(0, 0.2, u)
      im.setColorAt(i, tmp.c.setRGB(1 * b, 0.82 * b, 0.48 * b))
    })
    im.instanceMatrix.needsUpdate = true
    if (im.instanceColor) im.instanceColor.needsUpdate = true
  })

  return (
    <group>
      <mesh geometry={geo} position-y={0.002} renderOrder={1}>
        <meshBasicMaterial color="#232128" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo} position-y={0.005} renderOrder={4}>
        <meshBasicMaterial ref={live} color="#e9bc52" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={pulses} args={[undefined, undefined, count]} renderOrder={6} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={glowTexture()} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  )
}

/* ── The parts ─────────────────────────────────────────────────────── */

const svgLoader = new SVGLoader()
function shapesOf(d: string) {
  const data = svgLoader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill-rule="evenodd"/></svg>`)
  return data.paths.flatMap(p => p.toShapes())
}

type Built = {
  pl: Placement
  geo: THREE.BufferGeometry
  mat: THREE.Material
  caps: { geo: THREE.BufferGeometry; x: number; z: number }[]
  wx: number
  wz: number
  y0: number
  rx0: number
  ry0: number
  rz0: number
  mis: { dx: number; dz: number; r: number }
  snapAt: number
  hop: number
  weight: number
}

function build(pl: Placement): Built {
  const p: LogoPart = pl.part
  const r = rng(31 + pl.index * 17)
  const sym = () => r() * 2 - 1
  const ring = p.kind === 'glyph' && p.accent
  const depth = ring ? HEIGHTS.ring : HEIGHTS[p.kind]
  const geo = new THREE.ExtrudeGeometry(shapesOf(p.d), {
    depth,
    curveSegments: p.kind === 'line' ? 4 : 20,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: 1.6,
    bevelOffset: -1.6,
    bevelSegments: 2,
  })
  const c = partCentre(p)
  geo.translate(-c.x, -c.y, BEVEL)
  const total = depth + 2 * BEVEL

  // Code lines are SMD parts: a ceramic body with a tinned cap at each end
  const caps: Built['caps'] = []
  if (p.kind === 'line') {
    const capW = 11
    const cap = new THREE.BoxGeometry(capW, p.box.h + 3, total + 3)
    caps.push({ geo: cap, x: -p.box.w / 2 + capW / 2 - 1.5, z: (total + 3) / 2 })
    caps.push({ geo: cap, x: p.box.w / 2 - capW / 2 + 1.5, z: (total + 3) / 2 })
  }

  const [wx, wz] = toWorld(c.x, c.y)
  const placed = pl.mode !== 'rise'
  return {
    pl,
    geo,
    mat: p.accent ? GOLD : p.kind === 'glyph' ? INK : CERAMIC,
    caps,
    wx,
    wz,
    y0: pl.mode === 'heavy' ? 4.6 : p.kind === 'brace' ? 3.1 : 2.4 + r() * 0.6,
    rx0: pl.mode === 'heavy' ? 0.12 : sym() * 0.5,
    ry0: pl.mode === 'heavy' ? 0 : sym() * 0.6,
    rz0: pl.mode === 'heavy' ? 0.1 : sym() * 0.5,
    // Parts land a little off; molten solder pulls them square
    mis: placed ? { dx: sym() * 0.045, dz: sym() * 0.04, r: ring ? 0 : sym() * 0.075 } : { dx: 0, dz: 0, r: 0 },
    snapAt: bandPasses(wx),
    hop: pl.mode === 'heavy' ? 0.06 : 0.03,
    weight: pl.mode === 'heavy' ? 1.6 : 1,
  }
}

function Parts({ clock }: { clock: Clock }) {
  const items = useMemo(() => PLACEMENTS.map(build), [])
  const refs = useRef<(THREE.Group | null)[]>([])
  useEffect(
    () => () =>
      items.forEach(it => {
        it.geo.dispose()
        it.caps[0]?.geo.dispose()
      }),
    [items],
  )

  useFrame(() => {
    const t = clock.started ? clock.t : -1
    GOLD.emissiveIntensity = GOLD_BASE + 0.14 * smoothstep(T.power + 0.25, T.power + 0.6, t)
    items.forEach((it, i) => {
      const g = refs.current[i]
      if (!g) return
      const { pl } = it
      if (t < pl.at) {
        g.visible = false
        return
      }
      g.visible = true
      const a = easeOutBack(clamp01((t - it.snapAt) / 0.22))
      let y = 0
      let rx = 0
      let rz = 0
      let ry = it.mis.r * (1 - a)
      let sxz = 1
      let sy = 1
      if (pl.mode === 'rise') {
        sy = Math.max(0.002, easeOutBack(clamp01((t - pl.at) / RISE)))
      } else {
        const u = clamp01((t - pl.at) / (pl.land - pl.at))
        const fall = 1 - u * u
        y = it.y0 * fall
        rx = it.rx0 * fall
        rz = it.rz0 * fall
        ry += it.ry0 * fall
        sxz = sy = 0.45 + 0.55 * smoothstep(0, 0.35, u)
        if (t >= pl.land) {
          const tau = t - pl.land
          const k = Math.exp(-tau * 16) * Math.cos(tau * 38)
          sy = 1 - 0.16 * k * it.weight
          sxz = 1 + 0.06 * k * it.weight
          y = tau < 0.16 ? it.hop * Math.sin((Math.PI * tau) / 0.16) : 0
        }
      }
      g.position.set(it.wx + it.mis.dx * (1 - a), y, it.wz + it.mis.dz * (1 - a))
      g.rotation.set(rx, ry, rz)
      g.scale.set(sxz, sy, sxz)
    })
  })

  return (
    <group>
      {items.map((it, i) => (
        <group key={it.pl.part.id} ref={el => void (refs.current[i] = el)} position={[it.wx, 0, it.wz]}>
          {/* Logo units, y down, extruded up: mirror z so the extrusion rises */}
          <group rotation-x={Math.PI / 2} scale={[1 / UNIT, 1 / UNIT, -1 / UNIT]}>
            <mesh geometry={it.geo} material={it.mat} castShadow receiveShadow />
            {it.caps.map((c, j) => (
              <mesh key={j} geometry={c.geo} material={TIN} position={[c.x, 0, c.z]} castShadow receiveShadow />
            ))}
          </group>
        </group>
      ))}
    </group>
  )
}

/* ── Light: landing flashes, the print head, reflow heat, the ring ─── */

function ringTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  rg.addColorStop(0, 'rgba(255,255,255,0)')
  rg.addColorStop(0.72, 'rgba(255,255,255,0)')
  rg.addColorStop(0.86, 'rgba(255,255,255,0.9)')
  rg.addColorStop(0.93, 'rgba(255,255,255,0.25)')
  rg.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = rg
  g.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

function bandTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const g = c.getContext('2d')!
  const lg = g.createLinearGradient(0, 0, 256, 0)
  lg.addColorStop(0, 'rgba(255,255,255,0)')
  lg.addColorStop(0.55, 'rgba(255,255,255,0.5)')
  lg.addColorStop(0.78, 'rgba(255,255,255,1)')
  lg.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = lg
  g.fillRect(0, 0, 256, 64)
  // Fade out toward the near and far ends of the band
  g.globalCompositeOperation = 'destination-in'
  const vg = g.createLinearGradient(0, 0, 0, 64)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(0.25, 'rgba(0,0,0,1)')
  vg.addColorStop(0.75, 'rgba(0,0,0,1)')
  vg.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = vg
  g.fillRect(0, 0, 256, 64)
  return new THREE.CanvasTexture(c)
}

function sheetTexture() {
  const c = document.createElement('canvas')
  c.width = 16
  c.height = 128
  const g = c.getContext('2d')!
  const lg = g.createLinearGradient(0, 128, 0, 0)
  lg.addColorStop(0, 'rgba(255,255,255,0.9)')
  lg.addColorStop(0.25, 'rgba(255,255,255,0.3)')
  lg.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = lg
  g.fillRect(0, 0, 16, 128)
  return new THREE.CanvasTexture(c)
}

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const
const WORD = PLACEMENTS.filter(p => p.mode === 'rise')
const [, WORD_Z] = toWorld(0, 854)
const [PRINT_X0] = toWorld(WORD[0].part.box.x - 30, 0)
const [PRINT_X1] = toWorld(WORD[WORD.length - 1].part.box.x + WORD[WORD.length - 1].part.box.w + 30, 0)

function Effects({ clock }: { clock: Clock }) {
  const tex = useMemo(() => ({ glow: glowTexture(), ring: ringTexture(), band: bandTexture(), sheet: sheetTexture() }), [])
  useEffect(() => () => [tex.ring, tex.band, tex.sheet].forEach(t => t.dispose()), [tex])
  const flashes = useMemo(
    () =>
      PLACEMENTS.map(pl => {
        const c = partCentre(pl.part)
        const [x, z] = toWorld(c.x, c.y)
        return { x, z, size: Math.max(pl.part.box.w, pl.part.box.h) / UNIT, pl }
      }),
    [],
  )
  const flashRefs = useRef<(THREE.Mesh | null)[]>([])
  const shock = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.Mesh>(null)
  const band = useRef<THREE.Mesh>(null)
  const heat = useRef<THREE.PointLight>(null)
  const sheet = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const t = clock.started ? clock.t : -1

    flashes.forEach((f, i) => {
      const m = flashRefs.current[i]
      if (!m) return
      const heavy = f.pl.mode === 'heavy'
      const at = f.pl.mode === 'rise' ? f.pl.at + 0.06 : f.pl.land
      const tau = t - at
      const mat = m.material as THREE.MeshBasicMaterial
      if (tau < 0 || tau > 0.7) {
        m.visible = false
        return
      }
      m.visible = true
      const peak = f.pl.mode === 'rise' ? 0.35 : heavy ? 1 : 0.7
      mat.opacity = peak * Math.exp(-tau * (heavy ? 6 : 9))
      const s = f.size * (heavy ? 2.6 : 1.5) * (1 + tau * 1.6)
      m.scale.set(s, s, 1)
    })

    if (shock.current) {
      const tau = t - HEAVY_LAND
      const on = tau > 0 && tau < 0.7
      shock.current.visible = on
      if (on) {
        const s = 1.9 + easeOut(tau / 0.7) * 6
        shock.current.scale.set(s, s, 1)
        ;(shock.current.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - tau / 0.7)
      }
    }

    if (halo.current) {
      const p = smoothstep(T.power + 0.2, T.power + 0.7, t)
      const breathe = 1 + 0.06 * Math.sin(t * 6)
      halo.current.visible = p > 0
      ;(halo.current.material as THREE.MeshBasicMaterial).opacity = 0.55 * p
      halo.current.scale.set(3.1 * breathe, 3.1 * breathe, 1)
    }

    const u = (t - T.reflow0) / (T.reflow1 - T.reflow0)
    const env = u > -0.1 && u < 1.1 ? Math.sin(Math.PI * clamp01((u + 0.1) / 1.2)) : 0
    const x = bandX(t)
    if (band.current) {
      band.current.visible = env > 0
      band.current.position.x = x - 0.6
      ;(band.current.material as THREE.MeshBasicMaterial).opacity = 0.55 * env
    }
    if (heat.current) {
      heat.current.intensity = 7 * env
      heat.current.position.set(x, 0.75, 0.4)
    }

    if (sheet.current) {
      const v = clamp01((t - T.print0) / (T.print1 - T.print0))
      const on = v > 0 && v < 1
      sheet.current.visible = on
      sheet.current.position.x = PRINT_X0 + (PRINT_X1 - PRINT_X0) * v
      ;(sheet.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * Math.sin(Math.PI * v)
    }
  })

  return (
    <group>
      {flashes.map((f, i) => (
        <mesh key={i} ref={el => void (flashRefs.current[i] = el)} rotation-x={-Math.PI / 2} position={[f.x, 0.007, f.z]} visible={false} renderOrder={5}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={tex.glow} color={f.pl.part.accent ? '#ffd892' : '#fff1dc'} opacity={0} {...additive} />
        </mesh>
      ))}
      <mesh ref={shock} rotation-x={-Math.PI / 2} position={[RING_X, 0.009, RING_Z]} visible={false} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={tex.ring} color="#ffe0a0" opacity={0} {...additive} />
      </mesh>
      <mesh ref={halo} rotation-x={-Math.PI / 2} position={[RING_X, 0.008, RING_Z]} visible={false} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={tex.glow} color="#f2b84a" opacity={0} {...additive} />
      </mesh>
      <mesh ref={band} rotation-x={-Math.PI / 2} position={[0, 0.01, 0.35]} visible={false} renderOrder={5}>
        <planeGeometry args={[2.8, CONTENT.h / UNIT + 2.4]} />
        <meshBasicMaterial map={tex.band} color="#ff6a3c" opacity={0} {...additive} />
      </mesh>
      <pointLight ref={heat} color="#ff7a3c" intensity={0} distance={3.6} decay={1.6} />
      <mesh ref={sheet} position={[0, 0.3, WORD_Z]} rotation-y={Math.PI / 2} visible={false} renderOrder={5}>
        <planeGeometry args={[2.2, 0.6]} />
        <meshBasicMaterial map={tex.sheet} color="#fff3dc" opacity={0} side={THREE.DoubleSide} {...additive} />
      </mesh>
    </group>
  )
}

const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3)
