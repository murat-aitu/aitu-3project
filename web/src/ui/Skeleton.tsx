import type { CSSProperties } from 'react'
import styles from './Skeleton.module.css'

/** Заглушка на время загрузки (например, пока ИИ готовит экспертизу). */
export function Skeleton({
  width = '100%',
  height = 16,
  radius,
}: {
  width?: CSSProperties['width']
  height?: CSSProperties['height']
  radius?: CSSProperties['borderRadius']
}) {
  return (
    <span
      className={styles.skeleton}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}
