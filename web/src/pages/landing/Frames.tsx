import { useI18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import { ScoreRing, SegmentRing, StairMark } from '../../ui'
import { cx } from '../../ui/cx'
import styles from './Frames.module.css'

/** Фрагменты продукта для рамки лендинга. Рисуются кодом, а не скриншотами: меняются вместе с языком. */

export function IdeaFrame() {
  const { t } = useI18n()
  const fields: Array<[TranslationKey, boolean]> = [
    ['landing.fProblem', true],
    ['landing.fSolution', true],
    ['landing.fMarket', true],
    ['landing.fModel', false],
  ]
  return (
    <div className={styles.idea}>
      <p className={cx(styles.bubble, styles.user)}>{t('landing.chatUser')}</p>
      <p className={cx(styles.bubble, styles.bot)}>
        <StairMark size={18} className={styles.botMark} />
        {t('landing.chatBot')}
      </p>
      <div className={styles.card}>
        <p className={styles.cardTitle}>{t('landing.card')}</p>
        <ul className={styles.fields}>
          {fields.map(([k, done]) => (
            <li key={k}>
              <span>{t(k)}</span>
              <span className={done ? styles.done : styles.pending}>{t(done ? 'landing.filled' : 'landing.filling')}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const CRITERIA: Array<[TranslationKey, number]> = [
  ['crit.relevance', 84],
  ['crit.novelty', 66],
  ['crit.market', 80],
  ['crit.feasibility', 88],
  ['crit.competitors', 72],
]

export function ReviewFrame() {
  const { t } = useI18n()
  return (
    <div className={styles.review}>
      <div className={styles.reviewHead}>
        <ScoreRing score={78} size={148} label={t('landing.aiScore')} />
        <div className={styles.reviewMeta}>
          <span className={styles.auto}>{t('landing.auto')}</span>
          <p className={styles.mentor}>
            <span>{t('landing.mentorScore')}</span>
            <strong className="tabular">81</strong>
          </p>
        </div>
      </div>
      <ul className={styles.bars}>
        {CRITERIA.map(([k, v], i) => (
          <li key={k}>
            <span className={styles.barName}>{t(k)}</span>
            <span className={styles.track} aria-hidden="true">
              <i style={{ ['--v' as string]: v / 100, ['--i' as string]: i }} />
            </span>
            <span className={cx(styles.barValue, 'tabular')}>{v}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const STAGES = ['IDEA', 'VALIDATION', 'MVP', 'PITCH'] as const
/** Сколько из трёх ступеней пройдено на каждом этапе: в сумме 8 из 12. */
const RUNGS = [3, 3, 2, 0]

export function TrackFrame() {
  const { t } = useI18n()
  return (
    <div className={styles.track3}>
      <SegmentRing value={8} size={148} label={`${t('landing.readiness')}: 8 / 12`} />
      <ul className={styles.stages}>
        {STAGES.map((s, i) => (
          <li key={s}>
            <span className={styles.stageName}>{t(`stage.${s}`)}</span>
            <span className={styles.rungs} aria-label={`${RUNGS[i]} / 3`}>
              {[0, 1, 2].map((r) => (
                <i key={r} className={r < RUNGS[i] ? styles.on : undefined} />
              ))}
            </span>
            {i === 2 && <span className={styles.waits}>{t('landing.waitsMentor')}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

const SLIDES: TranslationKey[] = [
  'landing.slideProblem',
  'landing.slideSolution',
  'landing.slideMarket',
  'landing.slideModel',
  'landing.slideTeam',
  'landing.slideAsk',
]

export function PitchFrame() {
  const { t } = useI18n()
  return (
    <div className={styles.pitch}>
      <div className={styles.slide}>
        <span className={styles.slideNo}>1 / 6</span>
        <p className={styles.slideKicker}>{t('landing.slideProblem')}</p>
        <p className={styles.slideHead}>{t('landing.slideLead')}</p>
        <span className={styles.slideLines} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
      <ol className={styles.thumbs} aria-label={t('landing.slides')}>
        {SLIDES.map((k, i) => (
          <li key={k} className={i === 0 ? styles.thumbOn : undefined}>
            <span aria-hidden="true" />
            {t(k)}
          </li>
        ))}
      </ol>
      <p className={styles.exports}>
        <span>PPTX</span>
        <span>PDF</span>
      </p>
    </div>
  )
}

