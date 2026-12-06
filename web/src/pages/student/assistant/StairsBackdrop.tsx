import styles from './assistant.module.css'

/** Четыре ступени пути (идея → валидация → MVP → питч): каждая следующая выше и насыщеннее, как в знаке StairMark. */
const TOPS = [610, 480, 350, 220]
const W = 300
const EDGE = `M-20 ${TOPS[0]} ${TOPS.map((y, i) => `H${i * W} V${y}`).join(' ')} H1220`

function Stairs({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {TOPS.map((y, i) => (
        <rect key={i} x={i * W} y={y} width={W + 1} height={800 - y + 200} className={styles[`step${i}`]} />
      ))}
      <path d={EDGE} className={styles.stairsEdge} />
      <path d={EDGE} transform="translate(0 -70)" className={styles.stairsEcho} />
    </svg>
  )
}

/** Фон чата: ступени пути. `blurred`: после первого сообщения фон мутнеет, но очертания ступеней видны
 *  (чёткий слой уходит, заранее размытый проявляется; анимируются только opacity и transform). */
export function StairsBackdrop({ blurred }: { blurred: boolean }) {
  return (
    <div className={styles.backdrop} data-blurred={blurred || undefined} aria-hidden="true">
      <Stairs className={styles.stairsSharp} />
      <Stairs className={styles.stairsSoft} />
    </div>
  )
}
