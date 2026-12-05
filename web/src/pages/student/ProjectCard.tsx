import type { Project } from '../../domain/types'
import { directionKey, stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useI18n } from '../../i18n'
import { AvatarStack, Badge, Card } from '../../ui'
import styles from './Projects.module.css'

export function ProjectCard({ project }: { project: Project }) {
  const { t } = useI18n()
  const date = useFormatDate()

  return (
    <Card as="article" className={styles.card}>
      <a className={styles.cardLink} href={`#/student/projects/${project.id}`}>
        <div className={styles.cardTop}>
          <Badge tone="info">{t(stageKey(project.stage))}</Badge>
          <span className={styles.direction}>{t(directionKey(project.direction))}</span>
        </div>
        <h2 className={styles.cardTitle}>{project.title}</h2>
        <div className={styles.cardBottom}>
          <AvatarStack names={project.team.map((m) => m.fullName)} />
          {project.latestScore !== undefined ? (
            <span className={styles.score}>
              <span className={styles.scoreLabel}>{t('projects.score')}</span>
              <span className={`${styles.scoreValue} tabular`}>{project.latestScore}</span>
            </span>
          ) : (
            <span className={styles.meta}>{t('projects.noScore')}</span>
          )}
        </div>
        <p className={styles.meta}>
          {t('projects.version', { n: project.version })} ·{' '}
          {t('projects.updated', { date: date(project.updatedAt) })}
        </p>
      </a>
    </Card>
  )
}
