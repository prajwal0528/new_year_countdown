import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { NumberSwarm, Firework } from './Scene.jsx'

// Midnight, 1 January 2027, Indian Standard Time
const MIDNIGHT = new Date('2027-01-01T00:00:00+05:30').getTime()
// Rehearsal: add ?test=20 to the address to reach "midnight" in 20 seconds
const test = Number(new URLSearchParams(window.location.search).get('test'))
const TARGET = test > 0 ? Date.now() + test * 1000 : MIDNIGHT

const secondsLeft = () => Math.max(0, Math.ceil((TARGET - Date.now()) / 1000))

function Logo({ name, side }) {
  const [missing, setMissing] = useState(false)
  return (
    <div className={`logo ${side}`}>
      {missing
        ? <span>{name}</span>
        : <img src={`/${name}.png`} alt={name} onError={() => setMissing(true)} />}
    </div>
  )
}

// One flip card: the old number folds down to reveal the new one
function FlipCard({ label, value, previous }) {
  const now = String(value).padStart(2, '0')
  const old = String(previous).padStart(2, '0')
  return (
    <div className="unit">
      <div className="card" role="img" aria-label={`${now} ${label}`}>
        <div className="half top"><b>{now}</b></div>
        <div className="half bottom"><b>{old}</b></div>
        <div className="half top flap-top" key={`t${now}`}><b>{old}</b></div>
        <div className="half bottom flap-bottom" key={`b${now}`}><b>{now}</b></div>
      </div>
      <span>{label}</span>
    </div>
  )
}

export default function App() {
  const [left, setLeft] = useState(secondsLeft)
  const done = left === 0
  const final = !done && left <= 10

  useEffect(() => {
    const id = setInterval(() => setLeft(secondsLeft()), 200)
    return () => clearInterval(id)
  }, [])

  const hours = Math.floor(left / 3600)
  const minutes = Math.floor(left / 60) % 60
  const seconds = left % 60
  // [label, value now, value one tick ago]
  const clock = [
    ['Hours', hours, Math.floor((left + 1) / 3600)],
    ['Minutes', minutes, Math.floor((left + 1) / 60) % 60],
    ['Seconds', seconds, (left + 1) % 60],
  ]

  return (
    <main>
      <Canvas camera={{ position: [0, 0, 8], fov: 60 }} dpr={[1, 2]}>
        {(final || done) && <NumberSwarm text={done ? '2027' : String(left)} lift={done} />}
        {done && [0, 0.5, 1, 1.5, 2].map((d) => <Firework key={d} delay={d} />)}
      </Canvas>

      <Logo name="SenorAIC" side="left" />
      <Logo name="Youth4Impact" side="right" />

      {final && <p className="hint">The new year begins in</p>}

      {!done && !final && (
        <section className="count">
          <h2>Countdown to <span className="year">2027</span></h2>
          <p className="quote">Say goodbye to 2026 before the clock hits zero.</p>
          <div className="clock">
            {clock.map(([label, value, previous]) => (
              <FlipCard key={label} label={label} value={value} previous={previous} />
            ))}
          </div>
          <footer>Presented by SenorAIC and Youth4Impact Trust</footer>
        </section>
      )}

      {done && (
        <section className="wish">
          <h1>Happy New Year</h1>
          <p className="line">
            Here’s to the vision to launch, the resilience to scale, and the right people cheering beside you when you succeed.
          </p>
          <p className="from">
            With warm wishes from the team of
            <strong>SenorAIC &amp; Youth4Impact Trust</strong>
          </p>
        </section>
      )}
    </main>
  )
}