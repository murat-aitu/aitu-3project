import { useEffect, useState } from 'react'
import { useCountUp } from '../hooks/useCountUp'
import styles from './SegmentRing.module.css'

interface Props {
  /** Сколько сегментов закрашено. */
  value: number
  total?: number
  size?: number
  /** Подпись для скринридера. */
  label: string
}

const STROKE = 8
/** Просвет между сегментами в градусах. */
const GAP = 7

/** Кольцо из отдельных сегментов (по умолчанию 12 ступеней): закрашенные заполняются по очереди. */
export function SegmentRing({ value, total = 12, size = 168, label }: Props) {
  const r = (size - STROKE) / 2
  const circ = 2 * Math.PI * r
  const step = 360 / total
  const len = ((step - GAP) / 360) * circ
  const [filled, setFilled] = useState(false)
  const shown = useCountUp(value)

  useEffect(() => {
    // Два кадра: сначала пустое кольцо, затем включаем переход
    const id = requestAnimationFrame(() => setFilled(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div className={styles.ring} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <circle
            key={i}
            className={i < value && filled ? styles.on : styles.off}
            style={{ transitionDelay: filled ? `${i * 70}ms` : '0ms' }}
            cx={size / 2}
            cy={size / 2}
            r={r}
            strokeWidth={STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(len, 0.1)} ${circ}`}
            transform={`rotate(${-90 + i * step + GAP / 2} ${size / 2} ${size / 2})`}
          />
        ))}
      </svg>
      <div className={styles.center} aria-hidden="true">
        <span className={`${styles.value} tabular`}>{shown}</span>
        <span className={styles.max}>/{total}</span>
      </div>
    </div>
  )
}
