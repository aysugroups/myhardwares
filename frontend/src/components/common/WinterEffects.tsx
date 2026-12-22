import { useMemo } from 'react'

const flakes = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  left: (index * 37 + 11) % 100,
  delay: (index % 9) * -1.7,
  duration: 11 + (index % 7) * 2,
  size: 3 + (index % 4),
  opacity: 0.28 + (index % 5) * 0.11,
}))

export function WinterEffects() {
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  if (reducedMotion) return null

  return (
    <>
      <div className="holiday-ribbon" role="note">
        <span className="holiday-ribbon__sparkle" aria-hidden="true">✦</span>
        <span>SEASON OF GIVING</span>
        <span className="holiday-ribbon__dot" aria-hidden="true">·</span>
        <strong>Christmas Specials &amp; New Year Deals</strong>
        <span className="holiday-ribbon__year">2027</span>
        <span className="holiday-ribbon__sparkle" aria-hidden="true">✦</span>
      </div>
      <div className="winter-snow" aria-hidden="true">
        {flakes.map((flake) => (
          <span
            className="winter-snow__flake"
            key={flake.id}
            style={{
              left: `${flake.left}%`,
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
            }}
          />
        ))}
      </div>
    </>
  )
}
