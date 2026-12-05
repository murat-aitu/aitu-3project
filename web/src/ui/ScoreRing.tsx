import { useEffect, useState } from 'react'
import { useCountUp } from '../hooks/useCountUp'
import { cx } from './cx'
import styles from './ScoreRing.module.css'
import { scoreTone } from './scoreTone'

interface Props {
  score: number // 0-100
  size?: number
  /** Подпись для скринридера, например «Итоговый балл ИИ». */
  label: string
}

const STROKE = 8

/** Круг балла: тонкая дуга цвета по шкале плавно заполняется, число считается от 0. */
export function ScoreRing({ score, size = 168, label }: Props) {
  const r = (size - STROKE) / 2
  const circumference = 2 * Math.PI * r
  const [filled, setFilled] = useState(false)
  const shown = useCountUp(score)

  useEffect(() => {
    // Два кадра: сначала рисуем пустую дугу, затем включаем переход к значению.
    const id = requestAnimationFrame(() => setFilled(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div className={styles.ring} style={{ width: size, height: size }} role="img" aria-label={`${label}: ${score} / 100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className={styles.track} cx={size / 2} cy={size / 2} r={r} strokeWidth={STROKE} fill="none" />
        <circle
          className={cx(styles.arc, styles[scoreTone(score)])}
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={filled ? circumference * (1 - score / 100) : circumference}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className={styles.center} aria-hidden="true">
        <span className={`${styles.value} tabular`}>{shown}</span>
        <span className={styles.max}>/100</span>
      </div>
    </div>
  )
}
