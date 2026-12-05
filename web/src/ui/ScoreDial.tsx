import { cx } from './cx'
import styles from './ScoreDial.module.css'

const SIZE = 76
const STROKE = 6
const R = (SIZE - STROKE) / 2
const C = 2 * Math.PI * R

/** Цвет несёт смысл: 0-49 красный, 50-74 янтарный, 75-100 зелёный. */
function scoreTone(score: number): 'low' | 'mid' | 'high' {
  return score < 50 ? 'low' : score < 75 ? 'mid' : 'high'
}

/**
 * Компактное кольцо балла для карточек: тонкая дуга, число внутри, подпись мелко.
 * Без балла рисуется пунктирное пустое кольцо.
 */
export function ScoreDial({
  score,
  caption,
  emptyText,
  label,
}: {
  score?: number
  caption: string
  emptyText: string
  /** Подпись для скринридера, например «Балл ИИ: 78 из 100». */
  label: string
}) {
  const has = score !== undefined
  return (
    <div className={styles.dial} role="img" aria-label={label}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <circle
          className={cx(styles.track, !has && styles.empty)}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          strokeWidth={STROKE}
          fill="none"
        />
        {has && (
          <circle
            className={cx(styles.arc, styles[scoreTone(score)])}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            strokeWidth={STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={C}
            style={{ ['--c' as string]: C, strokeDashoffset: C * (1 - score / 100) }}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        )}
      </svg>
      <div className={styles.center} aria-hidden="true">
        {has ? <span className={`${styles.value} tabular`}>{score}</span> : <span className={styles.none}>{emptyText}</span>}
        {has && <span className={styles.caption}>{caption}</span>}
      </div>
    </div>
  )
}
