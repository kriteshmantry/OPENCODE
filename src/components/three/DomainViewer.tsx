import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { domainById, type DomainId } from '../../data/domains'
import { CoreModel, CoreMount, type Drive } from './cores'

export interface DomainViewerProps {
  id: DomainId
  reduced: boolean
  /** Extra turn in radians, set by dragging or the arrow keys */
  turn: React.RefObject<number>
  onReady?: () => void
}

/** One core on its own piece of die, turning slowly; switching domains grows the new core out of the die */
export default function DomainViewer({ id, reduced, turn, onReady }: DomainViewerProps) {
  const domain = domainById(id)!
  const drive = useMemo(() => ({ current: { grow: 0, focus: 1, time: 0, still: reduced } as Drive }), [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    drive.current.grow = reduced ? 1 : 0
    drive.current.still = reduced
  }, [id, reduced, drive])
  useEffect(() => {
    const t = window.setTimeout(() => onReady?.(), 150)
    return () => window.clearTimeout(t)
  }, [onReady])

  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      camera={{ fov: 30, near: 0.1, far: 60, position: [0, 3.3, 5.3] }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0.82, 0)
        gl.setClearColor(0x000000, 0)
      }}
    >
      <ambientLight intensity={0.6} color="#cbbff0" />
      <directionalLight position={[4, 8, 6]} intensity={1.5} color="#fff2df" />
      <directionalLight position={[-6, 4, -5]} intensity={1.1} color="#a796ff" />
      <Environment resolution={128} frames={1} environmentIntensity={0.6}>
        <Lightformer form="rect" intensity={2.4} color="#fff3dc" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#9d86ff" position={[-6, 2, -3]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#ffd38a" position={[6, 2, 3]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
      </Environment>
      <Turntable drive={drive} turn={turn} reduced={reduced}>
        <Tile color={domain.color} />
        <group position-y={0.1}>
          <CoreMount drive={drive} key={id}>
            <CoreModel id={id} color={domain.color} drive={drive} />
          </CoreMount>
        </group>
      </Turntable>
    </Canvas>
  )
}

function Turntable({
  children,
  drive,
  turn,
  reduced,
}: {
  children: React.ReactNode
  drive: { current: Drive }
  turn: React.RefObject<number>
  reduced: boolean
}) {
  const g = useRef<THREE.Group>(null)
  const spin = useRef(-0.6)
  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05)
    if (reduced) {
      drive.current.grow = 1
      drive.current.time = 1.2
    } else {
      drive.current.grow = Math.min(1, drive.current.grow + d * 1.1)
      drive.current.time = state.clock.elapsedTime
      spin.current += d * 0.22
    }
    const el = g.current
    if (el) {
      const want = spin.current + (turn.current ?? 0)
      el.rotation.y += (want - el.rotation.y) * (reduced ? 1 : 1 - Math.exp(-d * 6))
    }
  })
  return <group ref={g}>{children}</group>
}

/** A square of die: iridescent silicon, a cell grid, the core's outline and its bond pads */
function Tile({ color }: { color: string }) {
  const tex = useMemo(() => {
    const s = 512
    const c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d')!
    g.strokeStyle = 'rgba(255,255,255,0.08)'
    g.lineWidth = 1
    for (let v = 0; v <= s; v += 10) {
      g.beginPath()
      g.moveTo(v, 0)
      g.lineTo(v, s)
      g.moveTo(0, v)
      g.lineTo(s, v)
      g.stroke()
    }
    g.strokeStyle = color
    g.lineWidth = 4
    g.globalAlpha = 0.85
    g.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84)
    g.globalAlpha = 0.12
    g.fillStyle = color
    g.fillRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84)
    g.globalAlpha = 1
    g.fillStyle = 'rgba(232,224,242,0.9)'
    for (let i = 0; i < 9; i++) {
      const p = s * 0.16 + (i * s * 0.68) / 8
      for (const [x, y] of [
        [p, s * 0.035],
        [p, s * 0.965],
        [s * 0.035, p],
        [s * 0.965, p],
      ])
        g.fillRect(x - 5, y - 5, 10, 10)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [color])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group>
      <mesh position-y={-0.08}>
        <boxGeometry args={[2.9, 0.16, 2.9]} />
        <meshStandardMaterial color="#17141d" metalness={0.15} roughness={0.55} />
      </mesh>
      <mesh position-y={0.04}>
        <boxGeometry args={[2.3, 0.08, 2.3]} />
        <meshPhysicalMaterial color="#4a3d7a" metalness={0.65} roughness={0.2} iridescence={1} iridescenceIOR={1.4} iridescenceThicknessRange={[180, 720]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.082}>
        <planeGeometry args={[2.3, 2.3]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
