import { useAuth } from '../../auth'
import { directionKey, stageKey } from '../../domain/labels'
import { useLoad } from '../../hooks/useLoad'
import { useI18n } from '../../i18n'
import { getProject } from '../../mocks/api'
import { Badge, ButtonLink, Card, Skeleton } from '../../ui'
import styles from './ProjectForm.module.css'

/** Тонкая заглушка: настоящий экран проекта с ИИ-экспертизой будет на шаге 5. */
export default function ProjectDetail({ projectId }: { projectId: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const { data, loading, error } = useLoad(() => getProject(projectId), projectId)

  if (loading) return <div className={styles.page}><Skeleton height={28} /><Skeleton height={80} /></div>
  if (error || !data || data.ownerId !== user?.id) {
    return (
      <div className={styles.page}>
        <p role="alert">{t('project.notFound')}</p>
        <ButtonLink href="#/student/projects" variant="secondary">{t('project.back')}</ButtonLink>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <a href="#/student/projects">{t('project.back')}</a>
      <h1>{data.title}</h1>
      <div>
        <Badge tone="info">{t(stageKey(data.stage))}</Badge> {t(directionKey(data.direction))}
      </div>
      <Card padding="lg">
        <p>{data.problem}</p>
      </Card>
      <p>{t('project.stubNote')}</p>
      <div className={styles.actions}>
        <ButtonLink href={`#/student/projects/${data.id}/edit`}>{t('project.edit')}</ButtonLink>
      </div>
    </div>
  )
}
