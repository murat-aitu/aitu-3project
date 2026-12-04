import type { HTMLAttributes } from 'react'
import { cx } from './cx'
import styles from './Badge.module.css'

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

interface Props extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ tone = 'neutral', className, ...rest }: Props) {
  return <span className={cx(styles.badge, styles[tone], className)} {...rest} />
}
