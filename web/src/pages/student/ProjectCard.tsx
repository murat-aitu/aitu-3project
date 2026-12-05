import type { CSSProperties } from 'react'
import type { Project } from '../../domain/types'
import { directionKey, STAGES, stageKey } from '../../domain/labels'
import { useFormatDate } from '../../hooks/useFormatDate'
import { useI18n } from '../../i18n'
import { ArrowRightIcon, SparkIcon, TrendIcon } from '../../layout/icons'
import { AvatarStack, Badge, DirectionTile, ScoreDial, StageStrip } from '../../ui'
import styles from './ProjectCard.module.css'

export function ProjectCard({ project, index = 0 }: { project: Project; index?: number }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const history = project.scoreHistory ?? []
  const score = project.latestScore

  return (
    <a
      className={styles.card}
      href={`#/student/projects/${project.id}`}
      style={{ '--i': index } as CSSProperties}
    >
      <DirectionTile direction={project.direction} />

      <div className={styles.head}>
        <h2 className={styles.title}>{project.title}</h2>
        <p className={styles.meta}>
          {t(directionKey(project.direction))} · {t('projects.version', { n: project.version })} ·{' '}
          {t('projects.updated', { date: date(project.updatedAt) })}
        </p>
      </div>

      <div className={styles.ring}>
        <ScoreDial
          score={score}
          caption={t('projects.aiScoreSmall')}
          emptyText={t('projects.noScoreShort')}
          label={score !== undefined ? `${t('projects.score')}: ${score} / 100` : t('projects.noScore')}
        />
      </div>

      <div className={styles.body}>
        <StageStrip
          label={t('projects.stages')}
          steps={STAGES.map((s) => t(stageKey(s)))}
          current={STAGES.indexOf(project.stage)}
        />

        <div className={styles.next}>
          <span className={styles.spark}><SparkIcon /></span>
          <span className={styles.nextText}>
            <span className={styles.nextLabel}>{t('projects.nextStep')}</span>
            {project.nextStep ? project.nextStep.text : t('projects.nextStepFirst')}
          </span>
          {project.nextStep?.gain !== undefined && (
            <Badge tone="success" className={`${styles.gain} tabular`}>+{project.nextStep.gain}</Badge>
          )}
        </div>

        <div className={styles.foot}>
          <AvatarStack names={project.team.map((m) => m.fullName)} />
          {history.length > 1 && (
            <span className={`${styles.trend} tabular`} aria-label={t('projects.history', { list: history.join(', ') })}>
              <TrendIcon />
              {history.join(' → ')}
            </span>
          )}
          <span className={styles.open}>
            {t('projects.open')}
            <ArrowRightIcon />
          </span>
        </div>
      </div>
    </a>
  )
}
