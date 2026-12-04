import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { DOMAINS, type DomainId } from '../../data/domains'
import { clamp01, easeOutBack, smoothstep } from './geometry'
import { rng } from './palette'
import { glowTexture } from './textures'

/**
 * The four cores on the die, one per domain. Each is a small model of what
 * the domain works on: a neural network passing a signal forward, a secure
 * enclave whose key rings lock into place, a web page exploded into its
 * layers, and a git history whose branches come from the other three cores.
 *
 * A core is driven by a plain object read every frame, so the scroll-driven
 * hero and the Domains page viewer can both animate the same models.
 */
export interface Drive {
  /** 0 hidden, 1 fully grown out of the die */
  grow: number
  /** 0 idle, 1 in focus: faster, brighter, opened up */
  focus: number
  time: number
  /** Reduced motion: hold a single pose */
  still: boolean
}
export type DriveRef = { current: Drive }
interface CoreProps {
  color: string
  drive: DriveRef
}

const WHITE = new THREE.Color('#ffffff')
const tmpC = new THREE.Color()
const tmpM = new THREE.Matrix4()
const tmpV = new THREE.Vector3()
const tmpQ = new THREE.Quaternion()
const tmpE = new THREE.Euler()
const ONE = new THREE.Vector3(1, 1, 1)

/** Scales a core up out of the die as `grow` goes from 0 to 1 */
export function CoreMount({ drive, children }: { drive: DriveRef; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    const el = g.current
    if (!el) return
    const s = clamp01(drive.current.grow)
    el.visible = s > 0.002
    const k = Math.max(0.0001, easeOutBack(s))
    el.scale.set(k, k, k)
  })
  return <group ref={g}>{children}</group>
}

export function CoreModel({ id, color, drive }: { id: DomainId; color: string; drive: DriveRef }) {
  switch (id) {
    case 'aiml':
      return <NeuralCore color={color} drive={drive} />
    case 'cyber':
      return <EnclaveCore color={color} drive={drive} />
    case 'web':
      return <WebCore color={color} drive={drive} />
    case 'oss':
      return <GitCore color={color} drive={drive} />
  }
}

/** Soft light thrown by a core onto the die and the air around it */
export function Glow({ color, drive, y = 0.8, scale = 2.4, base = 0.05, gain = 0.13 }: CoreProps & { y?: number; scale?: number; base?: number; gain?: number }) {
  const mat = useRef<THREE.SpriteMaterial>(null)
  const tex = useMemo(glowTexture, [])
  useFrame(() => {
    if (mat.current) mat.current.opacity = (base + gain * drive.current.focus) * Math.min(1, drive.current.grow * 1.5)
  })
  return (
    <sprite position-y={y} scale={scale}>
      <spriteMaterial ref={mat} map={tex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  )
}

/** A dark plate the core is built on */
function Plate({ size = 1.76 }: { size?: number }) {
  return (
    <mesh position-y={0.015}>
      <boxGeometry args={[size, 0.03, size]} />
      <meshStandardMaterial color="#1b1626" metalness={0.6} roughness={0.42} />
    </mesh>
  )
}

/* ── AI/ML: a neural network, signals passing forward layer by layer ── */

const LAYERS = [4, 3, 3, 2]
const SPACING = [0.34, 0.42, 0.42, 0.46]

function NeuralCore({ color, drive }: CoreProps) {
  const net = useMemo(() => {
    const r = rng(11)
    const nodes: { p: THREE.Vector3; layer: number }[] = []
    LAYERS.forEach((n, l) => {
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++)
          nodes.push({ p: new THREE.Vector3((a - (n - 1) / 2) * SPACING[l], 0.3 + l * 0.4, (b - (n - 1) / 2) * SPACING[l]), layer: l })
    })
    const edges: [number, number][] = []
    const out: number[][] = nodes.map(() => [])
    nodes.forEach((a, i) =>
      nodes.forEach((b, j) => {
        if (b.layer === a.layer + 1) {
          out[i].push(edges.length)
          edges.push([i, j])
        }
      }),
    )
    const pos = new Float32Array(edges.length * 6)
    edges.forEach(([i, j], e) => {
      nodes[i].p.toArray(pos, e * 6)
      nodes[j].p.toArray(pos, e * 6 + 3)
    })
    const lines = new THREE.BufferGeometry()
    lines.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const inputs = nodes.flatMap((n, i) => (n.layer === 0 ? [i] : []))
    const startEdge = () => {
      const n = inputs[Math.floor(r() * inputs.length)]
      return out[n][Math.floor(r() * out[n].length)]
    }
    const signals = Array.from({ length: 24 }, () => ({ edge: startEdge(), t: r(), speed: 1 + r() * 0.7 }))
    const sig = new THREE.BufferGeometry()
    sig.setAttribute('position', new THREE.BufferAttribute(new Float32Array(signals.length * 3), 3))
    return { nodes, edges, out, lines, signals, sig, startEdge, heat: new Float32Array(nodes.length), r }
  }, [])
  useEffect(() => () => (net.lines.dispose(), net.sig.dispose()), [net])

  const nodesRef = useRef<THREE.InstancedMesh>(null)
  const tilesRef = useRef<THREE.InstancedMesh>(null)
  const lineMat = useRef<THREE.LineBasicMaterial>(null)
  const sigMat = useRef<THREE.PointsMaterial>(null)
  const base = useMemo(() => new THREE.Color(color), [color])
  const glow = useMemo(glowTexture, [])

  useLayoutEffect(() => {
    const m = nodesRef.current
    if (m) {
      net.nodes.forEach((n, i) => {
        m.setMatrixAt(i, tmpM.makeTranslation(n.p.x, n.p.y, n.p.z))
        m.setColorAt(i, tmpC.copy(base).multiplyScalar(0.7))
      })
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    // A 6×6 array of multiply-accumulate tiles under the network
    const t = tilesRef.current
    if (t) {
      let n = 0
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 6; b++) {
          t.setMatrixAt(n, tmpM.makeTranslation((a - 2.5) * 0.27, 0.04, (b - 2.5) * 0.27))
          t.setColorAt(n++, tmpC.copy(base).multiplyScalar(0.28))
        }
      t.instanceMatrix.needsUpdate = true
      if (t.instanceColor) t.instanceColor.needsUpdate = true
    }
  }, [net, base])

  useFrame((_, dt) => {
    const { focus, still } = drive.current
    const d = still ? 0 : Math.min(dt, 0.05)
    const pos = net.sig.attributes.position as THREE.BufferAttribute
    net.signals.forEach((s, k) => {
      s.t += d * s.speed * (0.35 + 0.95 * focus)
      if (s.t >= 1) {
        const to = net.edges[s.edge][1]
        net.heat[to] = 1
        const outs = net.out[to]
        s.edge = outs.length ? outs[Math.floor(net.r() * outs.length)] : net.startEdge()
        s.t -= 1
      }
      const [i, j] = net.edges[s.edge]
      tmpV.lerpVectors(net.nodes[i].p, net.nodes[j].p, s.t)
      pos.setXYZ(k, tmpV.x, tmpV.y, tmpV.z)
    })
    pos.needsUpdate = true

    const m = nodesRef.current
    if (m && m.instanceColor) {
      for (let i = 0; i < net.nodes.length; i++) {
        net.heat[i] *= Math.exp(-d * 3)
        tmpC
          .copy(base)
          .multiplyScalar(0.45 + 0.45 * focus)
          .lerp(WHITE, Math.min(1, net.heat[i]) * (0.35 + 0.55 * focus))
        m.setColorAt(i, tmpC)
      }
      m.instanceColor.needsUpdate = true
    }
    if (lineMat.current) lineMat.current.opacity = 0.13 + 0.3 * focus
    if (sigMat.current) sigMat.current.opacity = still ? 0 : 0.4 + 0.6 * focus
  })

  return (
    <group>
      <Plate />
      <instancedMesh ref={tilesRef} args={[undefined, undefined, 36]}>
        <boxGeometry args={[0.22, 0.02, 0.22]} />
        <meshBasicMaterial />
      </instancedMesh>
      <lineSegments geometry={net.lines}>
        <lineBasicMaterial ref={lineMat} color={color} transparent opacity={0.2} depthWrite={false} />
      </lineSegments>
      <instancedMesh ref={nodesRef} args={[undefined, undefined, net.nodes.length]}>
        <icosahedronGeometry args={[0.048, 1]} />
        <meshBasicMaterial />
      </instancedMesh>
      <points geometry={net.sig}>
        <pointsMaterial ref={sigMat} map={glow} color="#ffffff" size={0.2} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <Glow color={color} drive={drive} y={0.9} scale={2.6} />
    </group>
  )
}

/* ── Cybersecurity: a secure enclave; the key rings lock flat when it is in focus ── */

function EnclaveCore({ color, drive }: CoreProps) {
  const rings = useRef<(THREE.Group | null)[]>([])
  const key = useRef<THREE.Mesh>(null)
  const keyMat = useRef<THREE.MeshStandardMaterial>(null)
  const scan = useRef<THREE.LineLoop>(null)
  const scanMat = useRef<THREE.LineBasicMaterial>(null)
  const wallMat = useRef<THREE.MeshBasicMaterial>(null)
  const edgeMat = useRef<THREE.LineBasicMaterial>(null)
  const ticksRef = useRef<THREE.InstancedMesh>(null)

  const geo = useMemo(() => {
    const wall = new THREE.CylinderGeometry(0.78, 0.78, 0.5, 6, 1, true)
    const solid = new THREE.CylinderGeometry(0.78, 0.78, 0.5, 6)
    const edges = new THREE.EdgesGeometry(solid)
    solid.dispose()
    const pts = Array.from({ length: 6 }, (_, i) => new THREE.Vector3(Math.cos((i / 6) * Math.PI * 2) * 0.8, 0, Math.sin((i / 6) * Math.PI * 2) * 0.8))
    const loop = new THREE.BufferGeometry().setFromPoints(pts)
    return { wall, edges, loop }
  }, [])
  useEffect(() => () => Object.values(geo).forEach(g => g.dispose()), [geo])

  useLayoutEffect(() => {
    const t = ticksRef.current
    if (!t) return
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      tmpQ.setFromEuler(tmpE.set(0, 0, a))
      tmpM.compose(tmpV.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0), tmpQ, i % 6 === 0 ? tmpV.clone().set(1, 1.8, 1) : ONE)
      t.setMatrixAt(i, tmpM)
    }
    t.instanceMatrix.needsUpdate = true
  }, [])

  const qFree = useMemo(() => new THREE.Quaternion(), [])
  const qLock = useMemo(() => new THREE.Quaternion(), [])

  useFrame(() => {
    const { focus, time, still } = drive.current
    const lock = smoothstep(0.25, 0.9, focus)
    rings.current.forEach((g, i) => {
      if (!g) return
      qFree.setFromEuler(tmpE.set(time * (0.45 + i * 0.2) + i, time * (0.6 - i * 0.25) + i * 2, time * 0.15 * (i + 1)))
      qLock.setFromEuler(tmpE.set(Math.PI / 2, 0, time * (i % 2 ? -0.5 : 0.5) * (1 + i * 0.4)))
      g.quaternion.slerpQuaternions(qFree, qLock, lock)
    })
    if (key.current) {
      key.current.rotation.y = time * 0.8
      key.current.position.y = 0.86 + (still ? 0 : Math.sin(time * 1.6) * 0.03) + lock * 0.1
    }
    if (keyMat.current) keyMat.current.emissiveIntensity = 0.5 + 1.2 * focus
    if (scan.current) scan.current.position.y = 0.06 + (0.5 + 0.5 * Math.sin(time * 1.3)) * 0.46
    if (scanMat.current) scanMat.current.opacity = 0.25 + 0.6 * focus
    if (wallMat.current) wallMat.current.opacity = 0.04 + 0.08 * focus
    if (edgeMat.current) edgeMat.current.opacity = 0.35 + 0.55 * focus
  })

  return (
    <group>
      <mesh position-y={0.02}>
        <cylinderGeometry args={[0.88, 0.92, 0.04, 6]} />
        <meshStandardMaterial color="#1b1626" metalness={0.6} roughness={0.42} />
      </mesh>
      <mesh geometry={geo.wall} position-y={0.29}>
        <meshBasicMaterial ref={wallMat} color={color} transparent opacity={0.06} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={geo.edges} position-y={0.29}>
        <lineBasicMaterial ref={edgeMat} color={color} transparent opacity={0.6} />
      </lineSegments>
      <lineLoop ref={scan} geometry={geo.loop}>
        <lineBasicMaterial ref={scanMat} color={color} transparent opacity={0.5} />
      </lineLoop>
      {[0.36, 0.5, 0.64].map((r, i) => (
        <group key={r} ref={el => void (rings.current[i] = el)} position-y={0.86}>
          <mesh>
            <torusGeometry args={[r, i === 1 ? 0.026 : 0.018, 10, 80]} />
            <meshStandardMaterial
              color={i === 1 ? color : '#d9d2e6'}
              metalness={0.85}
              roughness={0.28}
              emissive={i === 1 ? color : '#000000'}
              emissiveIntensity={i === 1 ? 0.35 : 0}
            />
          </mesh>
          {i === 1 && (
            <instancedMesh ref={ticksRef} args={[undefined, undefined, 24]}>
              <boxGeometry args={[0.02, 0.07, 0.03]} />
              <meshStandardMaterial color="#f4efe4" metalness={0.7} roughness={0.3} />
            </instancedMesh>
          )}
        </group>
      ))}
      <mesh ref={key} position-y={0.86}>
        <octahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial ref={keyMat} color={color} emissive={color} emissiveIntensity={1} metalness={0.3} roughness={0.25} flatShading />
      </mesh>
      <Glow color={color} drive={drive} y={0.86} scale={2.3} />
    </group>
  )
}

/* ── Web development: a page exploded into its layers, from markup up to the browser ── */

const PW = 1.5
const PD = 1.02

type Block = { x: number; z: number; w: number; d: number; c?: string }
const LAYOUT: Block[] = [
  { x: 0, z: -0.36, w: 1.34, d: 0.16 }, // header
  { x: -0.5, z: 0.09, w: 0.3, d: 0.62 }, // navigation
  { x: 0.19, z: -0.13, w: 0.96, d: 0.2 }, // hero block
  { x: -0.13, z: 0.13, w: 0.28, d: 0.2 }, // cards
  { x: 0.19, z: 0.13, w: 0.28, d: 0.2 },
  { x: 0.51, z: 0.13, w: 0.28, d: 0.2 },
  { x: 0.19, z: 0.36, w: 0.96, d: 0.1 }, // footer
]

function WebCore({ color, drive }: CoreProps) {
  const layers = useRef<(THREE.Group | null)[]>([])
  const sway = useRef<THREE.Group>(null)
  const cursor = useRef<THREE.Mesh>(null)
  const knob = useRef<THREE.Mesh>(null)
  const button = useRef<THREE.Mesh>(null)
  const spinner = useRef<THREE.Mesh>(null)

  const geo = useMemo(() => {
    const panelEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(PW, 0.024, PD))
    // Layer 0: the markup, as wireframe boxes
    const parts = LAYOUT.map(b => {
      const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w, 0.03, b.d))
      e.translate(b.x, 0.03, b.z)
      return e
    })
    const count = parts.reduce((n, p) => n + p.attributes.position.count, 0)
    const pos = new Float32Array(count * 3)
    let o = 0
    for (const p of parts) {
      pos.set(p.attributes.position.array as Float32Array, o)
      o += p.attributes.position.count * 3
      p.dispose()
    }
    const wire = new THREE.BufferGeometry()
    wire.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { panelEdges, wire }
  }, [])
  useEffect(() => () => Object.values(geo).forEach(g => g.dispose()), [geo])

  const fills = useMemo(
    () => [color, '#8d7bd0', '#e9bc52', '#6fdcf2', '#ff6a5c', '#f4efe4', '#5a4784'],
    [color],
  )

  useFrame(() => {
    const { focus, time, still } = drive.current
    const spread = 0.21 + 0.21 * smoothstep(0, 1, focus)
    layers.current.forEach((g, l) => {
      if (g) g.position.y = 0.12 + l * spread + (still ? 0 : Math.sin(time * 1.3 + l * 0.8) * 0.012)
    })
    if (sway.current) sway.current.rotation.y = still ? -0.25 : Math.sin(time * 0.35) * 0.3 - 0.1
    // The cursor moves to the toggle, flips it, moves to the button and presses it
    const c = (time * 0.42) % 2
    const t = c < 1 ? smoothstep(0.1, 0.8, c) : 1 - smoothstep(1.1, 1.8, c)
    if (cursor.current) {
      cursor.current.position.x = THREE.MathUtils.lerp(-0.5, 0.2, t)
      cursor.current.position.z = THREE.MathUtils.lerp(-0.13, -0.13, t) + 0.12
    }
    if (knob.current) knob.current.position.x = -0.5 + (c > 1.75 || c < 0.1 ? 0.06 : -0.06)
    if (button.current) button.current.scale.y = c > 0.85 && c < 1.05 ? 0.45 : 1
    if (spinner.current) spinner.current.rotation.z = -time * 3
  })

  const glass = (l: number) => (
    <>
      <mesh>
        <boxGeometry args={[PW, 0.024, PD]} />
        <meshStandardMaterial color={color} transparent opacity={l === 3 ? 0.16 : 0.09} metalness={0.2} roughness={0.15} depthWrite={false} />
      </mesh>
      <lineSegments geometry={geo.panelEdges}>
        <lineBasicMaterial color={color} transparent opacity={l === 3 ? 1 : 0.65} />
      </lineSegments>
    </>
  )

  return (
    <group>
      <Plate size={1.86} />
      <group ref={sway}>
        {/* 0: markup */}
        <group ref={el => void (layers.current[0] = el)}>
          {glass(0)}
          <lineSegments geometry={geo.wire}>
            <lineBasicMaterial color="#f4efe4" transparent opacity={0.55} />
          </lineSegments>
        </group>
        {/* 1: styles */}
        <group ref={el => void (layers.current[1] = el)}>
          {glass(1)}
          {LAYOUT.map((b, i) => (
            <mesh key={i} position={[b.x, 0.026, b.z]}>
              <boxGeometry args={[b.w, 0.028, b.d]} />
              <meshStandardMaterial color={fills[i]} emissive={fills[i]} emissiveIntensity={0.35} roughness={0.5} />
            </mesh>
          ))}
        </group>
        {/* 2: behaviour */}
        <group ref={el => void (layers.current[2] = el)}>
          {glass(2)}
          <mesh position={[-0.5, 0.03, -0.13]}>
            <boxGeometry args={[0.24, 0.03, 0.11]} />
            <meshStandardMaterial color="#2a2140" roughness={0.5} />
          </mesh>
          <mesh ref={knob} position={[-0.56, 0.06, -0.13]}>
            <sphereGeometry args={[0.045, 16, 12]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
          </mesh>
          <mesh ref={button} position={[0.2, 0.04, -0.13]}>
            <boxGeometry args={[0.34, 0.05, 0.12]} />
            <meshStandardMaterial color="#e9bc52" emissive="#e9bc52" emissiveIntensity={0.3} roughness={0.4} />
          </mesh>
          <mesh ref={spinner} position={[0.19, 0.04, 0.15]} rotation-x={-Math.PI / 2}>
            <torusGeometry args={[0.07, 0.012, 8, 32, Math.PI * 1.5]} />
            <meshBasicMaterial color="#6fdcf2" />
          </mesh>
          <mesh ref={cursor} position={[-0.5, 0.16, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.045, 0.13, 3]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
          </mesh>
        </group>
        {/* 3: the browser window */}
        <group ref={el => void (layers.current[3] = el)}>
          {glass(3)}
          <mesh position={[0, 0.026, -0.44]}>
            <boxGeometry args={[PW - 0.02, 0.02, 0.12]} />
            <meshStandardMaterial color="#3a2a5c" roughness={0.4} />
          </mesh>
          {['#ff6a5c', '#e9bc52', '#6fdcf2'].map((c, i) => (
            <mesh key={c} position={[-0.66 + i * 0.075, 0.04, -0.44]}>
              <cylinderGeometry args={[0.024, 0.024, 0.02, 16]} />
              <meshBasicMaterial color={c} />
            </mesh>
          ))}
          <mesh position={[0.12, 0.04, -0.44]}>
            <boxGeometry args={[0.8, 0.012, 0.06]} />
            <meshStandardMaterial color="#f4efe4" emissive="#f4efe4" emissiveIntensity={0.15} />
          </mesh>
        </group>
      </group>
      <Glow color={color} drive={drive} y={0.75} scale={2.4} />
    </group>
  )
}

/* ── Open source: a git history; the branches come from the other three cores ── */

const STEP = 0.21
const Y0 = 0.14
const TRUNK = 8
const trunkY = (k: number) => Y0 + k * STEP

function GitCore({ color, drive }: CoreProps) {
  const spin = useRef<THREE.Group>(null)
  const commitsRef = useRef<THREE.InstancedMesh>(null)
  const sigMat = useRef<THREE.PointsMaterial>(null)
  const glow = useMemo(glowTexture, [])

  const graph = useMemo(() => {
    const others = DOMAINS.filter(d => d.id !== 'oss')
    const spec = [
      { angle: 0.35, from: 0, to: 3 as number | null, r: 0.56, color: others[0].color },
      { angle: 2.45, from: 2, to: 5 as number | null, r: 0.62, color: others[1].color },
      { angle: 4.45, from: 4, to: null, r: 0.52, color: others[2].color },
    ]
    const dir = (a: number) => new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
    const branches = spec.map(b => {
      const D = dir(b.angle)
      const yf = trunkY(b.from)
      const pts = [new THREE.Vector3(0, yf, 0), D.clone().multiplyScalar(b.r * 0.32).setY(yf + 0.1), D.clone().multiplyScalar(b.r).setY(yf + 0.3)]
      if (b.to !== null) {
        const ym = trunkY(b.to)
        pts.push(D.clone().multiplyScalar(b.r).setY(ym - 0.3), D.clone().multiplyScalar(b.r * 0.32).setY(ym - 0.1), new THREE.Vector3(0, ym, 0))
      } else {
        pts.push(D.clone().multiplyScalar(b.r).setY(trunkY(TRUNK - 1) + 0.16))
      }
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
      const tube = new THREE.TubeGeometry(curve, 48, 0.017, 6, false)
      const at = b.to !== null ? [0.36, 0.64] : [0.42, 0.72, 1]
      return { ...b, curve, tube, at }
    })
    // Commits: the trunk first, then each branch's
    const commits: { p: THREE.Vector3; c: THREE.Color; s: number; tip?: boolean }[] = []
    const gold = new THREE.Color(color)
    for (let k = 0; k < TRUNK; k++) {
      const merge = spec.some(b => b.to === k)
      commits.push({ p: new THREE.Vector3(0, trunkY(k), 0), c: gold, s: merge ? 1.4 : 1 })
    }
    for (const b of branches)
      b.at.forEach(t => commits.push({ p: b.curve.getPointAt(t), c: new THREE.Color(b.color), s: 1, tip: t === 1 }))
    const signals = Array.from({ length: 12 }, (_, i) => ({ path: i % 4, t: i / 12 }))
    const sig = new THREE.BufferGeometry()
    sig.setAttribute('position', new THREE.BufferAttribute(new Float32Array(signals.length * 3), 3))
    return { branches, commits, signals, sig }
  }, [color])
  useEffect(
    () => () => {
      graph.branches.forEach(b => b.tube.dispose())
      graph.sig.dispose()
    },
    [graph],
  )

  useLayoutEffect(() => {
    const m = commitsRef.current
    if (!m) return
    graph.commits.forEach((c, i) => {
      m.setMatrixAt(i, tmpM.compose(c.p, tmpQ.identity(), tmpV.setScalar(c.s)))
      m.setColorAt(i, c.c)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [graph])

  useFrame(() => {
    const { focus, time, still } = drive.current
    if (spin.current) spin.current.rotation.y = time * (0.12 + 0.3 * focus)
    const m = commitsRef.current
    if (m && m.instanceColor) {
      graph.commits.forEach((c, i) => {
        // History replays bottom to top
        const wave = still ? 0 : Math.pow(0.5 + 0.5 * Math.sin(time * 2.2 - c.p.y * 5), 6)
        tmpC.copy(c.c).multiplyScalar(0.6 + 0.3 * focus).lerp(WHITE, wave * (0.25 + 0.6 * focus))
        m.setColorAt(i, tmpC)
        if (c.tip) {
          const s = 1 + (still ? 0 : 0.45 * Math.pow(0.5 + 0.5 * Math.sin(time * 3), 3))
          m.setMatrixAt(i, tmpM.compose(c.p, tmpQ.identity(), tmpV.setScalar(s)))
          m.instanceMatrix.needsUpdate = true
        }
      })
      m.instanceColor.needsUpdate = true
    }
    // Signals: one climbing the trunk, others riding the branches
    const pos = graph.sig.attributes.position as THREE.BufferAttribute
    graph.signals.forEach((s, k) => {
      s.t = (s.t + (still ? 0 : 0.004 + 0.006 * focus)) % 1
      if (s.path === 3) tmpV.set(0, Y0 + s.t * (trunkY(TRUNK - 1) - Y0), 0)
      else graph.branches[s.path].curve.getPointAt(s.t, tmpV)
      pos.setXYZ(k, tmpV.x, tmpV.y, tmpV.z)
    })
    pos.needsUpdate = true
    if (sigMat.current) sigMat.current.opacity = still ? 0 : 0.4 + 0.6 * focus
  })

  return (
    <group>
      <mesh position-y={0.012}>
        <cylinderGeometry args={[0.66, 0.68, 0.024, 48]} />
        <meshStandardMaterial color="#1b1626" metalness={0.6} roughness={0.42} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.026}>
        <ringGeometry args={[0.7, 0.76, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} />
      </mesh>
      <group ref={spin}>
        <mesh position-y={(Y0 + trunkY(TRUNK - 1)) / 2}>
          <cylinderGeometry args={[0.024, 0.024, trunkY(TRUNK - 1) - Y0, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} metalness={0.8} roughness={0.3} />
        </mesh>
        {graph.branches.map(b => (
          <mesh key={b.angle} geometry={b.tube}>
            <meshStandardMaterial color={b.color} emissive={b.color} emissiveIntensity={0.45} metalness={0.4} roughness={0.35} />
          </mesh>
        ))}
        <instancedMesh ref={commitsRef} args={[undefined, undefined, graph.commits.length]}>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshBasicMaterial />
        </instancedMesh>
        <points geometry={graph.sig}>
          <pointsMaterial ref={sigMat} map={glow} color="#fff4cc" size={0.2} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
      </group>
      <Glow color={color} drive={drive} y={0.9} scale={2.4} />
    </group>
  )
}
