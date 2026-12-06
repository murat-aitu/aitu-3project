import { cx } from './cx'
import styles from './Ladder.module.css'

/** Ступени пути проекта: пройденные приглушены, текущая яркая, будущие пустые. Подпись одна, текущего этапа. */
export function Ladder({ steps, current, label }: { steps: string[]; current: number; label: string }) {
  return (
    <div className={styles.ladder} role="img" aria-label={`${label}: ${steps[current] ?? ''}, ${current + 1} / ${steps.length}`}>
      <span className={styles.bars} aria-hidden="true">
        {steps.map((s, i) => (
          <i key={s} className={cx(styles.bar, i < current && styles.done, i === current && styles.now)} style={{ height: 10 + i * 6 }} />
        ))}
      </span>
      <span className={styles.name}>{steps[current]}</span>
    </div>
  )
}
