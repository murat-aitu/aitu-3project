import { useAuth } from '../../../auth'
import { directionKey, STAGES, stageKey } from '../../../domain/labels'
import { useEvaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useLoad } from '../../../hooks/useLoad'
import { useI18n } from '../../../i18n'
import { getExpertReview, getProject, listComments, listDemoUsers } from '../../../mocks/api'
import { ButtonLink, Skeleton, Stepper } from '../../../ui'
import { CriteriaList } from './CriteriaList'
import { CommentsCard, ExpertReviewCard } from './Discussion'
import { EvaluationPanel } from './EvaluationPanel'
import { ProjectInfo } from './ProjectInfo'
import { ScoreHistory } from './ScoreHistory'
import styles from './project.module.css'

/** Экран проекта студента: этап, ИИ-экспертиза, критерии, история, мнение ментора, описание. */
export default function ProjectPage({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const date = useFormatDate()
  const project = useLoad(() => getProject(projectId), projectId)
  const ev = useEvaluations(projectId)
  const comments = useLoad(() => listComments(projectId), projectId)
  const review = useLoad(() => getExpertReview(projectId), projectId)
  const users = useLoad(() => listDemoUsers(), 'users')

  if (project.loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <Skeleton width="70%" height={28} />
        <Skeleton height={64} radius={16} />
        <Skeleton height={220} radius={16} />
      </div>
    )
  }
  const p = project.data
  if (project.error || !p || p.ownerId !== user?.id) {
    return (
      <div className={styles.page}>
        <p role="alert">{t('project.notFound')}</p>
        <ButtonLink href="#/student/projects" variant="secondary">{t('project.back')}</ButtonLink>
      </div>
    )
  }

  const allUsers = users.data ?? []
  const stageIndex = STAGES.indexOf(p.stage)

  return (
    <div className={styles.page}>
      <a href="#/student/projects" className={styles.back}>{t('project.back')}</a>

      <header>
        <h1 className={styles.title}>{p.title}</h1>
        <p className={styles.meta}>
          {t(directionKey(p.direction))} · {t('projects.version', { n: p.version })} ·{' '}
          {t('projects.updated', { date: date(p.updatedAt) })}
        </p>
      </header>

      <Stepper
        label={t('stepper.label')}
        current={stageIndex}
        steps={STAGES.map((s) => ({ key: s, label: t(stageKey(s)) }))}
      />

      {review.data && (
        <ExpertReviewCard review={review.data} mentor={allUsers.find((u) => u.id === review.data?.mentorId)} />
      )}

      <EvaluationPanel project={p} ev={ev} />

      {ev.latestDone && <CriteriaList evaluation={ev.latestDone} />}
      <ScoreHistory items={ev.items} />
      <CommentsCard comments={comments.data ?? []} users={allUsers} />
      <ProjectInfo project={p} />
    </div>
  )
}
