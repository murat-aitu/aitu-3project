import { Badge, type BadgeTone } from './Badge'
import { Card } from './Card'
import styles from './StatCard.module.css'

interface Props {
  label: string
  value: number | string
  /** Максимум показателя, например 100 для балла. Рисуется мелко после значения. */
  max?: number
  caption?: string
  delta?: { text: string; tone: BadgeTone }
}

/** Карточка показателя: крупное число, подпись и изменение к прошлому значению. */
export function StatCard({ label, value, max, caption, delta }: Props) {
  return (
    <Card as="article" className={styles.stat}>
      <h3 className={styles.label}>{label}</h3>
      <p className={styles.value}>
        <span className="tabular">{value}</span>
        {max !== undefined && <span className={styles.max}>/{max}</span>}
      </p>
      {(caption || delta) && (
        <div className={styles.footer}>
          <span className={styles.caption}>{caption}</span>
          {delta && <Badge tone={delta.tone}>{delta.text}</Badge>}
        </div>
      )}
    </Card>
  )
}
