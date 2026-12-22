import { useMemo } from 'react'

const flakes = Array.from({ length: 58 }, (_, index) => ({
  id: index, left: (index * 37 + 11) % 100, delay: (index % 13) * -1.35,
  duration: 9 + (index % 9) * 1.8, size: 2 + (index % 5), opacity: 0.24 + (index % 6) * 0.1,
}))
const lights = Array.from({ length: 18 }, (_, index) => ({
  id: index, color: ['#ff6b45', '#ffd166', '#e9f4ff', '#65c7a5'][index % 4], delay: (index % 6) * -0.32,
}))

export function WinterEffects() {
  const reducedMotion = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  return (
    <>
      <div className="holiday-ribbon" role="note">
        <span className="holiday-ribbon__sparkle" aria-hidden="true">✦</span>
        <span>THE MOST WONDERFUL TIME</span><span className="holiday-ribbon__dot" aria-hidden="true">·</span>
        <strong>Christmas Cheer, New Year Beginnings</strong><span className="holiday-ribbon__year">2027</span>
        <span className="holiday-ribbon__sparkle" aria-hidden="true">✦</span>
      </div>
      <div className="holiday-mini-garland" aria-hidden="true">
        <span>🎄</span><span>🔔</span><span>✦</span><span>🎅</span><span>✧</span><span>🪔</span><span>🎁</span><span>✦</span><span>🎄</span>
      </div>
      {!reducedMotion && <>
        <div className="holiday-lights" aria-hidden="true"><span className="holiday-lights__wire" />
          {lights.map((light) => <span key={light.id} className="holiday-lights__bulb" style={{ left: (light.id / 17 * 100) + '%', backgroundColor: light.color, animationDelay: light.delay + 's' }} />)}
        </div>
        <div className="winter-snow" aria-hidden="true">
          {flakes.map((flake) => <span className="winter-snow__flake" key={flake.id} style={{ left: flake.left + '%', animationDelay: flake.delay + 's', animationDuration: flake.duration + 's', width: flake.size + 'px', height: flake.size + 'px', opacity: flake.opacity }} />)}
        </div>
      </>}
    </>
  )
}
