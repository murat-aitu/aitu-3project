import styles from './assistant.module.css'

/** Четыре ступени пути (идея → валидация → MVP → питч) одной линией из левого нижнего угла в правый верхний. */
const STAIRS = 'M-20 760 H250 V580 H510 V400 H770 V220 H1030 V40 H1240'

function Stairs({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d={STAIRS} />
      <path d={STAIRS} transform="translate(90 70)" className={styles.stairsEcho} />
    </svg>
  )
}

/** Фон чата: тонкие линии-ступени. `blurred`: после первого сообщения фон мутнеет
 *  (чёткий слой уходит, заранее размытый проявляется; анимируется только opacity). */
export function StairsBackdrop({ blurred }: { blurred: boolean }) {
  return (
    <div className={styles.backdrop} data-blurred={blurred || undefined} aria-hidden="true">
      <Stairs className={styles.stairsSharp} />
      <Stairs className={styles.stairsSoft} />
    </div>
  )
}
