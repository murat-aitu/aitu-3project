import { cx } from './cx'
import styles from './Stepper.module.css'

export interface Step {
  key: string
  label: string
}

/** Степпер этапов: пройденные с галочкой, текущий выделен, будущие приглушены. */
export function Stepper({ steps, current, label }: { steps: Step[]; current: number; label: string }) {
  const progress = steps.length > 1 ? (current / (steps.length - 1)) * 100 : 0
  return (
    <ol className={styles.stepper} aria-label={label} style={{ ['--progress' as string]: `${progress}%` }}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo'
        return (
          <li key={s.key} className={cx(styles.step, styles[state])} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={styles.dot} aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
            <span className={styles.label}>{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
