import type { CriterionScore } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import styles from './project.module.css'

// Ширина с запасом под подписи по бокам («Конкуренты» не обрезается на телефоне)
const W = 420
const H = 330
const CX = W / 2
const CY = H / 2 + 4
const R = 112

/** Радар по критериям: текущая версия сплошной заливкой, прошлая пунктиром. */
export function Radar({ criteria, previous }: { criteria: CriterionScore[]; previous?: CriterionScore[] }) {
  const { t } = useI18n()
  const n = criteria.length
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n
  const pt = (i: number, v: number) => [CX + Math.cos(angle(i)) * R * (v / 100), CY + Math.sin(angle(i)) * R * (v / 100)]
  const poly = (list: CriterionScore[]) =>
    list.map((c, i) => pt(i, c.score).join(',')).join(' ')
  const name = (c: CriterionScore) => t(`crit.${c.key}` as TranslationKey)
  const summary = criteria.map((c) => `${name(c)} ${c.score}`).join(', ')

  return (
    <div className={styles.radarWrap}>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.radar} role="img" aria-label={t('crit.radarAlt', { list: summary })}>
        {[25, 50, 75, 100].map((g) => (
          <polygon
            key={g}
            points={criteria.map((_, i) => pt(i, g).join(',')).join(' ')}
            className={styles.radarGrid}
          />
        ))}
        {criteria.map((_, i) => {
          const [x, y] = pt(i, 100)
          return <line key={i} x1={CX} y1={CY} x2={x} y2={y} className={styles.radarGrid} />
        })}
        {previous && previous.length === n && <polygon points={poly(previous)} className={styles.radarPrev} />}
        <polygon points={poly(criteria)} className={styles.radarNow} />
        {criteria.map((c, i) => {
          const [x, y] = pt(i, c.score)
          return <circle key={c.key} cx={x} cy={y} r={3.5} className={styles.radarDot} />
        })}
        {criteria.map((c, i) => {
          const [x, y] = pt(i, 100)
          const a = angle(i)
          const lx = x + Math.cos(a) * 14
          const ly = y + Math.sin(a) * 14
          const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end'
          const words = name(c).split(' ')
          const mid = Math.ceil(words.length / 2)
          const lines = words.length > 1 ? [words.slice(0, mid).join(' '), words.slice(mid).join(' ')] : words
          return (
            <text key={c.key} x={lx} y={ly - (lines.length - 1) * 8 + 5} textAnchor={anchor} className={styles.radarLabel}>
              {lines.map((l, k) => (
                <tspan key={k} x={lx} dy={k === 0 ? 0 : 16}>{l}</tspan>
              ))}
            </text>
          )
        })}
      </svg>
      <ul className={styles.radarLegend}>
        <li><span className={styles.swatchNow} />{t('crit.radarNow')}</li>
        {previous && <li><span className={styles.swatchPrev} />{t('crit.radarPrev')}</li>}
      </ul>
    </div>
  )
}
