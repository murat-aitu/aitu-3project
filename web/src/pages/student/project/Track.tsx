import { useState, type ReactNode } from 'react'
import { STAGES, stageKey } from '../../../domain/labels'
import { daysLeft, evidenceOf, gateFor, hasAttachment, levelOf, nextStage, stageDeadline } from '../../../domain/track'
import type { EvidenceInput } from '../../../domain/trackFlow'
import type { Project, Stage } from '../../../domain/types'
import { useFormatMoment } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { advanceStage, requestAdvance, saveEvidence } from '../../../api'
import { Badge, Button, ButtonLink, Card } from '../../../ui'
import { cx } from '../../../ui/cx'
import { Direction, LevelSteps } from './Direction'
import styles from './project.module.css'

/**
 * Трек инкубации: этапы идея → валидация → MVP → питч. У каждого этапа одно направление готовности
 * с тремя ступенями. Первые два перехода студент делает сам, MVP и питч подтверждает ментор.
 */
export function Track({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const { t } = useI18n()
  const moment = useFormatMoment()
  const [now] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [ahead, setAhead] = useState<Stage | null>(null)
  const current = STAGES.indexOf(project.stage)
  const completed = !!project.trackCompletedAt
  const gate = gateFor(project)
  const next = nextStage(project.stage)
  const dir = (s: Stage) => t(`track.dir.${s}` as TranslationKey)

  async function save(stage: Stage, input: EvidenceInput) {
    setFailed(false)
    try {
      onChange(await saveEvidence(project.id, stage, input))
      return true
    } catch {
      setFailed(true)
      return false
    }
  }

  async function act(run: () => Promise<Project>) {
    setBusy(true)
    setFailed(false)
    try {
      onChange(await run())
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const deadline = stageDeadline(project, project.stage)
  const left = daysLeft(deadline, now)
  const e3 = evidenceOf(project, 'MVP', 3)
  const mvpClaimOk = !!e3 && hasAttachment(e3)
  const pitchClaimOk = !!evidenceOf(project, 'PITCH', 3)

  return (
    <Card padding="lg" className={styles.block}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('track.title')}</h2>
        {!completed && (
          <Badge tone={left < 0 ? 'danger' : left <= 7 ? 'warning' : 'neutral'}>
            {left < 0 ? t('track.overdue', { n: Math.abs(left) }) : t('track.daysLeft', { n: left })}
          </Badge>
        )}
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
          const level = levelOf(project, stage)
          return (
            <li key={stage} className={cx(styles.stageRow, styles[`stage_${state}`])} aria-current={state === 'current' ? 'step' : undefined}>
              <div className={styles.stageHead}>
                <span className={styles.stageDot} aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
                <h3 className={styles.stageName}>{t(stageKey(stage))}</h3>
                {state === 'done' && <Badge tone="success">{t('track.passed', { n: level })}</Badge>}
                {state !== 'current' && <span className={styles.stageLevel}><LevelSteps level={level} size="sm" /></span>}
              </div>

              {state === 'current' && (
                <div className={styles.stageBody}>
                  <p className={styles.stagePurpose}>
                    <strong>{t('track.now', { stage: t(stageKey(stage)) })}.</strong> {t(`track.purpose.${stage}` as TranslationKey)}{' '}
                    <span className={styles.muted}>{t('track.deadline', { date: moment(deadline.toISOString()).date })}</span>
                  </p>

                  <Direction project={project} stage={stage} onSave={save} />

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
                      {gate.by === 'self' ? (
                        <Cond ok={gate.levelOk}>{t('track.gateLevel', { dir: dir(stage), n: gate.need, s: gate.level })}</Cond>
                      ) : (
                        <Cond ok={gate.level >= 2}>{t('track.gateLevelMentor', { dir: dir(stage), s: gate.level })}</Cond>
                      )}
                      {stage === 'MVP' && <Cond ok={mvpClaimOk}>{t('track.gateMvpClaim')}</Cond>}
                      {stage === 'PITCH' && <Cond ok={pitchClaimOk}>{t('track.gatePitchClaim')}</Cond>}
                      {gate.minScore !== undefined && (
                        <Cond ok={gate.scoreOk}>
                          {project.latestScore === undefined
                            ? t('track.gateNoScore', { n: gate.minScore })
                            : t('track.gateScore', { n: gate.minScore, s: project.latestScore })}
                        </Cond>
                      )}
                    </ul>
                    {gate.by === 'mentor' && <p className={styles.caption}>{t('track.gateMentor')}</p>}
                    {failed && <p role="alert" className={styles.noticeError}>{t('track.saveError')}</p>}
                    {gate.by === 'self' ? (
                      <Button disabled={!gate.canAdvance} loading={busy} onClick={() => act(() => advanceStage(project.id))}>
                        {next ? t('track.go', { stage: t(stageKey(next)) }) : t('track.gateFinish')}
                      </Button>
                    ) : project.advanceRequestedAt ? (
                      <p className={styles.notice} role="status">
                        {t('track.requested', moment(project.advanceRequestedAt))}
                      </p>
                    ) : (
                      <Button disabled={!gate.canRequest} loading={busy} onClick={() => act(() => requestAdvance(project.id))}>
                        {t('track.request')}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {state === 'future' && (
                <div className={styles.stageFuture}>
                  <p className={styles.caption}>{t(`track.purpose.${stage}` as TranslationKey)}</p>
                  {ahead === stage ? (
                    <>
                      <p className={styles.caption}>{t('track.ahead.note')}</p>
                      <Direction project={project} stage={stage} onSave={save} />
                      <button type="button" className={styles.itemLink} onClick={() => setAhead(null)}>
                        {t('track.evidence.cancel')}
                      </button>
                    </>
                  ) : (
                    <button type="button" className={styles.itemLink} onClick={() => setAhead(stage)}>
                      {t('track.ahead')}
                    </button>
                  )}
                </div>
              )}

              {state === 'done' && (
                <details className={styles.doneItems}>
                  <summary>{t('track.evidence.yours')}</summary>
                  <Direction project={project} stage={stage} readOnly />
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function Cond({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className={ok ? styles.ok : undefined}>
      <span aria-hidden="true">{ok ? '✓' : '○'}</span>
      {children}
    </li>
  )
}
