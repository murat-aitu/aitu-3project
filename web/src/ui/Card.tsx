import type { HTMLAttributes } from 'react'
import { cx } from './cx'
import styles from './Card.module.css'

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'li'
  padding?: 'md' | 'lg' | 'none'
}

export function Card({
  as: Tag = 'div',
  padding = 'md',
  className,
  ...rest
}: Props) {
  return <Tag className={cx(styles.card, styles[padding], className)} {...rest} />
}
