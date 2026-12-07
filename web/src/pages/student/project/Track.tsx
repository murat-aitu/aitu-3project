import { useState } from 'react'
import { STAGES, stageKey } from '../../../domain/labels'
import { daysLeft, doneCount, gateFor, stageDeadline, stageItems, TRACK_ITEMS } from '../../../domain/track'
import type { AttachedFile, Project } from '../../../domain/types'
import { useFormatDate, useFormatMoment } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { requestAdvance, setChecklistItem } from '../../../api'
import { Badge, Button, ButtonLink, Card } from '../../../ui'
import { TrackItem } from './TrackItem'
import styles from './project.module.css'
import { itemLabel } from './trackText'

/**
 * Трек инкубации: этапы идея → валидация → MVP → питч, чек-листы, сроки, сертификат.
 * Студент отмечает свои задания с пояснением, на этап его пускает ментор.
 */
export function Track({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const moment = useFormatMoment()
  const [now] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const current = STAGES.indexOf(project.stage)
  const gate = gateFor(project)
  const completed = !!project.trackCompletedAt
  const next = STAGES[current + 1]

  async function mark(key: string, done: boolean, proof?: string, files?: AttachedFile[]) {
    setFailed(false)
    try {
      onChange(await setChecklistItem(project.id, key, done, proof, files))
      return true
    } catch {
      setFailed(true)
      return false
    }
  }

  async function request() {
    setBusy(true)
    setFailed(false)
    try {
      onChange(await requestAdvance(project.id))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card padding="lg" className={styles.block}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('track.title')}</h2>
      </div>

      {completed && (
        <div className={styles.trackDone} role="status">
          <div>
            <strong>{t('track.completed')}</strong>
            <p>{t('track.completedText')}</p>
          </div>
          <ButtonLink href={`#/student/projects/${project.id}/certificate`}>{t('track.certificate')}</ButtonLink>
        </div>
      )}

      <ol className={styles.stages}>
        {STAGES.map((stage, i) => {
          const state = completed || i < current ? 'done' : i === current ? 'current' : 'future'
          const total = TRACK_ITEMS[stage]
          const done = doneCount(project, stage)
          const deadline = stageDeadline(project, stage)
          const left = daysLeft(deadline, now)

          return (
            <li key={stage} className={`${styles.stageRow} ${styles[`stage_${state}`]}`} aria-current={state === 'current' ? 'step' : undefined}>
              <div className={styles.stageHead}>
                <span className={styles.stageDot} aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
                <h3 className={styles.stageName}>{t(stageKey(stage))}</h3>
                {state === 'done' && <Badge tone="success">{t('track.done')}</Badge>}
                {state === 'future' && (
                  <span className={styles.caption}>
                    {t('track.itemsCount', { n: total })}, {t('track.planned', { date: date(deadline.toISOString()) })}
                  </span>
                )}
                {state === 'current' && (
                  <Badge tone={left < 0 ? 'danger' : left <= 7 ? 'warning' : 'neutral'}>
                    {left < 0 ? t('track.overdue', { n: Math.abs(left) }) : t('track.daysLeft', { n: left })}
                  </Badge>
                )}
              </div>

              {state === 'current' && (
                <div className={styles.stageBody}>
                  <p className={styles.caption}>
                    {t('track.deadline', { date: date(deadline.toISOString()) })}
                  </p>
                  <div className={styles.thresholdTrack} aria-hidden="true">
                    <span className={`${styles.thresholdFill} ${styles.high}`} style={{ width: `${(done / total) * 100}%` }} />
                  </div>
                  <ul className={styles.checks}>
                    {stageItems(stage).map((k) => (
                      <li key={k}>
                        <TrackItem project={project} k={k} onMark={mark} />
                      </li>
                    ))}
                  </ul>

                  {project.advanceReturn && !project.advanceRequestedAt && (
                    <p className={styles.noticeWarn} role="status">
                      {t('track.stageReturned', { comment: project.advanceReturn.comment })}
                    </p>
                  )}

                  <div className={styles.gate}>
                    <p className={styles.gateTitle}>
                      {next ? t('track.gate', { stage: t(stageKey(next)) }) : t('track.gateFinish')}
                    </p>
                    <ul className={styles.gateList}>
                      <li className={gate.checklistOk ? styles.ok : undefined}>
                        <span aria-hidden="true">{gate.checklistOk ? '✓' : '○'}</span>
                        {t('track.gateChecklist', { done, total })}
                      </li>
                      {gate.need !== null && (
                        <li className={gate.scoreOk ? styles.ok : undefined}>
                          <span aria-hidden="true">{gate.scoreOk ? '✓' : '○'}</span>
                          {project.latestScore === undefined
                            ? t('track.gateNoScore', { n: gate.need })
                            : t('track.gateScore', { n: gate.need, s: project.latestScore })}
                        </li>
                      )}
                    </ul>
                    <p className={styles.caption}>{t('track.gateMentor')}</p>
                    {failed && <p role="alert" className={styles.noticeError}>{t('track.saveError')}</p>}
                    {project.advanceRequestedAt ? (
                      <p className={styles.notice} role="status">
                        {t('track.requested', moment(project.advanceRequestedAt))}
                      </p>
                    ) : (
                      <Button disabled={!gate.ok} loading={busy} onClick={request}>{t('track.request')}</Button>
                    )}
                  </div>
                </div>
              )}

              {state === 'done' && (
                <details className={styles.doneItems}>
                  <summary>{t('track.progress', { done: total, total })}</summary>
                  <ul>
                    {stageItems(stage).map((k) => (
                      <li key={k}>✓ {t(itemLabel(k))}</li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
