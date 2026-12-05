import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { MotionValue } from 'framer-motion'
import { DOMAINS } from '../../data/domains'
import {
  BASE_Y0,
  BASE_Y1,
  BODY,
  CORE_XZ,
  DIE,
  DIE_TOP,
  LID_H,
  OVERVIEW_P,
  P_DECAP0,
  P_DECAP1,
  P_TOUR0,
  P_TOUR1,
  PINS,
  SEG,
  SIDES,
  clamp01,
  pinPos,
  routeBoard,
  smoothstep,
  stageAt,
  toWorld,
  type Side,
} from './geometry'
import { boardTexture, dieTexture, glowTexture, lidTexture, PARTS, type PartKind } from './textures'
import { CoreModel, CoreMount, type Drive } from './cores'
import type { BoardPalette } from './palette'

export interface HeroSceneProps {
  progress: MotionValue<number>
  reduced: boolean
  /** The hero is on screen; off screen the scene stops rendering */
  active: boolean
  /** The power-on screen has gone */
  ready: boolean
  wide: boolean
  palette: BoardPalette
  /** -1 opens the chip; 0–3 flies to that core */
  onPick: (i: number) => void
  /** One page element per core, positioned over it as a label */
  labels: React.RefObject<(HTMLElement | null)[]>
  onReady?: () => void
}

type Store = {
  intro: number
  lid: number
  grow: number
  active: number
  hover: number
  chip: boolean
  power: number
  still: boolean
  pointer: THREE.Vector2
  drives: { current: Drive }[]
}

/* Shared materials */
const GOLD = new THREE.MeshStandardMaterial({ color: '#c9963a', metalness: 1, roughness: 0.42 })
// Flat plating inside the cavity faces the overhead light head-on; a rougher finish keeps it from clipping to pure yellow
const GOLD_FLAT = new THREE.MeshStandardMaterial({ color: '#b48536', metalness: 1, roughness: 0.62 })
const SILVER = new THREE.MeshStandardMaterial({ color: '#d8d4dc', metalness: 0.95, roughness: 0.3 })
const BLACK = new THREE.MeshStandardMaterial({ color: '#16131b', metalness: 0.2, roughness: 0.55 })
const CERAMIC = new THREE.MeshStandardMaterial({ color: '#a88660', metalness: 0.1, roughness: 0.7 })

export default function HeroScene(props: HeroSceneProps) {
  const { reduced, active, palette, onReady } = props
  const store = useMemo<Store>(
    () => ({
      intro: 0,
      lid: 0,
      grow: 0,
      active: -1,
      hover: -1,
      chip: false,
      power: 0,
      still: reduced,
      pointer: new THREE.Vector2(),
      drives: DOMAINS.map(() => ({ current: { grow: 0, focus: 0, time: 1.2, still: reduced } })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  useEffect(() => {
    store.still = reduced
    store.drives.forEach(d => (d.current.still = reduced))
  }, [reduced, store])

  // The camera leans toward the pointer, wherever it is on the page
  useEffect(() => {
    const on = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      store.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    }
    window.addEventListener('pointermove', on, { passive: true })
    return () => window.removeEventListener('pointermove', on)
  }, [store])

  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      // Under the intro, draw once so the shaders compile, then wait for the page to be revealed
      frameloop={!active ? 'never' : reduced || !props.ready ? 'demand' : 'always'}
      camera={{ fov: 34, near: 0.1, far: 160, position: [12, 16, 20] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Rig store={store} {...props} />
      <fog attach="fog" args={[palette.bg, 16, 44]} />
      <ambientLight intensity={0.6} color="#cbbff0" />
      <directionalLight position={[6, 12, 8]} intensity={1.5} color="#fff2df" />
      <directionalLight position={[-8, 7, -7]} intensity={1.2} color="#a796ff" />
      <Environment resolution={128} frames={1} environmentIntensity={0.6}>
        <Lightformer form="rect" intensity={2.4} color="#fff3dc" position={[0, 8, 3]} rotation-x={Math.PI / 2} scale={[14, 7, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#9d86ff" position={[-9, 3, -4]} rotation-y={Math.PI / 2} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#ffd38a" position={[9, 2, 4]} rotation-y={-Math.PI / 2} scale={[12, 2, 1]} />
        <Lightformer form="ring" intensity={0.9} position={[0, 5, -10]} scale={5} />
      </Environment>
      <Board palette={palette} />
      <Parts />
      <Package store={store} palette={palette} onPick={props.onPick} />
      <Cores store={store} onPick={props.onPick} />
      <Labels store={store} labels={props.labels} />
      <Pulses store={store} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}

function ReadySignal({ onReady }: { onReady?: () => void }) {
  const invalidate = useThree(s => s.invalidate)
  useEffect(() => {
    invalidate()
    const id = window.setTimeout(() => onReady?.(), 160)
    return () => window.clearTimeout(id)
  }, [invalidate, onReady])
  return null
}

/* ── Camera script ─────────────────────────────────────────────────── */

type View = { az: number; r: number; h: number; t: THREE.Vector3 }
const deg = Math.PI / 180
const view = (az: number, r: number, h: number, t: [number, number, number]): View => ({ az: az * deg, r, h, t: new THREE.Vector3(...t) })

const V_START = view(70, 23, 16, [0, 0.2, 0])
const V_INTRO = view(52, 17.2, 9.4, [0, 0.25, 0])
const V_OVER = view(90, 6.6, 10.8, [0, 0.5, 0.35])
const V_OUTRO = view(450, 7.4, 11.4, [0, 0.5, 0.35])
// Each core is seen from outside its own corner of the die, so the orbit runs clockwise
const AZ = [225, 315, 405, 495]
const coreView = (i: number): View => {
  const [x, z] = CORE_XZ[DOMAINS[i].id]
  return view(AZ[i], Math.hypot(x, z) + 4.6, 5.1, [x, DIE_TOP + 0.8, z])
}
const CORE_VIEWS = DOMAINS.map((_, i) => coreView(i))

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

function lerpView(a: View, b: View, t: number, out: View) {
  out.az = a.az + (b.az - a.az) * t
  out.r = a.r + (b.r - a.r) * t
  out.h = a.h + (b.h - a.h) * t
  out.t.lerpVectors(a.t, b.t, t)
  return out
}

function viewAt(p: number, out: View): View {
  if (p <= P_DECAP0) return lerpView(V_INTRO, V_INTRO, 0, out)
  if (p <= P_DECAP1) return lerpView(V_INTRO, V_OVER, easeInOut((p - P_DECAP0) / (P_DECAP1 - P_DECAP0)), out)
  if (p <= P_TOUR0) return lerpView(V_OVER, V_OVER, 0, out)
  if (p < P_TOUR1) {
    const x = (p - P_TOUR0) / SEG
    const i = Math.min(3, Math.floor(x))
    const f = x - i
    const prev = i === 0 ? V_OVER : CORE_VIEWS[i - 1]
    lerpView(prev, CORE_VIEWS[i], easeInOut(clamp01(f / 0.32)), out)
    // A slow drift while the tour holds on a core
    out.az += smoothstep(0.32, 1, f) * 14 * deg
    return out
  }
  return lerpView(CORE_VIEWS[3], V_OUTRO, easeInOut(clamp01(((p - P_TOUR1) / (1 - P_TOUR1)) * 1.4)), out)
}

function Rig({ store, progress, reduced, ready, wide }: { store: Store } & HeroSceneProps) {
  const { camera, size, scene, invalidate } = useThree()
  const pos = useRef(new THREE.Vector3(12, 16, 20))
  const tgt = useRef(new THREE.Vector3())
  const shift = useRef({ x: wide ? size.width * 0.21 : 0, y: wide ? 0 : size.height * 0.2 })
  const scratch = useMemo(() => ({ a: view(0, 0, 0, [0, 0, 0]), b: view(0, 0, 0, [0, 0, 0]), want: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3() }), [])

  // Reduced motion: one still frame of the open die, redrawn only when something changes
  useEffect(() => {
    if (reduced) invalidate()
  }, [reduced, wide, size.width, size.height, invalidate])

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05)
    const snap = reduced
    const p = reduced ? OVERVIEW_P : progress.get()
    if (ready && store.intro < 1) store.intro = snap ? 1 : Math.min(1, store.intro + d / 1.9)

    const damp = (rate: number) => (snap ? 1 : 1 - Math.exp(-d * rate))
    store.lid += (smoothstep(P_DECAP0, P_DECAP0 + 0.11, p) - store.lid) * damp(6)
    store.grow += (smoothstep(P_DECAP0 + 0.06, P_DECAP1, p) - store.grow) * damp(6)
    const st = stageAt(p)
    store.active = typeof st === 'number' ? st : -1
    const time = snap ? 1.2 : state.clock.elapsedTime
    store.drives.forEach((dr, i) => {
      const want = store.active === i ? 1 : store.hover === i ? 0.75 : store.active === -1 ? 0.45 : 0.12
      dr.current.grow = clamp01((store.grow - i * 0.1) / 0.7)
      dr.current.focus += (want - dr.current.focus) * damp(4)
      dr.current.time = time
    })
    const power = Math.min(1, (store.chip ? 1 : 0.45) * store.intro + store.lid * 0.4)
    store.power += (power - store.power) * damp(5)

    // Where the camera should be
    const v = viewAt(p, scratch.a)
    const view = lerpView(V_START, v, snap ? 1 : easeOut(store.intro), scratch.b)
    // Portrait screens see less sideways, so pull back
    const aspect = size.width / size.height
    const back = Math.pow(Math.max(1, 1.05 / aspect), 0.9)
    const want = scratch.want.set(Math.cos(view.az) * view.r, view.h, Math.sin(view.az) * view.r)
    want.sub(view.t).multiplyScalar(back).add(view.t)
    // Lean toward the pointer
    if (!snap) {
      const dist = want.distanceTo(view.t)
      scratch.fwd.subVectors(view.t, want).normalize()
      scratch.right.crossVectors(scratch.fwd, camera.up).normalize()
      want.addScaledVector(scratch.right, store.pointer.x * dist * 0.035).addScaledVector(camera.up, store.pointer.y * dist * 0.025)
    }
    pos.current.lerp(want, damp(5))
    tgt.current.lerp(view.t, damp(5))
    camera.position.copy(pos.current)
    camera.lookAt(tgt.current)

    // Keep the subject clear of the copy: to the right on wide screens, up on narrow ones
    const sx = wide ? size.width * 0.21 : 0
    const sy = wide ? 0 : size.height * 0.2
    shift.current.x += (sx - shift.current.x) * damp(4)
    shift.current.y += (sy - shift.current.y) * damp(4)
    const cam = camera as THREE.PerspectiveCamera
    cam.setViewOffset(size.width, size.height, -shift.current.x, shift.current.y, size.width, size.height)
    cam.updateProjectionMatrix()

    // Fog follows the camera, so the board fades out around whatever is in view
    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      const dist = pos.current.distanceTo(tgt.current)
      fog.near = dist * 0.95 + 2
      fog.far = dist * 2.4 + 14
    }
  })
  return null
}

/* ── The board ─────────────────────────────────────────────────────── */

function Board({ palette }: { palette: BoardPalette }) {
  const invalidate = useThree(s => s.invalidate)
  const tex = useMemo(() => boardTexture(palette, invalidate), [palette, invalidate])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[44, 44]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  )
}

function Part({ kind }: { kind: PartKind }) {
  switch (kind) {
    case 'cap':
      return (
        <>
          <mesh position-y={0.11} material={CERAMIC}>
            <boxGeometry args={[0.34, 0.2, 0.24]} />
          </mesh>
          {[-0.22, 0.22].map(x => (
            <mesh key={x} position={[x, 0.11, 0]} material={SILVER}>
              <boxGeometry args={[0.12, 0.21, 0.25]} />
            </mesh>
          ))}
        </>
      )
    case 'res':
      return (
        <>
          <mesh position-y={0.08} material={BLACK}>
            <boxGeometry args={[0.36, 0.14, 0.26]} />
          </mesh>
          {[-0.23, 0.23].map(x => (
            <mesh key={x} position={[x, 0.08, 0]} material={SILVER}>
              <boxGeometry args={[0.1, 0.15, 0.27]} />
            </mesh>
          ))}
        </>
      )
    case 'xtal':
      return (
        <RoundedBox args={[1.5, 0.45, 0.62]} radius={0.12} smoothness={3} position-y={0.24} material={SILVER} />
      )
    case 'elec':
      return (
        <>
          <mesh position-y={0.08} material={BLACK}>
            <boxGeometry args={[1.25, 0.16, 1.25]} />
          </mesh>
          <mesh position-y={0.6}>
            <cylinderGeometry args={[0.56, 0.56, 0.9, 32]} />
            <meshStandardMaterial color="#2d2648" metalness={0.3} roughness={0.45} />
          </mesh>
          <mesh position-y={1.06} material={SILVER}>
            <cylinderGeometry args={[0.5, 0.5, 0.03, 32]} />
          </mesh>
        </>
      )
    case 'header':
      return (
        <>
          <mesh position-y={0.13} material={BLACK}>
            <boxGeometry args={[3, 0.26, 0.5]} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[-1.25 + i * 0.5, 0.45, 0]} material={GOLD}>
              <boxGeometry args={[0.08, 0.7, 0.08]} />
            </mesh>
          ))}
        </>
      )
    case 'soic':
      return (
        <>
          <mesh position-y={0.2} material={BLACK}>
            <boxGeometry args={[1.0, 0.3, 0.8]} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[-0.36 + (i % 4) * 0.24, 0.08, i < 4 ? -0.5 : 0.5]} material={GOLD}>
              <boxGeometry args={[0.1, 0.06, 0.26]} />
            </mesh>
          ))}
        </>
      )
  }
}

function Parts() {
  return (
    <group>
      {PARTS.map(p => (
        <group key={p.ref} position={[p.x, 0, p.z]} rotation-y={p.rot}>
          <Part kind={p.kind} />
        </group>
      ))}
    </group>
  )
}

/* ── U1: the package, its pins, the cavity and the lid ─────────────── */

const SIDE_ROT: Record<Side, number> = { e: 0, w: Math.PI, n: Math.PI / 2, s: -Math.PI / 2 }

function pinGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-0.05, 0.27)
  s.lineTo(0.2, 0.27)
  s.lineTo(0.34, 0.05)
  s.lineTo(0.62, 0.05)
  s.lineTo(0.62, 0)
  s.lineTo(0.3, 0)
  s.lineTo(0.16, 0.22)
  s.lineTo(-0.05, 0.22)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.17, bevelEnabled: false })
  g.translate(0, 0, -0.085)
  return g
}

function Package({ store, palette, onPick }: { store: Store; palette: BoardPalette; onPick: (i: number) => void }) {
  const invalidate = useThree(s => s.invalidate)
  const pinsRef = useRef<THREE.InstancedMesh>(null)
  const fingersRef = useRef<THREE.InstancedMesh>(null)
  const lid = useRef<THREE.Group>(null)
  const lidMat = useRef<THREE.MeshStandardMaterial>(null)
  const etchMat = useRef<THREE.MeshStandardMaterial>(null)
  const inner = useRef<THREE.Group>(null)

  const geo = useMemo(() => {
    const pin = pinGeometry()
    // Bond wires from each lead-frame finger to a pad on the die, merged into one mesh
    const wires = mergeGeometries(
      SIDES.flatMap(side =>
        Array.from({ length: PINS }, (_, i) => {
          const u = pinPos(i)
          const [ax, az] = toWorld(side, u * 0.8, 2.5)
          const [bx, bz] = toWorld(side, u * 0.66, 2.08)
          const a = new THREE.Vector3(ax, BASE_Y1 + 0.02, az)
          const b = new THREE.Vector3(bx, DIE_TOP + 0.004, bz)
          const c = a.clone().lerp(b, 0.5).setY(DIE_TOP + 0.2)
          return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), 10, 0.009, 4, false)
        }),
      ),
    )
    return { pin, wires }
  }, [])
  useEffect(() => () => (geo.pin.dispose(), geo.wires.dispose()), [geo])

  const lidTex = useMemo(() => lidTexture(palette, invalidate), [palette, invalidate])
  const dieTex = useMemo(() => dieTexture(invalidate), [invalidate])
  useEffect(() => () => lidTex.dispose(), [lidTex])
  useEffect(() => () => dieTex.dispose(), [dieTex])

  useLayoutEffect(() => {
    const pins = pinsRef.current
    const fingers = fingersRef.current
    const q = new THREE.Quaternion()
    const m = new THREE.Matrix4()
    let n = 0
    for (const side of SIDES)
      for (let i = 0; i < PINS; i++) {
        const u = pinPos(i)
        const [x, z] = toWorld(side, u, BODY / 2)
        q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, SIDE_ROT[side])
        pins?.setMatrixAt(n, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1)))
        // Lead-frame finger from the pin's root toward the die
        const [sx, sz] = toWorld(side, u, 2.95)
        const [ex, ez] = toWorld(side, u * 0.8, 2.5)
        const len = Math.hypot(ex - sx, ez - sz)
        q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -Math.atan2(ez - sz, ex - sx))
        fingers?.setMatrixAt(n, m.compose(new THREE.Vector3((sx + ex) / 2, BASE_Y1 + 0.01, (sz + ez) / 2), q, new THREE.Vector3(len, 1, 1)))
        n++
      }
    if (pins) pins.instanceMatrix.needsUpdate = true
    if (fingers) fingers.instanceMatrix.needsUpdate = true
  }, [])

  useFrame(() => {
    const l = store.lid
    const g = lid.current
    if (g) {
      // Hinged at the back edge: the front lifts first, then the lid flies off
      const hinge = smoothstep(0, 0.5, l)
      const fly = smoothstep(0.3, 1, l)
      g.rotation.x = -hinge * 0.85
      g.position.set(0, BASE_Y1 + fly * 9, -BODY / 2 - fly * 5)
      g.visible = l < 0.995
      const o = 1 - smoothstep(0.55, 0.98, l)
      if (lidMat.current) lidMat.current.opacity = o
      if (etchMat.current) etchMat.current.opacity = o
    }
    if (inner.current) inner.current.visible = l > 0.01
  })

  return (
    <group>
      <instancedMesh ref={pinsRef} args={[geo.pin, GOLD, PINS * 4]} />
      <RoundedBox args={[BODY, BASE_Y1 - BASE_Y0, BODY]} radius={0.05} smoothness={2} position-y={(BASE_Y0 + BASE_Y1) / 2}>
        <meshStandardMaterial color={palette.epoxy} metalness={0.15} roughness={0.55} />
      </RoundedBox>

      {/* Inside the cavity: lead frame, die and bond wires */}
      <group ref={inner}>
        <instancedMesh ref={fingersRef} args={[undefined, GOLD_FLAT, PINS * 4]}>
          <boxGeometry args={[1, 0.02, 0.1]} />
        </instancedMesh>
        <mesh position-y={BASE_Y1 + 0.004} material={GOLD_FLAT}>
          <boxGeometry args={[DIE + 0.3, 0.008, DIE + 0.3]} />
        </mesh>
        <mesh position-y={(BASE_Y1 + DIE_TOP) / 2}>
          <boxGeometry args={[DIE, DIE_TOP - BASE_Y1, DIE]} />
          <meshPhysicalMaterial
            color="#4a3d7a"
            metalness={0.65}
            roughness={0.2}
            iridescence={1}
            iridescenceIOR={1.4}
            iridescenceThicknessRange={[180, 720]}
          />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={DIE_TOP + 0.002}>
          <planeGeometry args={[DIE, DIE]} />
          <meshBasicMaterial map={dieTex} transparent depthWrite={false} />
        </mesh>
        <mesh geometry={geo.wires} material={GOLD} />
      </group>

      {/* The lid, hinged at its back edge */}
      <group ref={lid} position={[0, BASE_Y1, -BODY / 2]}>
        <group position={[0, LID_H / 2, BODY / 2]}>
          <RoundedBox
            args={[BODY, LID_H, BODY]}
            radius={0.06}
            smoothness={2}
            onPointerOver={e => {
              if (store.lid > 0.3) return
              e.stopPropagation()
              store.chip = true
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              store.chip = false
              document.body.style.cursor = ''
            }}
            onClick={e => {
              if (store.lid > 0.3) return
              e.stopPropagation()
              onPick(-1)
            }}
          >
            <meshStandardMaterial ref={lidMat} color={palette.epoxy} metalness={0.15} roughness={0.55} transparent />
          </RoundedBox>
          <mesh rotation-x={-Math.PI / 2} position-y={LID_H / 2 + 0.002}>
            <planeGeometry args={[BODY - 0.12, BODY - 0.12]} />
            <meshStandardMaterial ref={etchMat} map={lidTex} metalness={0.1} roughness={0.6} transparent />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/* ── The four cores ────────────────────────────────────────────────── */

function CoreTile({ color, drive }: { color: string; drive: { current: Drive } }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => {
    if (mat.current) mat.current.opacity = (0.03 + 0.16 * drive.current.focus) * Math.min(1, drive.current.grow * 2)
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
      <planeGeometry args={[1.96, 1.96]} />
      <meshBasicMaterial ref={mat} color={color} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}

/** Moves each core's page label over the core: above the back two, in front of the front two */
function Labels({ store, labels }: { store: Store; labels: React.RefObject<(HTMLElement | null)[]> }) {
  const { camera, size } = useThree()
  const anchors = useMemo(
    () =>
      DOMAINS.map(d => {
        const [x, z] = CORE_XZ[d.id]
        return z > 0 ? new THREE.Vector3(x, DIE_TOP + 0.02, z + 1.16) : new THREE.Vector3(x, DIE_TOP + 1.95, z)
      }),
    [],
  )
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const els = labels.current
    if (!els) return
    camera.updateMatrixWorld()
    anchors.forEach((a, i) => {
      const el = els[i]
      if (!el) return
      v.copy(a).project(camera)
      const show = store.grow > 0.85 && store.active !== i && (store.active === -1 || store.hover === i) && v.z < 1
      el.style.opacity = show ? '1' : '0'
      el.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0) translate(-50%, -50%)`
    })
  })
  return null
}

function Cores({ store, onPick }: { store: Store; onPick: (i: number) => void }) {
  return (
    <>
      {DOMAINS.map((d, i) => {
        const [x, z] = CORE_XZ[d.id]
        return (
          <group key={d.id} position={[x, DIE_TOP, z]}>
            <CoreTile color={d.color} drive={store.drives[i]} />
            <CoreMount drive={store.drives[i]}>
              <CoreModel id={d.id} color={d.color} drive={store.drives[i]} />
            </CoreMount>
            {/* Hit area for pointing at and picking a core */}
            <mesh
              position-y={0.9}
              onPointerOver={e => {
                if (store.grow < 0.6) return
                e.stopPropagation()
                store.hover = i
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                if (store.hover === i) store.hover = -1
                document.body.style.cursor = ''
              }}
              onClick={e => {
                if (store.grow < 0.6) return
                e.stopPropagation()
                onPick(i)
              }}
            >
              <boxGeometry args={[1.9, 1.9, 1.9]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

/* ── Current on the traces ─────────────────────────────────────────── */

function Pulses({ store }: { store: Store }) {
  const mat = useRef<THREE.PointsMaterial>(null)
  const { camera, scene } = useThree()
  const sim = useMemo(() => {
    const paths = routeBoard().long.map(path => {
      const pts = path.map(([x, z]) => new THREE.Vector3(x, 0.03, z))
      const lens = pts.slice(1).map((p, n) => p.distanceTo(pts[n]))
      return { pts, lens, total: lens.reduce((a, b) => a + b, 0) }
    })
    let seed = 5
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const N = 80
    const parts = Array.from({ length: N }, () => ({ path: Math.floor(rand() * paths.length), d: rand() * 20, speed: 2.2 + rand() * 2.6 }))
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    return { paths, parts, geo, rand }
  }, [])
  useEffect(() => () => sim.geo.dispose(), [sim])
  const tex = useMemo(glowTexture, [])
  const gold = useMemo(() => new THREE.Color('#ffd77a'), [])
  const v = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    if (store.still) {
      if (mat.current) mat.current.opacity = 0
      return
    }
    const d = Math.min(delta, 0.05)
    const pos = sim.geo.attributes.position as THREE.BufferAttribute
    const col = sim.geo.attributes.color as THREE.BufferAttribute
    // Additive points: dimming the colour fades them out with distance, as the fog does to the board
    const fog = scene.fog as THREE.Fog | null
    const near = fog ? fog.near : 20
    const far = fog ? fog.far : 50
    sim.parts.forEach((s, k) => {
      const path = sim.paths[s.path]
      s.d += d * s.speed * (0.5 + store.power * 1.4)
      if (s.d > path.total) {
        s.d = 0
        s.path = Math.floor(sim.rand() * sim.paths.length)
      }
      const p = sim.paths[s.path]
      let rest = s.d
      let n = 0
      while (n < p.lens.length - 1 && rest > p.lens[n]) rest -= p.lens[n++]
      const t = Math.min(1, rest / p.lens[n])
      const a = p.pts[n]
      const b = p.pts[n + 1]
      v.set(a.x + (b.x - a.x) * t, 0.03, a.z + (b.z - a.z) * t)
      pos.setXYZ(k, v.x, v.y, v.z)
      const fade = 1.5 * (1 - smoothstep(near, far, v.distanceTo(camera.position)))
      col.setXYZ(k, gold.r * fade, gold.g * fade, gold.b * fade)
    })
    pos.needsUpdate = true
    col.needsUpdate = true
    if (mat.current) mat.current.opacity = Math.min(1, store.power * 1.1) * store.intro
  })

  return (
    <points geometry={sim.geo}>
      <pointsMaterial
        ref={mat}
        map={tex}
        vertexColors
        size={1.05}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        fog={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
