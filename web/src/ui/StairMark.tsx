import { cx } from './cx'
import styles from './StairMark.module.css'

/** Знак платформы: четыре ступени пути идея → валидация → MVP → питч, каждая следующая насыщеннее.
 *  `rise`: ступени поднимаются по очереди при появлении (одно событие экрана входа). */
export function StairMark({ size = 40, rise = false, className }: { size?: number; rise?: boolean; className?: string }) {
  const h = [8, 15, 22, 30]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cx(rise && styles.rise, className)}
      fill="currentColor"
    >
      {h.map((v, i) => (
        <rect
          key={i}
          className={styles.step}
          style={{ ['--i' as string]: i }}
          x={3 + i * 9.5}
          y={36 - v}
          width="7"
          height={v}
          rx="1.5"
          fillOpacity={0.25 + i * 0.25}
        />
      ))}
    </svg>
  )
}
