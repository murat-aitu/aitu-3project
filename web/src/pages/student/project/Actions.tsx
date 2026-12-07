import { PITCH_ADVISED_SCORE } from '../../../domain/thresholds'
import type { ExpertReview, Project } from '../../../domain/types'
import type { Evaluations } from '../../../hooks/useEvaluations'
import { useI18n } from '../../../i18n'
import { Badge, Button, ButtonLink, Card } from '../../../ui'
import styles from './project.module.css'

/**
 * Действия над проектом: экспертиза и питч. Отдельной «отправки ментору» нет: очередь ментора
 * собирается сама, а этапы трека отправляются из раздела «Трек».
 */
function useActions(project: Project, ev: Evaluations) {
  const { t } = useI18n()
  const score = ev.latestDone?.totalScore
  const pending = ev.current?.status === 'PENDING'
  const rerun = ev.latestDone !== null || ev.current?.status === 'FAILED'
  // Питч открыт после первой экспертизы; ниже рекомендуемого балла только совет, без запрета
  const pitchOk = score !== undefined
  const pitchStrong = score !== undefined && score >= PITCH_ADVISED_SCORE
  const pitchWarn = score !== undefined && !pitchStrong ? t('act.pitchWarn', { n: PITCH_ADVISED_SCORE, s: score }) : ''

  return {
    t,
    score,
    pending,
    rerun,
    pitchOk,
    pitchStrong,
    pitchWarn,
    pitchHref: `#/student/projects/${project.id}/pitch`,
    run: ev.start,
    running: ev.starting || pending,
  }
}

export function ActionsPanel({
  project,
  ev,
  review,
}: {
  project: Project
  ev: Evaluations
  review: ExpertReview | null
}) {
  const a = useActions(project, ev)
  const { t } = a
  return (
    <Card padding="lg" className={styles.actionsPanel}>
      <h2 className={styles.h2}>{t('act.title')}</h2>
      {review && (
        <dl className={styles.summary}>
          <div><dt>{t('act.sumMentor')}</dt><dd><Badge tone="success" className="tabular">{review.finalScore}</Badge></dd></div>
        </dl>
      )}

      <div className={styles.actionList}>
        <Button size="lg" loading={a.running} onClick={a.run}>
          {a.pending ? t('btn.aiRunning') : a.rerun ? t('ai.rerun') : t('ai.run')}
        </Button>
        {/* До первой оценки питч закрыт: вместо серой кнопки одна строка */}
        {!a.pitchOk ? (
          <p className={styles.caption}>{t('act.afterAi')}</p>
        ) : (
          <>
            <ButtonLink href={a.pitchHref} variant="secondary">{t('act.pitch')}</ButtonLink>
            {a.pitchWarn && <p className={styles.caption}>{a.pitchWarn}</p>}
          </>
        )}
      </div>
    </Card>
  )
}

/** Действия на телефоне под баллом: главное крупно, два остальных рядом и тоже на виду. */
export function ActionsTop({ project, ev }: { project: Project; ev: Evaluations }) {
  const a = useActions(project, ev)
  const { t } = a
  // Главное действие зависит от состояния: нет оценки или оценка ниже 75 это экспертиза, от 75 это питч
  const mainIsPitch = a.pitchStrong
  const aiLabel = a.pending ? t('btn.aiRunning') : a.rerun ? t('ai.rerun') : t('ai.run')
  const pitchLabel = t('act.row.pitch')

  const aiBtn = (primary: boolean) => (
    <Button size="lg" variant={primary ? 'primary' : 'secondary'} loading={a.running} onClick={a.run}>{aiLabel}</Button>
  )
  const pitchBtn = (primary: boolean) =>
    a.pitchOk ? (
      <ButtonLink size="lg" variant={primary ? 'primary' : 'secondary'} href={a.pitchHref}>{pitchLabel}</ButtonLink>
    ) : (
      <Button size="lg" variant="secondary" disabled>{pitchLabel}</Button>
    )

  // Одна строка пояснения: совет по питчу, затем подсказка к главному действию
  const caption = !a.pitchOk
    ? t('act.afterAi')
    : a.pitchWarn
      ? a.pitchWarn
      : mainIsPitch
        ? t('act.row.pitchHint')
        : a.rerun
          ? t('act.row.rerunHint')
          : t('act.row.runHint')

  return (
    <section className={styles.top} aria-label={t('act.title')}>
      {mainIsPitch ? pitchBtn(true) : aiBtn(true)}
      <div className={styles.topRow}>
        {mainIsPitch ? aiBtn(false) : pitchBtn(false)}
      </div>
      <p className={styles.topHint} role="status">{caption}</p>
    </section>
  )
}
