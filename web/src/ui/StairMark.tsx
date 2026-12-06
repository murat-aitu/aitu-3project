/** Знак платформы: четыре ступени пути идея → валидация → MVP → питч. Последняя ступень золотая. */
export function StairMark({ size = 40, accent = true, className }: { size?: number; accent?: boolean; className?: string }) {
  const h = [8, 15, 22, 30]
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className={className} fill="currentColor">
      {h.map((v, i) => (
        <rect
          key={i}
          x={3 + i * 9.5}
          y={36 - v}
          width="7"
          height={v}
          rx="1.5"
          fill={accent && i === 3 ? 'var(--color-accent)' : 'currentColor'}
          fillOpacity={i === 3 ? 1 : 0.35 + i * 0.2}
        />
      ))}
    </svg>
  )
}
