import { cx } from './cx'
import styles from './StageStrip.module.css'

/** Полоса этапов: пройденное залито, текущее выделено, будущее приглушено. */
export function StageStrip({ label, steps, current }: { label: string; steps: string[]; current: number }) {
  return (
    <ol className={styles.strip} aria-label={label}>
      {steps.map((s, i) => (
        <li
          key={s}
          className={cx(styles.step, i < current && styles.done, i === current && styles.current)}
          aria-current={i === current ? 'step' : undefined}
        >
          <span className={styles.bar} />
          <span className={styles.name}>{s}</span>
        </li>
      ))}
    </ol>
  )
}
