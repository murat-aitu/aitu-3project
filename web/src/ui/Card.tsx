import { createContext, useContext, type HTMLAttributes } from 'react'
import { cx } from './cx'
import styles from './Card.module.css'

/** Вид поверхности: карточка с рамкой или секция, отделённая тонкой линией сверху (Bastau 2). */
export type Surface = 'card' | 'section'

const SurfaceContext = createContext<Surface>('card')

/** Все карточки внутри становятся секциями, если у них не задан `surface` явно. */
export const SurfaceProvider = SurfaceContext.Provider

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'li'
  padding?: 'md' | 'lg' | 'none'
  surface?: Surface
}

export function Card({
  as: Tag = 'div',
  padding = 'md',
  surface,
  className,
  ...rest
}: Props) {
  const inherited = useContext(SurfaceContext)
  const kind = surface ?? inherited
  return <Tag className={cx(styles.card, styles[kind], styles[padding], className)} {...rest} />
}
