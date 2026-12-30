import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const COUNT = 5000
const COLORS = ['#ffb627', '#ff4d8d', '#2ee6c5', '#8f7bff', '#fff3d6']

// Draws text on a hidden canvas and returns its pixels as 3D points
function textPoints(text) {
  const c = document.createElement('canvas')
  c.width = 500
  c.height = 200
  const g = c.getContext('2d')
  g.fillStyle = '#fff'
  g.font = '900 170px Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 250, 108)
  const { data } = g.getImageData(0, 0, 500, 200)
  const pts = []
  for (let y = 0; y < 200; y += 3)
    for (let x = 0; x < 500; x += 3)
      if (data[(y * 500 + x) * 4 + 3] > 128) pts.push([(x - 250) / 50, (100 - y) / 50])
  return pts
}

// Glowing particles that reshape into each number
export function NumberSwarm({ text, lift }) {
  const points = useRef()
  const { width, height } = useThree((s) => s.viewport)

  const { positions, colors, targets } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3).map(() => (Math.random() - 0.5) * 14)
    const colors = new Float32Array(COUNT * 3)
    const color = new THREE.Color()
    for (let i = 0; i < COUNT; i++)
      color.set(COLORS[i % COLORS.length]).toArray(colors, i * 3)
    return { positions, colors, targets: new Float32Array(COUNT * 3) }
  }, [])

  useMemo(() => {
    const pts = textPoints(text)
    for (let i = 0; i < COUNT; i++) {
      const [x, y] = pts[Math.floor(Math.random() * pts.length)]
      targets.set([x, y, (Math.random() - 0.5) * 0.3], i * 3)
    }
  }, [text, targets])

  useFrame((_, delta) => {
    const ease = 1 - Math.exp(-delta * 7)
    for (let i = 0; i < COUNT * 3; i++) positions[i] += (targets[i] - positions[i]) * ease
    points.current.geometry.attributes.position.needsUpdate = true
    // Final countdown fills the screen; 2027 sits smaller above the greeting
    const scale = lift ? Math.min(1, width / 9) * 0.65 : Math.min(height * 0.23, width * 0.2)
    points.current.scale.setScalar(scale)
    points.current.position.y += ((lift ? 2.1 : 0) - points.current.position.y) * ease
  })

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={lift ? 0.055 : 0.085} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

const SPARKS = 220

export function Firework({ delay }) {
  const points = useRef()
  const material = useRef()
  const age = useRef(-delay)
  const positions = useMemo(() => new Float32Array(SPARKS * 3), [])
  const speeds = useMemo(() => new Float32Array(SPARKS * 3), [])
  const { width, height } = useThree((s) => s.viewport)

  function launch() {
    age.current = 0
    const x = (Math.random() - 0.5) * width * 0.8
    const y = Math.random() * height * 0.35
    material.current.color.set(COLORS[Math.floor(Math.random() * 4)])
    const v = new THREE.Vector3()
    for (let i = 0; i < SPARKS; i++) {
      v.randomDirection().multiplyScalar(1.5 + Math.random())
      positions.set([x, y, -1], i * 3)
      v.toArray(speeds, i * 3)
    }
    points.current.visible = true
  }

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const before = age.current
    age.current += dt
    if ((before < 0 && age.current >= 0) || age.current > 2.4) launch()
    if (age.current < 0) return
    for (let i = 0; i < SPARKS; i++) {
      speeds[i * 3 + 1] -= 1.2 * dt
      for (let k = 0; k < 3; k++) {
        speeds[i * 3 + k] *= 1 - dt * 0.8
        positions[i * 3 + k] += speeds[i * 3 + k] * dt
      }
    }
    material.current.opacity = Math.max(0, 1 - age.current / 2)
    points.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={points} visible={false} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={material} size={0.07} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

// Countdown background: drifting embers and two slowly turning rings
export function Backdrop() {
  const stars = useRef()
  const rings = useRef()
  const { width, height } = useThree((s) => s.viewport)
  const positions = useMemo(
    () => new Float32Array(900 * 3).map((_, i) => (Math.random() - 0.5) * [30, 18, 6][i % 3]),
    []
  )

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    stars.current.rotation.z = t * 0.02
    rings.current.children[0].rotation.set(1.15, t * 0.2, t * 0.1)
    rings.current.children[1].rotation.set(-1.15, -t * 0.15, -t * 0.08)
  })

  return (
    <>
      <points ref={stars} position={[0, 0, -3]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.06} color="#ffd98a" transparent opacity={0.8} />
      </points>
      <group ref={rings} position={[0, 0, -2]} scale={Math.max(width, height) / 11}>
        {['#ffb627', '#ff4d8d'].map((color, i) => (
          <mesh key={color}>
            <torusGeometry args={[4.6 + i * 0.7, 0.018, 8, 160]} />
            <meshBasicMaterial color={color} transparent opacity={0.55} />
          </mesh>
        ))}
      </group>
    </>
  )
}

// Long countdown: HH:MM:SS made of particles. Only the digits that change move.
const cache = {}
function charPoints(ch) {
  if (cache[ch]) return cache[ch]
  const c = document.createElement('canvas')
  c.width = 100
  c.height = 160
  const g = c.getContext('2d')
  g.font = '900 150px Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(ch, 50, 88)
  const { data } = g.getImageData(0, 0, 100, 160)
  const pts = []
  for (let y = 0; y < 160; y += 3)
    for (let x = 0; x < 100; x += 3)
      if (data[(y * 100 + x) * 4 + 3] > 128) pts.push([(x - 50) / 100, (80 - y) / 100])
  return (cache[ch] = pts)
}

export function ClockSwarm({ parts }) {
  const points = useRef()
  const { width, height } = useThree((s) => s.viewport)
  const portrait = width < height
  // These sizes match --u in styles.css, so the labels line up
  const unit = portrait ? Math.min(width * 0.25, height * 0.075) : Math.min((width * 0.9) / 7, height * 0.2375)
  const text = parts.join(':')

  const slots = []
  if (portrait) {
    parts.forEach((p, row) => [...p].forEach((ch, i) => slots.push([ch, i - 0.5, 2.2 - row * 2.2])))
  } else {
    let x = -3.5
    for (const ch of text) {
      const w = ch === ':' ? 0.5 : 1
      slots.push([ch, x + w / 2, 0])
      x += w
    }
  }
  const sizes = slots.map(([ch]) => (ch === ':' ? 160 : 700))
  const total = sizes.reduce((a, b) => a + b, 0)

  const { positions, colors, targets } = useMemo(() => {
    const color = new THREE.Color()
    const colors = new Float32Array(total * 3)
    for (let i = 0; i < total; i++) color.set(COLORS[i % 2 ? 0 : 4]).toArray(colors, i * 3)
    const positions = new Float32Array(total * 3).map(() => (Math.random() - 0.5) * 14)
    return { positions, colors, targets: new Float32Array(total * 3) }
  }, [total])

  useMemo(() => {
    let n = 0
    slots.forEach(([ch, x, y], s) => {
      const pts = charPoints(ch)
      for (let i = 0; i < sizes[s]; i++, n++) {
        const [px, py] = pts[Math.floor((i * pts.length) / sizes[s])]
        targets.set([(x + px) * unit, (y + py) * unit, 0], n * 3)
      }
    })
  }, [text, unit, portrait, targets])

  useFrame((_, delta) => {
    const ease = 1 - Math.exp(-delta * 7)
    for (let i = 0; i < positions.length; i++) positions[i] += (targets[i] - positions[i]) * ease
    points.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={points} key={total} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={unit * 0.045} vertexColors transparent depthWrite={false} />
    </points>
  )
}