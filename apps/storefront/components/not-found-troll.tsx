'use client'

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { registerPoke } from '@/lib/not-found'
import styles from './not-found.module.css'

const IMG = '/images/not-found'

const FACES = ['happy', 'curious', 'wow', 'dizzy'] as const
type Face = (typeof FACES)[number]

type CSSVars = CSSProperties & Record<`--${string}`, string | number>

type Particle = {
  x: number
  y: number
  w: number
  h: number
  color: string
  dx: string
  dy: string
  rot: string
  delay: string
  round?: boolean
}

const PARTICLES: Particle[] = [
  { x: 46, y: 30, w: 6, h: 6, color: '#FFB347', dx: '-8rem', dy: '-4.2rem', rot: '-140deg', delay: '0ms' },
  { x: 52, y: 28, w: 5, h: 5, color: '#F7EBCB', dx: '2.2rem', dy: '-5.4rem', rot: '110deg', delay: '20ms' },
  { x: 48, y: 34, w: 4, h: 7, color: '#93AD7E', dx: '-4rem', dy: '-5.8rem', rot: '-80deg', delay: '40ms' },
  { x: 54, y: 34, w: 4, h: 7, color: '#EC947B', dx: '5.5rem', dy: '-4.2rem', rot: '150deg', delay: '0ms' },
  { x: 50, y: 32, w: 5, h: 5, color: '#FFB347', dx: '-2.5rem', dy: '-6rem', rot: '90deg', delay: '70ms' },
  { x: 44, y: 36, w: 4, h: 4, color: '#F7EBCB', dx: '-6.5rem', dy: '-1.5rem', rot: '70deg', delay: '30ms' },
  { x: 56, y: 36, w: 5, h: 5, color: '#FFB347', dx: '7rem', dy: '-2.2rem', rot: '-100deg', delay: '50ms' },
  { x: 50, y: 30, w: 3, h: 6, color: '#B4C99B', dx: '0.5rem', dy: '-6.2rem', rot: '160deg', delay: '10ms' },
  { x: 48, y: 38, w: 4, h: 4, color: '#EC947B', dx: '-5.5rem', dy: '1.2rem', rot: '120deg', delay: '60ms' },
  { x: 54, y: 38, w: 4, h: 4, color: '#F7EBCB', dx: '5rem', dy: '1.5rem', rot: '-130deg', delay: '40ms' },
  { x: 45, y: 28, w: 5, h: 5, color: '#FFB347', dx: '-9.5rem', dy: '-2.5rem', rot: '180deg', delay: '90ms' },
  { x: 55, y: 28, w: 5, h: 5, color: '#93AD7E', dx: '9.5rem', dy: '-2rem', rot: '-170deg', delay: '80ms' },
]

const SPARKLES = [
  { left: '4%', top: '12%', color: '#FFB347', delay: '0s' },
  { left: '95%', top: '9%', color: '#F7EBCB', delay: '0.9s' },
  { left: '1%', top: '64%', color: '#EC947B', delay: '1.6s' },
  { left: '91%', top: '86%', color: '#B4C99B', delay: '2.2s' },
]

function confettiStyle(p: Particle): CSSVars {
  return {
    left: `${p.x}%`,
    top: `${p.y}%`,
    width: p.w,
    height: p.h,
    backgroundColor: p.color,
    borderRadius: p.round ? '9999px' : undefined,
    '--dx': p.dx,
    '--dy': p.dy,
    '--rot': p.rot,
    '--delay': p.delay,
  }
}

export function NotFoundTroll({
  bubbles,
  tapHint,
  birdAria,
  mushroomAria,
  critterAria,
}: {
  bubbles: readonly string[]
  tapHint: string
  birdAria: string
  mushroomAria: string
  critterAria: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const reactionTimer = useRef<number | null>(null)
  const pokeStamps = useRef<number[]>([])

  const [tracking, setTracking] = useState(false)
  const [reaction, setReaction] = useState<'wow' | 'dizzy' | null>(null)
  const [burst, setBurst] = useState(0)
  const [bubbleIndex, setBubbleIndex] = useState(0)
  const [chirps, setChirps] = useState(0)
  const [boings, setBoings] = useState(0)
  const [critterHops, setCritterHops] = useState(0)

  useEffect(
    () => () => {
      if (reactionTimer.current !== null) window.clearTimeout(reactionTimer.current)
    },
    []
  )

  const startReaction = (kind: 'wow' | 'dizzy', duration: number) => {
    if (reactionTimer.current !== null) window.clearTimeout(reactionTimer.current)
    setReaction(kind)
    reactionTimer.current = window.setTimeout(() => setReaction(null), duration)
  }

  const poke = () => {
    setBubbleIndex((index) => (index + 1) % bubbles.length)
    setBurst((count) => count + 1)
    const result = registerPoke(pokeStamps.current, Date.now())
    pokeStamps.current = result.recent
    startReaction(result.reaction, result.reaction === 'dizzy' ? 1500 : 900)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    // Head centre in the 184x132 scene sits near (108, 45).
    const dx = event.clientX - (rect.left + rect.width * 0.587)
    const dy = event.clientY - (rect.top + rect.height * 0.341)
    const nx = Math.max(-1, Math.min(1, dx / (rect.width * 0.45)))
    const ny = Math.max(-1, Math.min(1, dy / (rect.height * 0.45)))
    stage.style.setProperty('--eye-x', (nx * 1.25).toFixed(2))
    stage.style.setProperty('--eye-y', (ny * 1.8).toFixed(2))
    if (!tracking) setTracking(true)
  }

  const onPointerLeave = () => {
    const stage = stageRef.current
    if (stage) {
      stage.style.setProperty('--eye-x', '0')
      stage.style.setProperty('--eye-y', '0')
    }
    setTracking(false)
  }

  const face: Face = reaction ?? (tracking ? 'curious' : 'happy')
  const odd = burst % 2 === 1
  const artReaction =
    reaction === 'wow'
      ? odd
        ? styles.hopA
        : styles.hopB
      : reaction === 'dizzy'
        ? odd
          ? styles.wobbleA
          : styles.wobbleB
        : ''
  const signReaction = reaction ? (odd ? styles.signA : styles.signB) : ''
  const birdReaction = chirps > 0 ? (chirps % 2 === 1 ? styles.birdFlyA : styles.birdFlyB) : ''
  const mushReaction = boings > 0 ? (boings % 2 === 1 ? styles.boingA : styles.boingB) : ''
  const critterReaction =
    critterHops > 0 ? (critterHops % 2 === 1 ? styles.critterHopA : styles.critterHopB) : ''

  return (
    <div className="relative mx-auto w-full max-w-[400px] pb-2 pt-16 sm:max-w-[460px] sm:pt-20 lg:max-w-[510px]">
      <div
        key={bubbleIndex}
        role="status"
        aria-live="polite"
        className={`${styles.bubble} rounded-2xl border-[3px] border-[#4D2830] bg-ivory-100 px-4 py-2.5 text-center text-[13px] font-bold leading-snug text-[#3F2428] shadow-[4px_4px_0_0_rgba(255,179,71,0.45)] sm:text-sm`}
      >
        {bubbles[bubbleIndex]}
        <span
          aria-hidden
          className="absolute -bottom-[8px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#4D2830] bg-ivory-100"
        />
      </div>

      <div
        ref={stageRef}
        className={`relative aspect-[184/132] w-full ${styles.stage}`}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <div aria-hidden className={styles.glow} />

        {SPARKLES.map((sparkle) => (
          <span
            key={sparkle.left}
            aria-hidden
            className={styles.sparkle}
            style={{
              left: sparkle.left,
              top: sparkle.top,
              width: 4,
              height: 4,
              backgroundColor: sparkle.color,
              boxShadow: `0 0 10px 2px ${sparkle.color}80`,
              animationDelay: sparkle.delay,
            }}
          />
        ))}

        <div aria-hidden className={`${styles.art} ${artReaction}`}>
          <img
            src={`${IMG}/bg.svg`}
            alt=""
            draggable={false}
            className={`${styles.layer} ${styles.zBg}`}
          />

          <div className={`${styles.birdWrap} ${birdReaction}`}>
            <img
              src={`${IMG}/bird-up.svg`}
              alt=""
              draggable={false}
              className={`${styles.layer} ${styles.birdUp}`}
            />
            <img
              src={`${IMG}/bird-down.svg`}
              alt=""
              draggable={false}
              className={`${styles.layer} ${styles.birdDown}`}
            />
          </div>

          <img
            src={`${IMG}/troll.svg`}
            alt=""
            draggable={false}
            className={`${styles.layer} ${styles.zTroll}`}
          />
          <img
            src={`${IMG}/sign.svg`}
            alt=""
            draggable={false}
            className={`${styles.layer} ${styles.zSign} ${styles.sign} ${signReaction}`}
          />
          <img
            src={`${IMG}/hand.svg`}
            alt=""
            draggable={false}
            className={`${styles.layer} ${styles.zHand}`}
          />

          <div className={`${styles.mushWrap} ${mushReaction}`}>
            <img src={`${IMG}/mushroom.svg`} alt="" draggable={false} className={styles.layer} />
          </div>
          <div className={`${styles.critterWrap} ${critterReaction}`}>
            <img src={`${IMG}/critter.svg`} alt="" draggable={false} className={styles.layer} />
          </div>

          {FACES.map((name) => (
            <img
              key={name}
              src={`${IMG}/face-${name}.svg`}
              alt=""
              draggable={false}
              className={`${styles.layer} ${styles.zFace} ${
                face === name ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
          <img
            src={`${IMG}/pupils.svg`}
            alt=""
            draggable={false}
            className={`${styles.layer} ${styles.zPupils} ${
              face === 'curious' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        <button type="button" className={styles.mainTap} onClick={poke} aria-label={tapHint} />

        <button
          type="button"
          className={`${styles.hotspot} ${styles.hotspotBird}`}
          onClick={() => setChirps((count) => count + 1)}
          aria-label={birdAria}
        />
        <button
          type="button"
          className={`${styles.hotspot} ${styles.hotspotMush}`}
          onClick={() => setBoings((count) => count + 1)}
          aria-label={mushroomAria}
        />
        <button
          type="button"
          className={`${styles.hotspot} ${styles.hotspotCritter}`}
          onClick={() => setCritterHops((count) => count + 1)}
          aria-label={critterAria}
        />

        {burst > 0 && (
          <div
            key={burst}
            aria-hidden
            className="pointer-events-none absolute inset-0 z-[60] overflow-visible"
          >
            {PARTICLES.map((particle, index) => (
              <span
                key={index}
                className={`${styles.confetti} absolute`}
                style={confettiStyle(particle)}
              />
            ))}
          </div>
        )}
      </div>

      <p className="mt-1 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-obsidian-300">
        {tapHint}
      </p>
    </div>
  )
}
