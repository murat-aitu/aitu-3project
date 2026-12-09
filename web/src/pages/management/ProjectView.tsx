import { useState } from 'react'
import { getProject, listDemoUsers, listExpertReviews, listMentors, toggleProgram } from '../../api'
import { needsMentor } from '../../domain/mentors'
import { MentorPicker } from './MentorPicker'
import { directionKey, programKey, PROGRAMS, stageKey } from '../../domain/labels'
import { READINESS_TOTAL, readinessOf } from '../../domain/track'
import type { Program, Project } from '../../domain/types'
import { useEvaluations } from '../../hooks/useEvaluations'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { Badge, ButtonLink, Card, ScoreRing, SegmentRing, Skeleton, SurfaceProvider } from '../../ui'
import { CriteriaList } from '../student/project/CriteriaList'
import { ExpertReviewCard } from '../student/project/Discussion'
import { RecList } from '../student/project/Hero'
import { ProjectInfo } from '../student/project/ProjectInfo'
import { TrackView } from './TrackView'
import project from '../student/project/project.module.css'
import styles from './Management.module.css'

/** Отбор в программы: переключатели без диалога, каждое нажатие сразу сохраняется. */
function Programs({ p, onChange }: { p: Project; onChange: (p: Project) => void }) {
  const { t } = useI18n()
  const [busy, setBusy] = useState<Program | null>(null)
  const [failed, setFailed] = useState(false)
  const chosen = p.selectedPrograms ?? []

  async function toggle(program: Program) {
    setBusy(program)
    setFailed(false)
    try {
      onChange(await toggleProgram(p.id, program))
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card padding="lg" className={project.block}>
      <h2 className={project.h2}>{t('pv.programs.title')}</h2>
      <p className={styles.muted}>{t('pv.programs.hint')}</p>
      <div className={styles.chips} role="group" aria-label={t('pv.programs.title')}>
        {PROGRAMS.map((program) => {
          const on = chosen.includes(program)
          return (
            <button
              key={program}
              type="button"
              className={`${styles.chip} ${on ? styles.chipOn : ''}`}
              aria-pressed={on}
              disabled={busy === program}
              onClick={() => toggle(program)}
            >
              {t(programKey(program))}
            </button>
          )
        })}
      </div>
      {failed && <p role="alert" className={styles.error}>{t('showcase.error')}</p>}
    </Card>
  )
}

/** Проект для руководства: только чтение. Заключение ментора выше ИИ-оценки, внизу отбор в программы. */
export default function ProjectView({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const proj = useLoad(() => getProject(projectId), projectId, `project:${projectId}`)
  const [patch, setPatch] = useState<Project | null>(null)
  const ev = useEvaluations(projectId)
  const review = useLoad(() => listExpertReviews(projectId), projectId)
  const users = useLoad(() => listDemoUsers(), 'users')
  const [mentorsTick, setMentorsTick] = useState(0)
  const mentors = useLoad(() => listMentors(), `mentors#${mentorsTick}`)

  const back = <a href="#/management/showcase" className={project.back}>{t('pv.back')}</a>
  if (proj.loading) {
    return (
      <div className={project.page} aria-busy="true">
        {back}
        <Skeleton width="60%" height={28} />
        <Skeleton height={220} radius={16} />
      </div>
    )
  }
  const p = patch && patch.id === projectId ? patch : proj.data
  if (proj.error || !p) {
    return (
      <div className={project.page}>
        <p role="alert">{t('mentor.review.notFound')}</p>
        <ButtonLink href="#/management/showcase" variant="secondary">{t('pv.back')}</ButtonLink>
      </div>
    )
  }

  const latest = ev.latestDone
  const ready = readinessOf(p)
  const expert = review.data?.at(-1)
  const mentor = (users.data ?? []).find((u) => u.id === expert?.mentorId)

  return (
    <div className={project.page}>
      {back}
      <header className={project.header}>
        <h1 className={project.title}>{p.title}</h1>
        <p className={project.meta}>
          {t(directionKey(p.direction))}, {t(stageKey(p.stage))}{p.school ? `, ${p.school}` : ''}, {t('projects.version', { n: p.version })},{' '}
          {t('projects.updated', { date: date(p.updatedAt) })}
        </p>
        {(p.trackCompletedAt || (p.selectedPrograms ?? []).length > 0) && (
          <div className={styles.badges}>
            {p.trackCompletedAt && <Badge tone="info">{t('showcase.ready')}</Badge>}
            {(p.selectedPrograms ?? []).map((pr) => <Badge key={pr} tone="success">{t(programKey(pr))}</Badge>)}
          </div>
        )}
      </header>

      <SurfaceProvider value="section">
        <div className={styles.view}>
          <Programs p={p} onChange={setPatch} />

          <Card padding="lg" className={project.block}>
            <h2 className={project.h2}>{t('pv.mentor.title')}</h2>
            {p.mentorId ? (
              <p>
                <b>{(mentors.data ?? []).find((m) => m.user.id === p.mentorId)?.user.fullName ?? '—'}</b>
                {p.mentorAssignedAt && <span className={styles.muted}> {t('pv.mentor.since', { date: date(p.mentorAssignedAt) })}</span>}
              </p>
            ) : (
              <p className={styles.muted}>{needsMentor(p) ? t('pv.mentor.none') : t('pv.mentor.later')}</p>
            )}
            {mentors.data && (p.mentorId || needsMentor(p)) && (
              <MentorPicker
                key={p.mentorId ?? 'none'}
                project={p}
                mentors={mentors.data}
                action={p.mentorId ? 'change' : 'assign'}
                onDone={(np) => {
                  setPatch(np)
                  setMentorsTick((n) => n + 1)
                }}
              />
            )}
          </Card>

          {expert ? (
            <ExpertReviewCard review={expert} mentor={mentor} history={review.data?.slice(0, -1)} users={users.data ?? []} />
          ) : (
            !review.loading && <p className={styles.muted}>{t('pv.noConclusion')}</p>
          )}

          <TrackView project={p} />

          <Card padding="lg" className={project.hero}>
            <div className={project.heroHead}>
              <h2 className={project.h2}>{t('ai.title')}</h2>
              <Badge tone="neutral">{t('ai.auto')}</Badge>
            </div>
            {ev.loading ? (
              <Skeleton height={120} radius={16} />
            ) : latest ? (
              <div className={project.result}>
                <div className={project.rings}>
                  <div className={project.ringItem}>
                    <ScoreRing score={latest.totalScore ?? 0} size={144} label={t('stat.aiScore')} />
                    <p className={project.ringLabel}>{t('ai.ringLabel')}</p>
                  </div>
                  <div className={project.ringItem}>
                    <SegmentRing
                      value={ready}
                      total={READINESS_TOTAL}
                      size={144}
                      label={t('ready.aria', { n: ready, total: READINESS_TOTAL })}
                    />
                    <p className={project.ringLabel}>{t('ready.title')}</p>
                  </div>
                </div>
                <div className={project.resultInfo}>
                  <p className={project.caption}>
                    {t('ai.forVersion', { n: latest.projectVersion, date: date(latest.createdAt) })}
                  </p>
                </div>
              </div>
            ) : (
              <p className={project.muted}>{ev.loadError ? t('ai.loadError') : t('pv.noAi')}</p>
            )}
          </Card>

          {latest && (
            <Card padding="lg" className={project.block}>
              <h2 className={project.h2}>{t('ai.recommendations')}</h2>
              <RecList evaluation={latest} />
            </Card>
          )}
          {latest && <CriteriaList evaluation={latest} />}

          <ProjectInfo project={p} readOnly />
        </div>
      </SurfaceProvider>
    </div>
  )
}
