import { useRef, type KeyboardEvent } from 'react'
import { cx } from './cx'
import styles from './PillTabs.module.css'

export interface PillTab<T extends string> {
  value: T
  label: string
  /** Число рядом с названием, например количество проектов. */
  count?: number
}

interface Props<T extends string> {
  tabs: PillTab<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
  /** Тихий вид: без рамок, меньше визуального веса, чем у карточек. */
  quiet?: boolean
}

/** Переключатель-пилюли для фильтрации списков. Стрелки влево/вправо меняют вкладку. */
export function PillTabs<T extends string>({
  tabs,
  value,
  onChange,
  'aria-label': ariaLabel,
  quiet = false,
}: Props<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  function onKeyDown(e: KeyboardEvent, index: number) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next =
      (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    onChange(tabs[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div role="tablist" aria-label={ariaLabel} className={cx(styles.list, quiet && styles.quiet)}>
      {tabs.map((tab, i) => {
        const selected = tab.value === value
        return (
          <button
            key={tab.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={cx(styles.tab, selected && styles.selected)}
            onClick={() => onChange(tab.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={styles.count}>{tab.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
