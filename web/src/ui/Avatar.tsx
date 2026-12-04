import { cx } from './cx'
import styles from './Avatar.module.css'

const TONES = ['t0', 't1', 't2', 't3'] as const

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
}

/** Один и тот же человек всегда получает один и тот же цвет. */
function toneFor(name: string): (typeof TONES)[number] {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TONES[h % TONES.length]
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span
      className={cx(styles.avatar, styles[size], styles[toneFor(name)])}
      role="img"
      aria-label={name}
      title={name}
    >
      {initials(name)}
    </span>
  )
}

/** Стопка аватаров, например состав команды. Лишние людей сворачиваются в «+N». */
export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  return (
    <span className={styles.stack}>
      {shown.map((n) => (
        <Avatar key={n} name={n} size="sm" />
      ))}
      {rest > 0 && (
        <span className={cx(styles.avatar, styles.sm, styles.more)} aria-label={`ещё ${rest}`}>
          +{rest}
        </span>
      )}
    </span>
  )
}
