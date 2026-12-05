import styles from './BarList.module.css'

export interface BarItem {
  key: string
  label: string
  value: number
  /** Мелкая подпись справа от значения. */
  note?: string
}

/**
 * Горизонтальные столбцы одного оттенка: длина несёт величину, значение подписано числом.
 * Столбцы начинаются от общей нулевой линии, подпись значения всегда видна (без наведения).
 */
export function BarList({ items, label }: { items: BarItem[]; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className={styles.list} aria-label={label}>
      {items.map((i) => (
        <li key={i.key} className={styles.row} title={`${i.label}: ${i.value}${i.note ? `, ${i.note}` : ''}`}>
          <span className={styles.label}>{i.label}</span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.fill} style={{ width: `${(i.value / max) * 100}%` }} />
          </span>
          <span className={`${styles.value} tabular`}>{i.value}</span>
          {i.note && <span className={styles.note}>{i.note}</span>}
        </li>
      ))}
    </ul>
  )
}
